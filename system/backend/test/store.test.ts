import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import installedModel from "@carlos/models/installed.ts";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { CATALOGUE_URL, Store, compareVersions, storeService } from "../src/store.ts";
import type { FetchBytes, FetchText, StoreOptions } from "../src/store.ts";
import { Args } from "../host/service.ts";
import type { App, Catalogue, Installed } from "../contract.ts";

const HOUR = 60 * 60 * 1000;
const START = 1_700_000_000_000;
const BASE = "https://raw.githubusercontent.com/trycarlos/carlos/main/apps/";

interface Clock {
  now: () => number;
  advance: (ms: number) => void;
  set: (value: number) => void;
}

interface Harness {
  root: string;
  share: string;
  system: string;
  cache: string;
  bodies: Map<string, string>;
  bytes: Map<string, Buffer>;
  failures: Set<string>;
  calls: string[];
  clock: Clock;
  emitted: Installed[][];
  cleared: string[];
  /** A Store over the case's options, opened (its installed rows read). */
  store: (overrides?: Partial<StoreOptions>) => Promise<Store>;
}

const withStore = async (run: (harness: Harness) => Promise<void> | void): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-store-"));
  const modelStore = await openServedStore({ app: defineApp({ name: "store-test", host: "web", stores }), models, memoryOnly: true });
  try {
    const bodies = new Map<string, string>();
    const bytes = new Map<string, Buffer>();
    const failures = new Set<string>();
    const calls: string[] = [];
    // The catalogue is signed with a throwaway key made for this case; its public half is a file
    // the Store reads, as a phone reads /etc/apk/keys/carlos-packages.rsa.pub.
    const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const publicKey = join(root, "carlos-packages.rsa.pub");
    writeFileSync(publicKey, keys.publicKey.export({ type: "spki", format: "pem" }).toString());
    const signatureUrl = CATALOGUE_URL + ".sig";
    const signer = (text: string): string => sign("sha256", Buffer.from(text, "utf8"), keys.privateKey).toString("base64");
    const fetchText: FetchText = async (url, _limit) => {
      if (url === signatureUrl) {
        if (failures.has(url)) throw new Error("the fake could not fetch " + url);
        const own = bodies.get(url);
        if (own !== undefined) return own;
        const body = bodies.get(CATALOGUE_URL);
        if (body === undefined) throw new Error("no fake body for " + url);
        return signer(body);
      }
      calls.push(url);
      if (failures.has(url)) throw new Error("the fake could not fetch " + url);
      const body = bodies.get(url);
      if (body === undefined) throw new Error("no fake body for " + url);
      return body;
    };
    const fetchBytes: FetchBytes = async (url, _limit) => {
      calls.push(url);
      if (failures.has(url)) throw new Error("the fake could not fetch " + url);
      const body = bytes.get(url);
      if (body !== undefined) return Buffer.from(body);
      const text = bodies.get(url);
      if (text !== undefined) return Buffer.from(text, "utf8");
      throw new Error("no fake bytes for " + url);
    };
    let time = START;
    const clock: Clock = {
      now: () => time,
      advance: (ms: number) => {
        time += ms;
      },
      set: (value: number) => {
        time = value;
      },
    };
    const emitted: Installed[][] = [];
    const cleared: string[] = [];
    const share = join(root, "share");
    const system = join(root, "system");
    const cache = join(root, "cache", "catalogue.json");
    const defaults: StoreOptions = {
      dir: share,
      cache,
      fetchText,
      fetchBytes,
      publicKey,
      clock: clock.now,
      emitInstalled: (apps) => {
        emitted.push(apps);
      },
      clearSiteData: async (origin) => {
        cleared.push(origin);
      },
    };
    const harness: Harness = {
      root,
      share,
      system,
      cache,
      bodies,
      bytes,
      failures,
      calls,
      clock,
      emitted,
      cleared,
      store: async (overrides = {}) => {
        const store = new Store({ ...defaults, ...overrides });
        await store.open();
        return store;
      },
    };
    await run(harness);
  } finally {
    await modelStore.close();
    rmSync(root, { recursive: true, force: true });
  }
};

const catalogueBody = (apps: unknown[], base = BASE, defaults: unknown[] = []): string =>
  JSON.stringify({ base, apps, defaults });

const lightRecord = (overrides: Record<string, unknown> = {}): Record<string, unknown> =>
  validApp({
    id: "notes",
    kind: "light",
    name: "Notes",
    entry: "bundle/",
    version: "1.0.0",
    source: "catalogue",
    adapter: null,
    ...overrides,
  });

const lockRecord = (overrides: Record<string, unknown> = {}): Record<string, unknown> =>
  validApp({
    id: "lock-mustache",
    kind: "lockscreen",
    name: "Mustache",
    entry: "bundle/",
    version: "1.0.0",
    source: "catalogue",
    adapter: null,
    lock: { theme: "cobalt", mark: "mark.svg", preview: "preview.png" },
    ...overrides,
  });

const keyboardRecord = (overrides: Record<string, unknown> = {}): Record<string, unknown> =>
  validApp({
    id: "keyboard-plain",
    kind: "keyboard",
    name: "Plain",
    entry: "bundle/",
    version: "1.0.0",
    source: "catalogue",
    adapter: null,
    keyboard: { api: 1, layout: "layout.json", preview: "preview.png" },
    ...overrides,
  });

const homeRecord = (overrides: Record<string, unknown> = {}): Record<string, unknown> =>
  validApp({
    id: "home-mustache",
    kind: "home",
    name: "Mustache",
    entry: "bundle/",
    version: "1.0.0",
    source: "catalogue",
    adapter: null,
    home: {
      theme: "cobalt",
      options: [
        { id: "layout", name: "Layout", choices: [{ id: "lines", name: "Lines and apps" }, { id: "words", name: "Words" }], default: "lines" },
      ],
      preview: "preview.png",
    },
    ...overrides,
  });

const writeSystem = (
  dir: string,
  record: Record<string, unknown>,
  version: string,
  body: string,
): void => {
  const appRoot = join(dir, String(record["id"]));
  mkdirSync(join(appRoot, version), { recursive: true });
  writeFileSync(join(appRoot, "app.json"), JSON.stringify(record));
  writeFileSync(join(appRoot, "current"), version);
  writeFileSync(join(appRoot, version, "index.html"), body);
};

const filesJson = (version: string, files: Array<{ path: string; size: number }>): string =>
  JSON.stringify({ version, files });

const bundleUrl = (id: string, path: string): string => BASE + id + "/bundle/" + path;

interface BundleFileSeed {
  path: string;
  body: Buffer | string;
}

/** The sha256 hex of a bundle's files.json as the fake served it: what the catalogue record carries. */
const bundleHash = (harness: Harness, id: string): string => {
  const body = harness.bodies.get(bundleUrl(id, "files.json"));
  assert.ok(body !== undefined, "the bundle's files.json is set");
  return createHash("sha256").update(Buffer.from(body, "utf8")).digest("hex");
};

const setBundle = (harness: Harness, id: string, version: string, files: BundleFileSeed[]): string => {
  const entries = files.map((file) => {
    const bytes = typeof file.body === "string" ? Buffer.from(file.body, "utf8") : Buffer.from(file.body);
    return { path: file.path, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  });
  harness.bodies.set(bundleUrl(id, "files.json"), filesJson(version, entries));
  for (const file of files) {
    harness.bytes.set(
      bundleUrl(id, file.path),
      typeof file.body === "string" ? Buffer.from(file.body, "utf8") : Buffer.from(file.body),
    );
  }
  return bundleHash(harness, id);
};

/** A tiny HTTP server for a developer's folder: its routes by path, on a free loopback port. */
const serveRoutes = async (routes: Map<string, string>): Promise<{ url: string; close: () => Promise<void> }> => {
  const server = createServer((request, response) => {
    const body = routes.get(request.url ?? "");
    if (body === undefined) {
      response.statusCode = 404;
      response.end("not found");
      return;
    }
    response.setHeader("content-type", (request.url ?? "").endsWith(".json") ? "application/json" : "text/html");
    response.end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;
  return {
    url: "http://127.0.0.1:" + String(port) + "/",
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
};

const validApp = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: "example",
  kind: "site",
  name: "Example",
  description: "An example",
  icon: { name: "", url: "", file: "", text: "E", ink: false },
  color: "#112233",
  categories: ["tools"],
  layouts: ["phone", "desktop"],
  entry: "https://example.org/",
  window: null,
  adapter: null,
  uses: ["notifications", "location"],
  version: "1.0",
  source: "catalogue",
  tested: [{ date: "2026-11-21", device: "Device", os: "OS" }],
  ...overrides,
});

const choiceOf = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  granted: ["notifications"],
  start: true,
  notifications: true,
  ...overrides,
});

/** The installed rows the model keeps, oldest first. */
const readInstalled = async (_harness: Harness): Promise<Installed[]> =>
  (await installedModel.getAll({ order: [{ field: "addedAt", direction: "asc" }] })) as unknown as Installed[];

const readCatalogue = (harness: Harness): unknown =>
  JSON.parse(readFileSync(harness.cache, "utf8")) as unknown;

describe("store installed.json", () => {
  it("is brought into the installed model once, kept as installed.json.bak, and the defaults wait for it", async () => {
    await withStore(async (harness) => {
      mkdirSync(harness.share, { recursive: true });
      writeFileSync(join(harness.share, "installed.json"), JSON.stringify([{ ...validApp({ id: "kept" }), granted: [], start: true, notifications: false, addedAt: 5, updatedAt: 6 }]));
      const store = await harness.store();
      assert.deepEqual(store.list().map((app) => [app.id, app.start, app.addedAt]), [["kept", true, 5]]);
      assert.equal(existsSync(join(harness.share, "installed.json")), false);
      assert.equal(existsSync(join(harness.share, "installed.json.bak")), true);
      await store.installDefaults();
      assert.deepEqual(harness.calls, [], "a machine that had apps installs no defaults");
    });
  });
});

describe("store catalogue", () => {
  it("reads a bundle's api level, defaults it to 1, and keeps it off a site", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([
          lightRecord({ id: "future", api: 2 }),
          lightRecord({ id: "plain" }),
          validApp({ id: "site" }),
        ]),
      );
      const apps = (await (await harness.store()).catalogue(false)).apps;
      assert.equal(apps.find((app) => app.id === "future")?.api, 2);
      assert.equal(apps.find((app) => app.id === "plain")?.api, 1);
      assert.equal("api" in (apps.find((app) => app.id === "site") ?? {}), false);
    });
  });

  it("carries a game's block when the record names one, and leaves it off the rest", async () => {
    await withStore(async (harness) => {
      const game = {
        players: "1",
        controls: ["touch", "keyboard"],
        offline: true,
        preview: { replays: ["previews/opening.json"] },
      };
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ id: "solitaire", game }), lightRecord({ id: "notes" })]));
      const apps = (await (await harness.store()).catalogue(false)).apps;
      assert.deepEqual(apps.find((app) => app.id === "solitaire")?.game, game);
      assert.equal(apps.find((app) => app.id === "notes")?.game, undefined);
    });
  });

  it("carries an app's actions block when the record names one, and leaves it off the rest", async () => {
    await withStore(async (harness) => {
      const actions = [
        { name: "find_person", description: "Find a person by name, number or email" },
        { name: "add_person", description: "Add a person to the contacts" },
      ];
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ id: "people", actions }), lightRecord({ id: "notes" })]));
      const apps = (await (await harness.store()).catalogue(false)).apps;
      assert.deepEqual(apps.find((app) => app.id === "people")?.actions, actions);
      assert.equal(apps.find((app) => app.id === "notes")?.actions, undefined);
    });
  });

  it("drops an actions block that does not fit", async () => {
    const tooMany = Array.from({ length: 21 }, (_, index) => ({ name: `tool_${index}`, description: "A tool" }));
    const cases: unknown[] = [
      null,
      "find_person",
      { name: "find_person", description: "Find a person" },
      tooMany,
      [{ name: "has space", description: "A tool" }],
      [{ name: "a".repeat(129), description: "A tool" }],
      [{ name: "find_person", description: "" }],
      [{ name: "find_person", description: "   " }],
      [{ name: "find_person", description: "a".repeat(201) }],
      [{ name: "find_person", description: 7 }],
      [{ name: "find_person", description: "One" }, { name: "find_person", description: "Two" }],
      [null],
    ];
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody(cases.map((actions, index) => lightRecord({ id: `bad-${index}`, actions }))),
      );
      const apps = (await (await harness.store()).catalogue(false)).apps;
      assert.equal(apps.length, cases.length);
      for (const app of apps) assert.equal(app.actions, undefined, app.id);
    });
  });

  it("carries a Light app's companion page and drops an invalid one or one on another kind", async () => {
    await withStore(async (harness) => {
      const page = { entry: "https://example.com/start", script: "page.js", hosts: ["example.com", "*.cdn.example.com"], opens: "/chat/{tag}" };
      const noOpens = { entry: "https://example.com/start", script: "page.js", hosts: ["example.com"] };
      const bad: unknown[] = [
        null,
        "page",
        {},
        { entry: "http://example.com/", script: "page.js", hosts: ["example.com"] },
        { entry: "https://example.com/" + "a".repeat(300), script: "page.js", hosts: ["example.com"] },
        { entry: "https://example.com/", script: "../page.js", hosts: ["example.com"] },
        { entry: "https://example.com/", script: "/page.js", hosts: ["example.com"] },
        { entry: "https://example.com/", script: "dir\\page.js", hosts: ["example.com"] },
        { entry: "https://example.com/", script: "page.txt", hosts: ["example.com"] },
        { entry: "https://example.com/", script: "a//page.js", hosts: ["example.com"] },
        { entry: "https://example.com/", script: "page.js", hosts: [] },
        { entry: "https://example.com/", script: "page.js", hosts: Array.from({ length: 21 }, () => "example.com") },
        { entry: "https://example.com/", script: "page.js", hosts: ["Example.com"] },
        { entry: "https://example.com/", script: "page.js", hosts: ["bad_host.com"] },
        { entry: "https://example.com/", script: "page.js", hosts: ["*.example.com"] },
        { entry: "https://example.com/", script: "page.js", hosts: ["other.com"] },
        { entry: "https://example.com/", script: "page.js", hosts: ["a".repeat(254)] },
        { entry: "https://example.com/", script: "page.js", hosts: "example.com" },
        { entry: "https://example.com/", script: "page.js", hosts: [7] },
        { ...page, opens: "" },
        { ...page, opens: "/chat/" + "a".repeat(200) + "{tag}" },
        { ...page, opens: "chat/{tag}" },
        { ...page, opens: "//chat/{tag}" },
        { ...page, opens: "/chat" },
        { ...page, opens: "/{tag}/{tag}" },
        { ...page, opens: "/chat/{tag}/../x" },
        { ...page, opens: "/chat/{tag}?x=1" },
        { ...page, opens: "/chat/ {tag}" },
        { ...page, opens: null },
        { ...page, opens: 7 },
      ];
      const records = [
        lightRecord({ id: "good", page }),
        lightRecord({ id: "no-opens", page: noOpens }),
        validApp({ id: "site", page }),
        ...bad.map((candidate, index) => lightRecord({ id: "bad-" + String(index), page: candidate })),
      ];
      harness.bodies.set(CATALOGUE_URL, catalogueBody(records));
      const apps = (await (await harness.store()).catalogue(false)).apps;
      assert.deepEqual(apps.find((app) => app.id === "good")?.page, page);
      assert.deepEqual(apps.find((app) => app.id === "no-opens")?.page, noOpens);
      assert.equal(Object.hasOwn(apps.find((app) => app.id === "no-opens")?.page ?? {}, "opens"), false);
      assert.equal(apps.find((app) => app.id === "site")?.page, undefined);
      for (const app of apps) if (app.id.startsWith("bad-")) assert.equal(app.page, undefined, app.id);
    });
  });

  it("keeps a Light app's companion page through install, save, reload, upgrade, developer install and a system app", async () => {
    await withStore(async (harness) => {
      const page = { entry: "https://example.com/start", script: "page.js", hosts: ["example.com"], opens: "/chat/{tag}" };
      const hash = setBundle(harness, "notes", "1.0.0", [
        { path: "index.html", body: "<h1>Notes</h1>" },
        { path: "page.js", body: "page.send('hi');" },
      ]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: hash, page })]));
      const first = await harness.store();
      await first.catalogue(false);
      await first.installApp(lightRecord({ page }), choiceOf());
      assert.deepEqual(first.list()[0]?.page, page);
      const second = await harness.store();
      assert.deepEqual(second.list()[0]?.page, page, "the page survives a reload from the installed model");

      const oldPage = { entry: "https://old.example.com/", script: "page.js", hosts: ["old.example.com"], opens: "/old/{tag}" };
      const newPage = { entry: "https://new.example.com/", script: "page.js", hosts: ["*.new.example.com"], opens: "/new/{tag}" };
      const oldHash = setBundle(harness, "notes", "1.0.0", [
        { path: "index.html", body: "old" },
        { path: "page.js", body: "old();" },
      ]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ version: "1.0.0", filesHash: oldHash, page: oldPage })]));
      await second.catalogue(true);
      await second.installApp(lightRecord({ version: "1.0.0", page: oldPage }), choiceOf());

      const newHash = setBundle(harness, "notes", "1.1.0", [
        { path: "index.html", body: "new" },
        { path: "page.js", body: "new();" },
      ]);
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([lightRecord({ version: "1.1.0", filesHash: newHash, page: { ...newPage, entry: "https://www.new.example.com/start" } })]),
      );
      await second.catalogue(true);
      const upgraded = await second.upgradeApp("notes");
      assert.deepEqual(upgraded.find((app) => app.id === "notes")?.page, { ...newPage, entry: "https://www.new.example.com/start" });

      const routes = new Map<string, string>();
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "dev-notes", name: "Dev Notes", version: "1.0.0", page })));
      routes.set(
        "/files.json",
        JSON.stringify({
          version: "1.0.0",
          files: [
            { path: "index.html", size: 1, sha256: createHash("sha256").update(Buffer.from("x")).digest("hex") },
            { path: "page.js", size: 1, sha256: createHash("sha256").update(Buffer.from("y")).digest("hex") },
          ],
        }),
      );
      routes.set("/index.html", "x");
      routes.set("/page.js", "y");
      const server = await serveRoutes(routes);
      try {
        const developer = await second.installDeveloper(server.url);
        assert.deepEqual(developer.find((app) => app.id === "dev-notes")?.page, page);
      } finally {
        await server.close();
      }

      const systemPage = { entry: "https://system.example.com/", script: "page.js", hosts: ["system.example.com"], opens: "/system/{tag}" };
      writeSystem(harness.system, lightRecord({ id: "notes-app", name: "System Notes", page: systemPage, system: true }), "1.0.0", "system");
      const withSystem = await harness.store({ systemDir: harness.system });
      assert.deepEqual(withSystem.list().find((app) => app.id === "notes-app")?.page, systemPage);
    });
  });

  it("fetches, validates, drops bad rows and caches for an hour with its base", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([
          validApp({ id: "good", name: "Good", color: "#ABCDEF" }),
          validApp({ id: "bad-id" }),
          validApp({ id: "Bad", name: "Uppercase" }),
          validApp({ id: "bad-kind", kind: "app" }),
          validApp({ id: "insecure", entry: "http://insecure.example/" }),
          validApp({ id: "nourl", entry: undefined }),
        ]),
      );
      const store = await harness.store();
      const catalogue = await store.catalogue(false);

      assert.deepEqual(harness.calls, [CATALOGUE_URL]);
      assert.equal(catalogue.offline, false);
      assert.equal(catalogue.fetchedAt, START);
      assert.equal(catalogue.base, BASE);
      assert.equal(catalogue.apps.length, 2);
      assert.deepEqual(
        catalogue.apps.map((app) => app.id),
        ["good", "bad-id"],
      );
      assert.equal(catalogue.apps[0]?.color, "#abcdef");

      assert.ok(existsSync(harness.cache));
      const cached = readCatalogue(harness) as { base: string; apps: App[]; fetchedAt: number };
      assert.equal(cached.fetchedAt, START);
      assert.equal(cached.base, BASE);
      assert.deepEqual(cached.apps, catalogue.apps);

      const rows = catalogue.apps;
      rows[0]!.name = "Changed by the caller";
      const again = await store.catalogue(false);
      assert.equal(harness.calls.length, 1, "a second call within the hour does not fetch");
      assert.equal(again.apps[0]?.name, "Good", "the answer is a copy");

      harness.clock.advance(30 * 60 * 1000);
      await store.catalogue(false);
      assert.equal(harness.calls.length, 1, "30 minutes later still uses the cache");

      harness.clock.set(START + 61 * 60 * 1000);
      await store.catalogue(false);
      assert.equal(harness.calls.length, 2, "past the hour it fetches again");

      await store.catalogue(true);
      assert.equal(harness.calls.length, 3, "refresh always fetches");
    });
  });

  it("fills the lenient defaults for an otherwise valid record", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([{ id: "plain", kind: "site", name: "  Plain  ", entry: "https://plain.example/" }]),
      );
      const catalogue = await (await harness.store()).catalogue(false);
      assert.deepEqual(catalogue.apps, [
        {
          id: "plain",
          kind: "site",
          name: "Plain",
          description: "",
          icon: { name: "", url: "", file: "", text: "", ink: false },
          color: "",
          categories: [],
          layouts: ["phone", "desktop"],
          entry: "https://plain.example/",
          window: null,
          adapter: null,
          uses: [],
          version: "",
          filesHash: "",
          lock: null,
          home: null,
          source: "catalogue",
          tested: [],
        },
      ]);
    });
  });

  it("falls back to the cached apps and base when a fetch fails", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([validApp({ id: "one", name: "One" })]),
      );
      const store = await harness.store();
      const fresh = await store.catalogue(false);
      assert.equal(fresh.offline, false);

      harness.clock.advance(HOUR + 1);
      harness.failures.add(CATALOGUE_URL);
      const offline = await store.catalogue(false);
      assert.equal(offline.offline, true);
      assert.equal(offline.base, BASE);
      assert.deepEqual(offline.apps, fresh.apps);
      assert.equal(offline.fetchedAt, fresh.fetchedAt);
    });
  });

  it("treats a non-JSON body and a body without an apps array as failures", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([validApp({ id: "one", name: "One" })]),
      );
      const store = await harness.store();
      await store.catalogue(false);

      for (const body of ["not json at all", JSON.stringify({ other: [] }), JSON.stringify([])]) {
        harness.clock.advance(HOUR + 1);
        harness.bodies.set(CATALOGUE_URL, body);
        const answer = await store.catalogue(false);
        assert.equal(answer.offline, true, body);
        assert.equal(answer.apps.length, 1, body);
      }
    });
  });

  it("answers an empty offline catalogue when there is no cache", async () => {
    await withStore(async (harness) => {
      harness.failures.add(CATALOGUE_URL);
      const answer: Catalogue = await (await harness.store()).catalogue(false);
      assert.deepEqual(answer, { base: "", apps: [], defaults: [], fetchedAt: 0, offline: true });
    });
  });

  it("reads the cached catalogue and the installed list back in a new Store", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([validApp({ id: "one", name: "One" })]),
      );
      const first = await harness.store();
      const catalogue = await first.catalogue(false);
      await first.installApp(validApp({ id: "kept", name: "Kept" }), choiceOf());

      harness.failures.add(CATALOGUE_URL);
      const second = await harness.store();
      assert.deepEqual(second.list(), first.list());
      assert.deepEqual(second.list()[0]?.id, "kept");

      const reread = await second.catalogue(false);
      assert.equal(reread.offline, false);
      assert.equal(reread.base, BASE);
      assert.deepEqual(reread.apps, catalogue.apps);
      assert.equal(reread.fetchedAt, catalogue.fetchedAt);
    });
  });
});

describe("store catalogue signatures", () => {
  it("refuses a catalogue whose signature does not verify, keeping the last checked one", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "one", name: "One" })]));
      const store = await harness.store();
      const fresh = await store.catalogue(false);
      assert.equal(fresh.offline, false);

      harness.clock.advance(HOUR + 1);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "two", name: "Two" })]));
      harness.bodies.set(CATALOGUE_URL + ".sig", "AAAA");
      const offline = await store.catalogue(false);
      assert.equal(offline.offline, true);
      assert.deepEqual(offline.apps.map((app) => app.id), ["one"]);
      assert.equal(offline.fetchedAt, fresh.fetchedAt);
    });
  });

  it("refuses a missing signature unless allowUnsigned, never fetching an unbacked list", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "one", name: "One" })]));
      harness.failures.add(CATALOGUE_URL + ".sig");

      const strict = await (await harness.store()).catalogue(false);
      assert.deepEqual(strict, { base: "", apps: [], defaults: [], fetchedAt: 0, offline: true });

      const unsigned = await (await harness.store({ allowUnsigned: true })).catalogue(false);
      assert.equal(unsigned.offline, false);
      assert.deepEqual(unsigned.apps.map((app) => app.id), ["one"]);
    });
  });

  it("refuses every catalogue when the public key file is absent", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "one", name: "One" })]));
      const store = await harness.store({ publicKey: join(harness.root, "nowhere.rsa.pub") });
      const answer = await store.catalogue(false);
      assert.equal(answer.offline, true);
      assert.deepEqual(answer.apps, []);
    });
  });
});

describe("store defaults", () => {
  it("reads and caches the defaults, dropping invalid entries", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody(
          [validApp({ id: "one" }), validApp({ id: "two" })],
          BASE,
          [
            { id: "two", start: true },
            { id: "bad id", start: false },
            { id: "one" },
            { id: "three", start: "yes" },
          ],
        ),
      );
      const store = await harness.store();
      const catalogue = await store.catalogue(false);
      assert.deepEqual(catalogue.defaults, [{ id: "two", start: true }]);

      const cached = readCatalogue(harness) as { defaults: unknown };
      assert.deepEqual(cached.defaults, [{ id: "two", start: true }]);

      const second = await harness.store();
      const reread = await second.catalogue(false);
      assert.deepEqual(reread.defaults, [{ id: "two", start: true }]);
    });
  });

  it("installs the defaults once, with only the install-kind uses, start and notifications", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody(
          [
            validApp({ id: "hn", uses: [] }),
            validApp({ id: "wa", uses: ["notifications", "location", "system:battery", "camera"] }),
            validApp({ id: "x", uses: ["notifications", "system:network"] }),
          ],
          BASE,
          [
            { id: "hn", start: true },
            { id: "missing", start: true },
            { id: "wa", start: false },
            { id: "x", start: true },
          ],
        ),
      );
      const store = await harness.store();
      await store.installDefaults();

      const apps = store.list();
      assert.deepEqual(apps.map((app) => app.id), ["hn", "wa", "x"]);
      assert.deepEqual(apps.map((app) => app.start), [true, false, true]);
      assert.deepEqual(apps.map((app) => app.granted), [[], ["notifications", "system:battery"], ["notifications", "system:network"]]);
      assert.deepEqual(apps.map((app) => app.refused), [[], [], []]);
      assert.deepEqual(apps.map((app) => app.notifications), [false, true, true]);
      assert.deepEqual(apps.map((app) => app.addedAt), [START, START, START]);
      assert.deepEqual(await readInstalled(harness), apps);

      harness.clock.advance(5000);
      await store.installDefaults();
      assert.deepEqual(store.list(), apps, "a second call changes nothing");
      assert.deepEqual(harness.calls, [CATALOGUE_URL], "a second call fetches nothing");
    });
  });

  it("waits, writing nothing, while the catalogue lists no defaults", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "one" })], BASE, []));
      const store = await harness.store();
      await store.installDefaults();
      assert.deepEqual(store.list(), []);
      assert.equal(existsSync(join(harness.share, "installed.json")), false);
    });
  });

  it("skips a default whose adapter cannot be fetched and installs the rest", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody(
          [
            validApp({ id: "wa", adapter: { css: "", js: "a.js", runAt: "document-idle" } }),
            validApp({ id: "hn" }),
          ],
          BASE,
          [
            { id: "wa", start: false },
            { id: "hn", start: true },
          ],
        ),
      );
      harness.failures.add(BASE + "wa/a.js");
      const store = await harness.store();
      await store.installDefaults();
      assert.deepEqual(store.list().map((app) => app.id), ["hn"]);
      assert.deepEqual((await readInstalled(harness)).map((app) => app.id), ["hn"]);
    });
  });

  it("writes nothing when the catalogue cannot be had", async () => {
    await withStore(async (harness) => {
      harness.failures.add(CATALOGUE_URL);
      const store = await harness.store();
      await store.installDefaults();
      assert.deepEqual(store.list(), []);
      assert.equal(existsSync(join(harness.share, "installed.json")), false);
    });
  });
});

describe("store installApp", () => {
  it("adds a valid app, saves it, emits it and takes its times from the clock", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      const answer = await store.installApp(validApp({ id: "fresh", name: "Fresh" }), choiceOf());

      assert.equal(answer.length, 1);
      assert.equal(answer[0]?.id, "fresh");
      assert.equal(answer[0]?.addedAt, START);
      assert.equal(answer[0]?.updatedAt, START);
      assert.deepEqual(answer[0]?.granted, ["notifications"]);
      assert.equal(answer[0]?.start, true);
      assert.equal(answer[0]?.notifications, true);
      assert.equal(harness.emitted.length, 1);
      assert.deepEqual(harness.emitted[0], answer);
      assert.deepEqual(await readInstalled(harness), answer);
    });
  });

  it("intersects granted with the app's uses", async () => {
    await withStore(async (harness) => {
      const answer = await (await harness.store()).installApp(
          validApp({ id: "grant", uses: ["notifications", "location"] }),
          choiceOf({ granted: ["notifications", "camera", "location"] }),
        );
      assert.deepEqual(answer[0]?.granted, ["location", "notifications"]);
    });
  });

  it("keeps refused filtered to the app's uses, sorted and without repeats", async () => {
    await withStore(async (harness) => {
      const answer = await (await harness.store()).installApp(
        validApp({ id: "refuse", uses: ["notifications", "location", "camera"] }),
        choiceOf({ granted: [], notifications: false, refused: ["location", "camera", "location", "microphone"] }),
      );
      assert.deepEqual(answer[0]?.refused, ["camera", "location"]);
      assert.deepEqual(answer[0]?.granted, []);
      assert.deepEqual((await readInstalled(harness))[0]?.refused, ["camera", "location"]);
    });
  });

  it("keeps an id granted and refused only in refused", async () => {
    await withStore(async (harness) => {
      const answer = await (await harness.store()).installApp(
        validApp({ id: "both", uses: ["location", "camera", "microphone"] }),
        choiceOf({ notifications: false, granted: ["location", "camera"], refused: ["location", "microphone"] }),
      );
      assert.deepEqual(answer[0]?.granted, ["camera"]);
      assert.deepEqual(answer[0]?.refused, ["location", "microphone"]);
    });
  });

  it("reads an old row without refused as an empty list and makes notifications agree", async () => {
    await withStore(async (harness) => {
      mkdirSync(harness.share, { recursive: true });
      writeFileSync(
        join(harness.share, "installed.json"),
        JSON.stringify([{ ...validApp({ id: "old", uses: ["notifications", "location"] }), granted: ["location"], start: true, notifications: true, addedAt: 5, updatedAt: 6 }]),
      );
      const store = await harness.store();
      const app = store.list()[0];
      assert.deepEqual(app?.refused, []);
      assert.deepEqual(app?.granted, ["location", "notifications"]);
      assert.equal(app?.notifications, true);
    });
  });

  it("lets the notifications switch decide granted, on install and on update", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      const first = await store.installApp(
        validApp({ id: "notify", uses: ["notifications", "location"] }),
        choiceOf({ granted: ["notifications", "location"], notifications: false }),
      );
      assert.equal(first[0]?.notifications, false);
      assert.deepEqual(first[0]?.granted, ["location"]);

      const answer = await store.updateInstalled(
        "notify",
        choiceOf({ granted: ["location"], refused: ["notifications"], notifications: true }),
      );
      assert.equal(answer[0]?.notifications, true);
      assert.deepEqual(answer[0]?.granted, ["location", "notifications"], "the switch adds notifications");
      assert.deepEqual(answer[0]?.refused, [], "and takes it out of refused");
    });
  });

  it("replaces the same id but keeps the first addedAt and moves updatedAt", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      const first = await store.installApp(validApp({ id: "same", name: "First" }), choiceOf());
      const firstAddedAt = first[0]!.addedAt;

      harness.clock.advance(5000);
      const replaced = await store.installApp(
        validApp({ id: "same", name: "Second" }),
        choiceOf({ start: false }),
      );
      assert.equal(replaced.length, 1);
      assert.equal(replaced[0]?.name, "Second");
      assert.equal(replaced[0]?.addedAt, firstAddedAt);
      assert.equal(replaced[0]?.updatedAt, START + 5000);
      assert.equal(replaced[0]?.start, false);
      assert.deepEqual(await readInstalled(harness), replaced);
      assert.equal(harness.emitted.length, 2);
    });
  });

  it("drops an invalid path from the icon and the adapter", async () => {
    await withStore(async (harness) => {
      const answer = await (await harness.store()).installApp(
        validApp({
          source: "site",
          icon: { name: "", url: "", file: "../x", text: "", ink: false },
          adapter: { css: "../x", js: "ok.js", runAt: "whenever" },
        }),
        choiceOf(),
      );
      assert.equal(answer[0]?.icon.file, "");
      assert.equal(answer[0]?.adapter?.css, "");
      assert.equal(answer[0]?.adapter?.js, "ok.js");
      assert.equal(answer[0]?.adapter?.runAt, "document-idle");
    });
  });

  it("refuses invalid apps and shell apps, leaving the list unchanged", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await store.installApp(validApp({ id: "keep", name: "Keep" }), choiceOf());
      const before = store.list();
      const savedBefore = await readInstalled(harness);
      const emittedBefore = harness.emitted.length;

      const invalid: unknown[] = [
        null,
        "an app",
        42,
        [],
        validApp({ id: "Uppercase" }),
        validApp({ id: "has spaces" }),
        validApp({ id: "x".repeat(41) }),
        validApp({ kind: "application" }),
        validApp({ name: "" }),
        validApp({ name: "   " }),
        validApp({ name: "n".repeat(61) }),
        validApp({ entry: "http://example.org/" }),
        validApp({ kind: "shell", entry: "" }),
      ];
      for (const input of invalid) {
        const answer = await store.installApp(input, choiceOf());
        assert.deepEqual(answer, before);
      }

      assert.deepEqual(store.list(), before);
      assert.deepEqual(await readInstalled(harness), savedBefore);
      assert.equal(harness.emitted.length, emittedBefore, "a refused app is not announced");
    });
  });

  it("fetches the adapter files from the catalogue base and saves their text", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "whatsapp" })]));
      const store = await harness.store();
      await store.catalogue(false);
      const app = validApp({
        id: "whatsapp",
        name: "WhatsApp",
        adapter: { css: "extension/adapter.css", js: "extension/adapter.js", runAt: "document-start" },
      });
      const cssUrl = BASE + "whatsapp/extension/adapter.css";
      const jsUrl = BASE + "whatsapp/extension/adapter.js";
      harness.bodies.set(cssUrl, "html { color: red; }");
      harness.bodies.set(jsUrl, "console.log('adapter');");

      const answer = await store.installApp(app, choiceOf());
      assert.equal(answer[0]?.id, "whatsapp");
      assert.deepEqual(harness.calls, [CATALOGUE_URL, cssUrl, jsUrl]);
      assert.equal(readFileSync(join(harness.share, "apps", "whatsapp", "adapter.css"), "utf8"), "html { color: red; }");
      assert.equal(readFileSync(join(harness.share, "apps", "whatsapp", "adapter.js"), "utf8"), "console.log('adapter');");
      assert.deepEqual(store.appAdapter("whatsapp"), {
        css: "html { color: red; }",
        js: "console.log('adapter');",
        runAt: "document-start",
      });
    });
  });

  it("fetches the catalogue first when there is no cached one, for its base", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "whatsapp" })]));
      const cssUrl = BASE + "whatsapp/extension/adapter.css";
      const jsUrl = BASE + "whatsapp/extension/adapter.js";
      harness.bodies.set(cssUrl, "css");
      harness.bodies.set(jsUrl, "js");
      const store = await harness.store();

      await store.installApp(
        validApp({
          id: "whatsapp",
          adapter: { css: "extension/adapter.css", js: "extension/adapter.js", runAt: "document-idle" },
        }),
        choiceOf(),
      );
      assert.deepEqual(harness.calls, [CATALOGUE_URL, cssUrl, jsUrl]);
      assert.deepEqual(store.appAdapter("whatsapp"), { css: "css", js: "js", runAt: "document-idle" });
    });
  });

  it("refuses the install when a layout file cannot be fetched, saving nothing", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "whatsapp" })]));
      const store = await harness.store();
      await store.catalogue(false);
      const app = validApp({
        id: "whatsapp",
        name: "WhatsApp",
        adapter: { css: "extension/adapter.css", js: "extension/adapter.js", runAt: "document-idle" },
      });
      harness.bodies.set(BASE + "whatsapp/extension/adapter.css", "css");
      harness.failures.add(BASE + "whatsapp/extension/adapter.js");

      await assert.rejects(store.installApp(app, choiceOf()), /could not fetch WhatsApp's phone layout:/);
      assert.deepEqual(store.list(), []);
      assert.equal(existsSync(join(harness.share, "installed.json")), false);
      assert.equal(existsSync(join(harness.share, "apps", "whatsapp")), false);
      assert.deepEqual(harness.emitted, []);
    });
  });

  it("fetches nothing for an app without an adapter", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "plain" })]));
      const store = await harness.store();
      await store.catalogue(false);
      await store.installApp(validApp({ id: "plain", adapter: null }), choiceOf());
      assert.deepEqual(harness.calls, [CATALOGUE_URL]);
      assert.equal(existsSync(join(harness.share, "apps", "plain")), false);
      assert.deepEqual(store.appAdapter("plain"), { css: "", js: "", runAt: "document-idle" });
    });
  });

  it("fetches nothing for a site the person added, even with an adapter field", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "someone" })]));
      const store = await harness.store();
      await store.catalogue(false);
      await store.installApp(
        validApp({
          id: "someone",
          source: "site",
          entry: "https://someone.example/",
          adapter: { css: "a.css", js: "a.js", runAt: "document-idle" },
        }),
        choiceOf(),
      );
      assert.deepEqual(harness.calls, [CATALOGUE_URL]);
      assert.equal(existsSync(join(harness.share, "apps", "someone")), false);
      assert.deepEqual(store.appAdapter("someone"), { css: "", js: "", runAt: "document-idle" });
    });
  });

  it("replaces the layout files on a reinstall", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "whatsapp" })]));
      const store = await harness.store();
      await store.catalogue(false);
      const app = validApp({
        id: "whatsapp",
        adapter: { css: "extension/adapter.css", js: "extension/adapter.js", runAt: "document-idle" },
      });
      const cssUrl = BASE + "whatsapp/extension/adapter.css";
      const jsUrl = BASE + "whatsapp/extension/adapter.js";
      harness.bodies.set(cssUrl, "first css");
      harness.bodies.set(jsUrl, "first js");
      await store.installApp(app, choiceOf());

      harness.bodies.set(cssUrl, "second css");
      harness.bodies.set(jsUrl, "second js");
      await store.installApp(app, choiceOf());

      assert.deepEqual(store.appAdapter("whatsapp"), {
        css: "second css",
        js: "second js",
        runAt: "document-idle",
      });
      assert.deepEqual(harness.calls, [CATALOGUE_URL, cssUrl, jsUrl, cssUrl, jsUrl]);
    });
  });

  it("answers the empty layout for an unknown id", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      assert.deepEqual(store.appAdapter("missing"), { css: "", js: "", runAt: "document-idle" });
    });
  });
});

describe("store Light apps", () => {
  it("refuses to install an app that needs a newer api than this carlOS serves", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await assert.rejects(store.installApp(lightRecord({ api: 11 }), choiceOf()), /Notes needs api 11, but this carlOS serves api 10/);
      assert.deepEqual(store.list(), []);
    });
  });

  it("installs a bundle from the catalogue, writing every file and current", async () => {
    await withStore(async (harness) => {
      const logo = Buffer.from([0, 1, 2, 255, 128]);
      const hash = setBundle(harness, "notes", "1.0.0", [
        { path: "index.html", body: "<h1>Notes</h1>" },
        { path: "assets/app.js", body: "console.log('notes');" },
        { path: "assets/logo.png", body: logo },
      ]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: hash })]));
      const store = await harness.store();
      await store.catalogue(false);

      const answer = await store.installApp(lightRecord(), choiceOf());
      assert.equal(answer.length, 1);
      assert.equal(answer[0]?.kind, "light");
      assert.equal(answer[0]?.entry, "bundle/");
      assert.equal(answer[0]?.version, "1.0.0");

      const root = join(harness.share, "apps", "notes");
      assert.equal(readFileSync(join(root, "current"), "utf8"), "1.0.0");
      assert.equal(readFileSync(join(root, "1.0.0", "index.html"), "utf8"), "<h1>Notes</h1>");
      assert.equal(readFileSync(join(root, "1.0.0", "assets", "app.js"), "utf8"), "console.log('notes');");
      assert.deepEqual(readFileSync(join(root, "1.0.0", "assets", "logo.png")), logo);
      assert.deepEqual(harness.calls, [
        CATALOGUE_URL,
        bundleUrl("notes", "files.json"),
        bundleUrl("notes", "index.html"),
        bundleUrl("notes", "assets/app.js"),
        bundleUrl("notes", "assets/logo.png"),
      ]);
    });
  });

  it("refuses a files.json that is not the one the catalogue hashed, changing nothing", async () => {
    await withStore(async (harness) => {
      setBundle(harness, "notes", "1.0.0", [{ path: "index.html", body: "<h1>Notes</h1>" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: "a".repeat(64) })]));
      const store = await harness.store();
      await store.catalogue(false);

      await assert.rejects(
        store.installApp(lightRecord(), choiceOf()),
        /files\.json does not match the catalogue/,
      );
      assert.deepEqual(store.list(), []);
      assert.equal(existsSync(join(harness.share, "apps", "notes")), false);
    });
  });

  it("refuses a file that is not the one files.json hashed, changing nothing", async () => {
    await withStore(async (harness) => {
      const hash = setBundle(harness, "notes", "1.0.0", [{ path: "index.html", body: "<h1>Notes</h1>" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: hash })]));
      harness.bytes.set(bundleUrl("notes", "index.html"), Buffer.from("<h1>N0tes</h1>"));
      const store = await harness.store();
      await store.catalogue(false);

      await assert.rejects(
        store.installApp(lightRecord(), choiceOf()),
        /does not match its sha256/,
      );
      assert.deepEqual(store.list(), []);
      assert.equal(existsSync(join(harness.share, "apps", "notes")), false);
    });
  });

  it("refuses a files.json invalid in each way, changing nothing", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: "0".repeat(64) })]));
      const store = await harness.store();
      await store.catalogue(false);

      const tooMany = Array.from({ length: 501 }, (_all, index) => ({ path: "f" + String(index) + ".txt", size: 1 }));
      const invalid: unknown[] = [
        { version: "2.0.0", files: [{ path: "index.html", size: 1 }] },
        { version: "1.0.0", files: [{ path: "../x", size: 1 }, { path: "index.html", size: 1 }] },
        { version: "1.0.0", files: tooMany },
        { version: "1.0.0", files: [{ path: "index.html", size: 5 * 1024 * 1024 + 1 }] },
        { version: "1.0.0", files: [{ path: "app.js", size: 1 }] },
      ];
      for (const bundle of invalid) {
        harness.bodies.set(bundleUrl("notes", "files.json"), JSON.stringify(bundle));
        await assert.rejects(
          store.installApp(lightRecord(), choiceOf()),
          /could not fetch Notes:/,
        );
        assert.deepEqual(store.list(), []);
        assert.equal(existsSync(join(harness.share, "apps", "notes")), false);
        assert.equal(existsSync(join(harness.share, "installed.json")), false);
      }
    });
  });

  it("keeps the previous version and current when a file fetch fails", async () => {
    await withStore(async (harness) => {
      const hash = setBundle(harness, "notes", "1.0.0", [{ path: "index.html", body: "first" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: hash })]));
      const store = await harness.store();
      await store.catalogue(false);

      await store.installApp(lightRecord({ version: "1.0.0" }), choiceOf());
      const before = store.list();

      harness.bodies.set(
        bundleUrl("notes", "files.json"),
        filesJson("2.0.0", [
          { path: "index.html", size: 6 },
          { path: "app.js", size: 1 },
        ]),
      );
      harness.bytes.set(bundleUrl("notes", "index.html"), Buffer.from("second"));
      harness.failures.add(bundleUrl("notes", "app.js"));

      await assert.rejects(
        store.installApp(lightRecord({ version: "2.0.0" }), choiceOf()),
        /could not fetch Notes:/,
      );
      assert.deepEqual(store.list(), before);
      const root = join(harness.share, "apps", "notes");
      assert.equal(readFileSync(join(root, "current"), "utf8"), "1.0.0");
      assert.equal(readFileSync(join(root, "1.0.0", "index.html"), "utf8"), "first");
      assert.equal(existsSync(join(root, "2.0.0")), false);
    });
  });

  it("keeps the current version and the one before it when a new one arrives", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      const root = join(harness.share, "apps", "notes");

      for (const version of ["0.9.0", "1.0.0", "1.1.0"]) {
        const hash = setBundle(harness, "notes", version, [{ path: "index.html", body: version }]);
        harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ version, filesHash: hash })]));
        await store.catalogue(true);
        await store.installApp(lightRecord({ version }), choiceOf());
      }

      assert.equal(readFileSync(join(root, "current"), "utf8"), "1.1.0");
      assert.deepEqual(readdirSync(root).sort(), ["1.0.0", "1.1.0", "current"]);
      assert.equal(readFileSync(join(root, "1.0.0", "index.html"), "utf8"), "1.0.0");
      assert.equal(readFileSync(join(root, "1.1.0", "index.html"), "utf8"), "1.1.0");
    });
  });

  it("refuses a light app that did not come from the catalogue", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      const answer = await store.installApp(
        lightRecord({ id: "local", source: "site" }),
        choiceOf(),
      );
      assert.deepEqual(answer, []);
      assert.deepEqual(harness.calls, []);
      assert.equal(existsSync(join(harness.share, "apps", "local")), false);
    });
  });

  it("answers appOrigin for a light app, a site and an unknown id", async () => {
    await withStore(async (harness) => {
      const hash = setBundle(harness, "notes", "1.0.0", [{ path: "index.html", body: "hi" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ filesHash: hash })]));
      const store = await harness.store({ port: 4567 });
      await store.catalogue(false);
      await store.installApp(lightRecord(), choiceOf());
      await store.installApp(validApp({ id: "site", name: "Site", entry: "https://site.example/" }), choiceOf());

      assert.equal(store.appOrigin("notes"), "http://notes.apps.localhost:4567/");
      assert.equal(store.appOrigin("site"), "");
      assert.equal(store.appOrigin("missing"), "");
      assert.equal(store.isLightApp("notes"), true);
      assert.equal(store.isLightApp("site"), false);
    });
  });
});

describe("store upgrades", () => {
  const installOld = async (harness: Harness): Promise<Store> => {
    const hash = setBundle(harness, "notes", "1.0.0", [{ path: "index.html", body: "one" }]);
    harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ version: "1.0.0", filesHash: hash })]));
    const store = await harness.store();
    await store.catalogue(true);
    await store.installApp(lightRecord({ version: "1.0.0" }), choiceOf({ granted: ["notifications", "location"] }));
    return store;
  };

  it("installs the catalogue's newer version, moving current, keeping the previous, and keeping the grants", async () => {
    await withStore(async (harness) => {
      const store = await installOld(harness);
      harness.clock.advance(1000);

      const hash = setBundle(harness, "notes", "1.1.0", [{ path: "index.html", body: "two" }]);
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([lightRecord({ version: "1.1.0", filesHash: hash, uses: ["notifications", "location", "contacts:read"] })]),
      );
      await store.catalogue(true);

      const answer = await store.upgradeApp("notes");
      const entry = answer.find((app) => app.id === "notes");
      assert.equal(entry?.version, "1.1.0");
      assert.deepEqual(entry?.granted, ["location", "notifications"], "the person's grants are kept");
      assert.equal(entry?.granted.includes("contacts:read"), false, "a new use is not granted silently");
      assert.equal(entry?.refused.includes("contacts:read"), false);
      assert.equal(entry?.start, true);
      assert.equal(entry?.notifications, true);
      assert.ok((entry?.updatedAt ?? 0) > (entry?.addedAt ?? 0));

      const root = join(harness.share, "apps", "notes");
      assert.equal(readFileSync(join(root, "current"), "utf8"), "1.1.0");
      assert.equal(readFileSync(join(root, "1.1.0", "index.html"), "utf8"), "two");
      assert.deepEqual(readdirSync(root).sort(), ["1.0.0", "1.1.0", "current"]);
    });
  });

  it("refuses a newer version that needs an api this carlOS does not serve, keeping the old one", async () => {
    await withStore(async (harness) => {
      const store = await installOld(harness);
      const hash = setBundle(harness, "notes", "1.1.0", [{ path: "index.html", body: "two" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ version: "1.1.0", api: 11, filesHash: hash })]));
      await store.catalogue(true);

      await assert.rejects(store.upgradeApp("notes"), /Notes needs api 11, but this carlOS serves api 10/);
      assert.equal(store.list()[0]?.version, "1.0.0");
      assert.equal(readFileSync(join(harness.share, "apps", "notes", "current"), "utf8"), "1.0.0");
    });
  });

  it("refuses to update a system app from the catalogue", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, lightRecord({ id: "terminal", name: "Terminal", system: true }), "1.0.0", "system");
      const store = await harness.store({ systemDir: harness.system });
      await assert.rejects(store.upgradeApp("terminal"), /Terminal is part of the system/);
    });
  });

  it("refuses to update a developer's app from the catalogue", async () => {
    await withStore(async (harness) => {
      const routes = new Map<string, string>();
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "dev-notes", name: "Dev Notes", version: "1.0.0" })));
      routes.set(
        "/files.json",
        JSON.stringify({ version: "1.0.0", files: [{ path: "index.html", size: 3, sha256: createHash("sha256").update(Buffer.from("one")).digest("hex") }] }),
      );
      routes.set("/index.html", "one");
      const server = await serveRoutes(routes);
      try {
        const store = await harness.store();
        await store.installDeveloper(server.url);
        await assert.rejects(store.upgradeApp("dev-notes"), /installed from an address/);
        assert.equal(store.list()[0]?.version, "1.0.0");
      } finally {
        await server.close();
      }
    });
  });

  it("keeps the old version when the newer bundle does not check", async () => {
    await withStore(async (harness) => {
      const store = await installOld(harness);
      const hash = setBundle(harness, "notes", "1.1.0", [{ path: "index.html", body: "two" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ version: "1.1.0", filesHash: hash })]));
      await store.catalogue(true);
      harness.bytes.set(bundleUrl("notes", "index.html"), Buffer.from("tw0"));

      await assert.rejects(store.upgradeApp("notes"), /does not match its sha256/);
      assert.equal(store.list()[0]?.version, "1.0.0");
      const root = join(harness.share, "apps", "notes");
      assert.equal(readFileSync(join(root, "current"), "utf8"), "1.0.0");
      assert.equal(existsSync(join(root, "1.1.0")), false);
    });
  });

  it("compares versions by number, part by part", () => {
    assert.ok(compareVersions("1.0.1", "1.0") > 0);
    assert.ok(compareVersions("1.0", "1.0.1") < 0);
    assert.equal(compareVersions("1.0.0", "1.0"), 0);
    assert.ok(compareVersions("10.0", "9.9") > 0);
    assert.equal(compareVersions("2.0.0-beta", "2.0.0"), 0);
  });
});

describe("store developer install", () => {
  const listing = (version: string, files: Array<{ path: string; body: string }>): string =>
    JSON.stringify({
      version,
      files: files.map((file) => ({
        path: file.path,
        size: Buffer.byteLength(file.body),
        sha256: createHash("sha256").update(Buffer.from(file.body, "utf8")).digest("hex"),
      })),
    });

  it("installs a Light app from an http folder, marks it developer, and reinstalls it", async () => {
    await withStore(async (harness) => {
      const routes = new Map<string, string>();
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "dev-notes", name: "Dev Notes", version: "1.0.0" })));
      routes.set("/files.json", listing("1.0.0", [{ path: "index.html", body: "<h1>one</h1>" }]));
      routes.set("/index.html", "<h1>one</h1>");
      const server = await serveRoutes(routes);
      try {
        const store = await harness.store();
        const answer = await store.installDeveloper(server.url);
        assert.equal(answer.length, 1);
        assert.equal(answer[0]?.id, "dev-notes");
        assert.equal(answer[0]?.source, "developer");
        assert.equal(answer[0]?.entry, server.url);
        const root = join(harness.share, "apps", "dev-notes");
        assert.equal(readFileSync(join(root, "current"), "utf8"), "1.0.0");
        assert.equal(readFileSync(join(root, "1.0.0", "index.html"), "utf8"), "<h1>one</h1>");

        routes.set("/files.json", listing("1.0.0", [{ path: "index.html", body: "<h1>two</h1>" }]));
        routes.set("/index.html", "<h1>two</h1>");
        const again = await store.installDeveloper(server.url);
        assert.equal(again[0]?.source, "developer");
        assert.equal(readFileSync(join(root, "1.0.0", "index.html"), "utf8"), "<h1>two</h1>");
      } finally {
        await server.close();
      }
    });
  });

  it("lets a developer's app keep the companion page its record names", async () => {
    await withStore(async (harness) => {
      const files = [{ path: "index.html", body: "<h1>one</h1>" }, { path: "page.js", body: "1;" }];
      const page = { entry: "https://chat.example/", script: "page.js", hosts: ["chat.example"] };
      const routes = new Map<string, string>(files.map((file) => ["/" + file.path, file.body]));
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "dev-page", name: "Dev Page", version: "1.0.0", api: 10, uses: ["page", "library:all"], page })));
      routes.set("/files.json", listing("1.0.0", files));
      const server = await serveRoutes(routes);
      try {
        const answer = await (await harness.store()).installDeveloper(server.url);
        assert.deepEqual(answer[0]?.page, page);
        assert.deepEqual(answer[0]?.granted, ["page"]);
      } finally {
        await server.close();
      }
    });
  });

  it("forces system false for a developer's app that claims it", async () => {
    await withStore(async (harness) => {
      const routes = new Map<string, string>();
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "dev-system", name: "Dev System", version: "1.0.0", system: true })));
      routes.set("/files.json", listing("1.0.0", [{ path: "index.html", body: "<h1>one</h1>" }]));
      routes.set("/index.html", "<h1>one</h1>");
      const server = await serveRoutes(routes);
      try {
        const answer = await (await harness.store()).installDeveloper(server.url);
        assert.equal(answer[0]?.id, "dev-system");
        assert.equal(answer[0]?.system, undefined);
      } finally {
        await server.close();
      }
    });
  });

  it("replaces a developer record with the system app of the same id and refuses installing over it", async () => {
    await withStore(async (harness) => {
      const routes = new Map<string, string>();
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "lightcode", name: "Lightcode", version: "0.1.1" })));
      routes.set("/files.json", listing("0.1.1", [{ path: "index.html", body: "<h1>developer</h1>" }]));
      routes.set("/index.html", "<h1>developer</h1>");
      const server = await serveRoutes(routes);
      try {
        const first = await harness.store();
        await first.installDeveloper(server.url);
        const developer = first.list().find((app) => app.id === "lightcode");
        assert.equal(developer?.source, "developer");

        writeSystem(
          harness.system,
          lightRecord({ id: "lightcode", name: "Lightcode", version: "0.1.2", uses: ["computer:sessions"], system: true }),
          "0.1.2",
          "system",
        );
        const second = await harness.store({ systemDir: harness.system });
        const rows = second.list().filter((app) => app.id === "lightcode");
        assert.equal(rows.length, 1, "one row for the id");
        assert.equal(rows[0]?.source, "shell", "the system row wins");
        assert.equal(rows[0]?.system, true);
        assert.equal(rows[0]?.version, "0.1.2");
        assert.equal(rows[0]?.entry, "bundle/");
        assert.deepEqual(rows[0]?.granted, ["computer:sessions"]);
        await assert.rejects(second.installDeveloper(server.url), /Lightcode is part of the system/);
        assert.equal(second.list().find((app) => app.id === "lightcode")?.version, "0.1.2");
      } finally {
        await server.close();
      }
    });
  });

  it("refuses a non-http address and a file that does not match its hash, keeping nothing", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await assert.rejects(store.installDeveloper("file:///tmp/app/"), /http\(s\) address/);

      const routes = new Map<string, string>();
      routes.set("/app.json", JSON.stringify(lightRecord({ id: "dev-bad", name: "Bad", version: "1.0.0" })));
      routes.set("/files.json", listing("1.0.0", [{ path: "index.html", body: "<h1>good</h1>" }]));
      routes.set("/index.html", "<h1>go0d</h1>");
      const server = await serveRoutes(routes);
      try {
        await assert.rejects(store.installDeveloper(server.url), /does not match its sha256/);
        assert.deepEqual(store.list(), []);
        assert.equal(existsSync(join(harness.share, "apps", "dev-bad")), false);
      } finally {
        await server.close();
      }
    });
  });
});

describe("store lock screens", () => {
  it("validates a lockscreen's look: the theme it suggests, its mark and preview", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([
          lockRecord({
            lock: { theme: "Not An Id", mark: "../escape.svg", preview: "preview.png" },
          }),
          lockRecord({ id: "lock-suggests", lock: { theme: "night", mark: "mark.svg", preview: "" } }),
          lockRecord({ id: "no-lock", lock: null }),
          validApp({
            id: "plain",
            kind: "site",
            entry: "https://plain.example/",
            lock: { theme: "cobalt", mark: "", preview: "" },
          }),
        ]),
      );
      const apps = (await (await harness.store()).catalogue(false)).apps;
      const look = apps.find((app) => app.id === "lock-mustache");
      assert.equal(look?.lock?.theme, "", "a theme that is not an id suggests none");
      assert.equal(look?.lock?.mark, "");
      assert.equal(look?.lock?.preview, "preview.png");
      assert.equal(apps.find((app) => app.id === "lock-suggests")?.lock?.theme, "night");
      assert.equal(apps.find((app) => app.id === "no-lock"), undefined, "a lockscreen without a look is refused");
      assert.equal(apps.find((app) => app.id === "plain")?.lock, null);
    });
  });

  it("serves a system package's origin and refuses uninstalling or installing over it", async () => {
    await withStore(async (harness) => {
      const record = lockRecord({ id: "lock-system", name: "System" });
      writeSystem(harness.system, record, "1.0.0", "system lock");
      const store = await harness.store({ systemDir: harness.system, port: 4567 });

      assert.deepEqual(store.list(), []);
      assert.equal(store.isLightApp("lock-system"), true);
      assert.equal(store.appOrigin("lock-system"), "http://lock-system.apps.localhost:4567/");

      assert.deepEqual(await store.uninstallApp("lock-system"), []);
      assert.deepEqual(harness.emitted, [], "refusing to uninstall announces nothing");

      const installing = lockRecord({ id: "lock-system", name: "Over the system" });
      assert.deepEqual(await store.installApp(installing, choiceOf()), []);
      assert.deepEqual(harness.calls, [], "nothing is fetched for an install over a system package");
      assert.equal(existsSync(join(harness.share, "apps", "lock-system")), false);
    });
  });

  it("lists system then installed lockscreen packages and no other kind", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, lockRecord({ id: "lock-system", name: "System" }), "1.0.0", "system");
      const lockHash = setBundle(harness, "lock-installed", "1.0.0", [{ path: "index.html", body: "lock" }]);
      const notesHash = setBundle(harness, "notes", "1.0.0", [{ path: "index.html", body: "notes" }]);
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([
          lockRecord({ id: "lock-installed", name: "Installed", filesHash: lockHash }),
          lightRecord({ filesHash: notesHash }),
        ]),
      );
      const store = await harness.store({ systemDir: harness.system });
      await store.catalogue(false);

      await store.installApp(lockRecord({ id: "lock-installed", name: "Installed" }), choiceOf());
      await store.installApp(lightRecord(), choiceOf());

      const looks = store.lockLooks();
      assert.deepEqual(looks.map((app) => app.id), ["lock-system", "lock-installed"]);
      assert.equal(looks[0]?.source, "shell");
      assert.equal(looks[0]?.lock?.theme, "cobalt");
    });
  });
});

describe("store homes", () => {
  it("validates a home's look: the theme it suggests, bad options and choices left out, a home without one refused", async () => {
    await withStore(async (harness) => {
      const choices = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([
          homeRecord({
            home: {
              theme: "palette",
              options: [
                { id: "marks", name: "Marks", choices: [...choices, { id: "Bad Id", name: "x" }, { id: "a", name: "Again" }], default: "c" },
                { id: "lonely", name: "Lonely", choices: [{ id: "a", name: "A" }], default: "a" },
                { id: "", name: "No id", choices, default: "a" },
              ],
              preview: "../escape.png",
            },
          }),
          homeRecord({ id: "no-home", home: null }),
          homeRecord({ id: "no-version", version: "" }),
          lockRecord({ home: { theme: "cobalt", options: [], preview: "" } }),
        ]),
      );
      const apps = (await (await harness.store()).catalogue(false)).apps;
      const home = apps.find((app) => app.id === "home-mustache")?.home;
      assert.equal(home?.theme, "palette");
      assert.deepEqual(home?.options, [{ id: "marks", name: "Marks", choices, default: "a" }]);
      assert.equal(home?.preview, "");
      assert.equal(apps.find((app) => app.id === "no-home"), undefined, "a home without a look is refused");
      assert.equal(apps.find((app) => app.id === "no-version"), undefined, "a home without a version is refused");
      assert.equal(apps.find((app) => app.id === "lock-mustache")?.home, null, "only a home has a home's look");
    });
  });

  it("serves a system home on its own origin and lists system then installed homes, no other kind", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, homeRecord({ id: "home-system", name: "System" }), "1.0.0", "system home");
      writeSystem(harness.system, lockRecord({ id: "lock-system", name: "Lock" }), "1.0.0", "system lock");
      const hash = setBundle(harness, "home-installed", "1.0.0", [{ path: "index.html", body: "home" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([homeRecord({ id: "home-installed", name: "Installed", filesHash: hash })]));
      const store = await harness.store({ systemDir: harness.system, port: 4567 });
      await store.catalogue(false);
      await store.installApp(homeRecord({ id: "home-installed", name: "Installed" }), choiceOf());

      assert.equal(store.appOrigin("home-system"), "http://home-system.apps.localhost:4567/");
      assert.equal(store.appOrigin("home-installed"), "http://home-installed.apps.localhost:4567/");
      assert.deepEqual(store.homeLooks().map((app) => app.id), ["home-system", "home-installed"]);
      assert.equal(store.homeLooks()[0]?.source, "shell");
      assert.deepEqual(store.lockLooks().map((app) => app.id), ["lock-system"]);
      assert.deepEqual((await store.uninstallApp("home-system")).map((app) => app.id), ["home-installed"], "a system home is never uninstalled");
    });
  });
});

describe("store keyboards", () => {
  it("reads a keyboard's contract version, refuses one without it or a version, and lists system keyboards", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(
        CATALOGUE_URL,
        catalogueBody([
          keyboardRecord(),
          keyboardRecord({ id: "no-api", keyboard: { preview: "" } }),
          keyboardRecord({ id: "no-version", version: "" }),
        ]),
      );
      const apps = (await (await harness.store()).catalogue(false)).apps;
      assert.deepEqual(apps.find((app) => app.id === "keyboard-plain")?.keyboard, { api: 1, mode: "layout", layout: "layout.json", preview: "preview.png" });
      assert.equal(apps.find((app) => app.id === "no-api"), undefined, "a keyboard must say which contract it speaks");
      assert.equal(apps.find((app) => app.id === "no-version"), undefined, "a keyboard needs a version");
    });
    await withStore(async (harness) => {
      writeSystem(harness.system, keyboardRecord({ id: "keyboard-system", name: "System" }), "1.0.0", "system keyboard");
      writeSystem(harness.system, lockRecord({ id: "lock-system", name: "Lock" }), "1.0.0", "system lock");
      const store = await harness.store({ systemDir: harness.system, port: 4567 });
      assert.equal(store.appOrigin("keyboard-system"), "http://keyboard-system.apps.localhost:4567/");
      assert.deepEqual(store.keyboardLooks().map((app) => app.id), ["keyboard-system"]);
    });
  });

  it("reads a layout keyboard's file and its word lists from its bundle, and nothing for a frame keyboard", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, keyboardRecord({ id: "keyboard-abnt2" }), "1.0.0", "");
      writeFileSync(join(harness.system, "keyboard-abnt2", "1.0.0", "layout.json"), JSON.stringify({ name: "ABNT2", letters: ["qwertyuiop", "asdfghjklç", "zxcvbnm"], words: ["words.txt", "../escape.txt"] }));
      writeFileSync(join(harness.system, "keyboard-abnt2", "1.0.0", "words.txt"), "não\nvocê\n");
      writeSystem(harness.system, keyboardRecord({ id: "keyboard-frame", keyboard: { api: 1, mode: "frame" } }), "1.0.0", "frame");
      const store = await harness.store({ systemDir: harness.system, port: 4567 });
      const file = store.keyboardLayout("keyboard-abnt2");
      assert.deepEqual((file?.layout as { letters: string[] }).letters[1], "asdfghjklç");
      assert.deepEqual(file?.words, ["não\nvocê\n"], "a list outside the bundle is never read");
      assert.equal(store.keyboardLooks().find((app) => app.id === "keyboard-frame")?.keyboard?.mode, "frame");
      assert.equal(store.keyboardLayout("keyboard-frame"), null);
      assert.equal(store.keyboardLayout("missing"), null);
    });
  });
});

describe("store system Light apps", () => {
  const terminalRecord = (overrides: Record<string, unknown> = {}): Record<string, unknown> =>
    lightRecord({ id: "terminal", name: "Terminal", uses: ["terminal"], system: true, ...overrides });

  it("lists a system Light app once at open, with terminal granted and a tile", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, terminalRecord(), "1.0.0", "terminal");
      const store = await harness.store({ systemDir: harness.system, port: 4567 });
      const terminal = store.list().find((app) => app.id === "terminal");
      assert.equal(terminal?.kind, "light");
      assert.equal(terminal?.source, "shell");
      assert.equal(terminal?.system, true);
      assert.deepEqual(terminal?.granted, ["terminal"]);
      assert.equal(terminal?.start, true);
      assert.equal(store.appOrigin("terminal"), "http://terminal.apps.localhost:4567/");
    });
  });

  it("lists Camera and Gallery as system Light apps, granting every use they declare", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, lightRecord({ id: "camera", name: "Camera", uses: ["camera"], system: true }), "1.0.0", "camera");
      writeSystem(harness.system, lightRecord({ id: "gallery", name: "Gallery", uses: ["photos:read", "photos:write", "library:all"], system: true }), "1.0.0", "gallery");
      writeSystem(harness.system, lightRecord({ id: "files", name: "Files", uses: ["files:all"], system: true }), "1.0.0", "files");
      writeSystem(harness.system, lightRecord({ id: "music", name: "Music", uses: ["music:read", "media"], system: true }), "1.0.0", "music");
      const store = await harness.store({ systemDir: harness.system });
      const camera = store.list().find((app) => app.id === "camera");
      const gallery = store.list().find((app) => app.id === "gallery");
      const files = store.list().find((app) => app.id === "files");
      const music = store.list().find((app) => app.id === "music");
      assert.equal(camera?.kind, "light");
      assert.equal(gallery?.kind, "light");
      assert.equal(files?.kind, "light");
      assert.equal(music?.kind, "light");
      assert.deepEqual(camera?.granted, ["camera"]);
      assert.deepEqual(gallery?.granted, ["library:all", "photos:read", "photos:write"]);
      assert.deepEqual(files?.granted, ["files:all"]);
      assert.deepEqual(music?.granted, ["media", "music:read"]);
      assert.equal(camera?.start, true);
      assert.equal(gallery?.start, true);
      assert.equal(files?.start, true);
      assert.equal(music?.start, true);
    });
  });

  it("carries a saved photos system row into gallery and removes the old row", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, lightRecord({ id: "photos", name: "Photos", version: "1.3.14", uses: ["photos:read", "photos:write"], system: true }), "1.3.14", "photos");
      const first = await harness.store({ systemDir: harness.system, port: 4567 });
      const media = ["a".repeat(24), "b".repeat(24)];
      await first.updateInstalled("photos", { granted: ["photos:read", "photos:write"], refused: [], media, start: false, notifications: false });
      const old = first.list().find((app) => app.id === "photos");
      assert.ok(old !== undefined);
      assert.equal(old.start, false);
      rmSync(join(harness.system, "photos"), { recursive: true, force: true });
      writeSystem(harness.system, lightRecord({ id: "gallery", name: "Gallery", version: "1.4.0", uses: ["photos:read", "photos:write", "library:all"], system: true }), "1.4.0", "gallery");
      harness.clock.advance(5000);
      const second = await harness.store({ systemDir: harness.system, port: 4567 });
      const gallery = second.list().find((app) => app.id === "gallery");
      assert.equal(second.list().find((app) => app.id === "photos"), undefined, "the old row is gone");
      assert.equal(gallery?.name, "Gallery");
      assert.equal(gallery?.version, "1.4.0");
      assert.equal(gallery?.start, false, "the tile choice moves over");
      assert.equal(gallery?.notifications, false);
      assert.deepEqual(gallery?.media, media);
      assert.equal(gallery?.addedAt, old.addedAt);
      assert.deepEqual(gallery?.granted, ["library:all", "photos:read", "photos:write"]);

      const third = await harness.store({ systemDir: harness.system, port: 4567 });
      assert.deepEqual(third.list().find((app) => app.id === "gallery"), gallery, "opening again changes nothing");
      assert.equal(third.list().find((app) => app.id === "photos"), undefined);
    });
  });

  it("moves a saved photos row's choices onto an existing gallery row", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, lightRecord({ id: "photos", name: "Photos", version: "1.3.14", uses: ["photos:read", "photos:write"], system: true }), "1.3.14", "photos");
      writeSystem(harness.system, lightRecord({ id: "gallery", name: "Gallery", version: "1.4.0", uses: ["photos:read", "photos:write", "library:all"], system: true }), "1.4.0", "gallery");
      const first = await harness.store({ systemDir: harness.system, port: 4567 });
      const media = ["a".repeat(24)];
      await first.updateInstalled("photos", { granted: ["photos:read", "photos:write"], refused: [], media, start: false, notifications: false });
      const old = first.list().find((app) => app.id === "photos");
      assert.ok(old !== undefined);
      rmSync(join(harness.system, "photos"), { recursive: true, force: true });
      harness.clock.advance(5000);
      const second = await harness.store({ systemDir: harness.system, port: 4567 });
      assert.equal(second.list().find((app) => app.id === "photos"), undefined, "the old row is gone");
      const gallery = second.list().find((app) => app.id === "gallery");
      assert.equal(gallery?.name, "Gallery");
      assert.equal(gallery?.version, "1.4.0");
      assert.equal(gallery?.start, false, "the tile choice moves over");
      assert.equal(gallery?.notifications, false);
      assert.deepEqual(gallery?.media, media);
      assert.equal(gallery?.addedAt, old.addedAt);
      assert.deepEqual(gallery?.granted, ["library:all", "photos:read", "photos:write"]);
    });
  });

  it("leaves a non-system app called photos alone", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, lightRecord({ id: "gallery", name: "Gallery", uses: ["photos:read", "photos:write", "library:all"], system: true }), "1.4.0", "gallery");
      const first = await harness.store({ systemDir: harness.system, port: 4567 });
      await first.installApp(validApp({ id: "photos", name: "Photos", kind: "site", source: "catalogue" }), choiceOf({ start: false, notifications: false }));
      const media = ["c".repeat(24)];
      await first.updateInstalled("photos", { granted: [], refused: [], media, start: false, notifications: false });
      const old = first.list().find((app) => app.id === "photos");
      assert.ok(old !== undefined);
      harness.clock.advance(5000);
      const second = await harness.store({ systemDir: harness.system, port: 4567 });
      assert.deepEqual(second.list().find((app) => app.id === "photos"), old, "a catalogue app named photos keeps its choices");
      assert.equal(second.list().find((app) => app.id === "gallery")?.start, true);
    });
  });

  it("refuses to uninstall a system Light app", async () => {
    await withStore(async (harness) => {
      writeSystem(harness.system, terminalRecord(), "1.0.0", "terminal");
      const store = await harness.store({ systemDir: harness.system });
      await assert.rejects(store.uninstallApp("terminal"), /Terminal is part of the system/);
      assert.deepEqual(store.list().map((app) => app.id), ["terminal"]);
    });
  });

  it("refreshes a system Light app's version on open, grants all its uses, and keeps the person's tile and notifications", async () => {
    await withStore(async (harness) => {
      const uses = ["terminal", "notifications", "photos:read"];
      writeSystem(harness.system, terminalRecord({ uses }), "1.0.0", "old");
      const first = await harness.store({ systemDir: harness.system });
      await first.updateInstalled("terminal", { granted: uses, start: false, notifications: false });
      const before = first.list().find((app) => app.id === "terminal");
      assert.equal(before?.version, "1.0.0");
      assert.equal(before?.start, false);
      assert.equal(before?.notifications, false);

      writeSystem(harness.system, terminalRecord({ uses, version: "2.0.0" }), "2.0.0", "new");
      const second = await harness.store({ systemDir: harness.system });
      const after = second.list().find((app) => app.id === "terminal");
      assert.equal(after?.version, "2.0.0");
      assert.equal(after?.start, false);
      assert.equal(after?.notifications, false);
      assert.deepEqual(after?.granted, ["photos:read", "terminal"], "a system app gets every use it declares, but the notifications switch still decides notifications");
      assert.equal(after?.addedAt, before?.addedAt);
    });
  });
});

describe("store updateInstalled", () => {
  it("changes the grants, the refusals, the tile and the notifications, keeping addedAt", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      const first = await store.installApp(validApp({ id: "update", uses: ["notifications", "location", "camera", "microphone"] }), choiceOf());
      harness.clock.advance(10000);

      const answer = await store.updateInstalled(
        "update",
        choiceOf({ granted: ["location", "camera"], refused: ["camera", "microphone"], start: false, notifications: false }),
      );
      assert.equal(answer[0]?.addedAt, first[0]?.addedAt);
      assert.equal(answer[0]?.updatedAt, START + 10000);
      assert.deepEqual(answer[0]?.granted, ["location"]);
      assert.deepEqual(answer[0]?.refused, ["camera", "microphone"]);
      assert.equal(answer[0]?.start, false);
      assert.equal(answer[0]?.notifications, false);
      assert.deepEqual(await readInstalled(harness), answer);
      assert.equal(harness.emitted.length, 2);
    });
  });

  it("keeps the existing refusals when the choice leaves refused out", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await store.installApp(validApp({ id: "keep-refused" }), choiceOf({ granted: [], refused: ["location"] }));

      const answer = await store.updateInstalled("keep-refused", choiceOf({ granted: ["notifications"] }));
      assert.deepEqual(answer[0]?.refused, ["location"]);
      assert.deepEqual(answer[0]?.granted, ["notifications"]);
    });
  });

  it("changes nothing for an unknown id", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await store.installApp(validApp({ id: "keep" }), choiceOf());
      const before = store.list();
      const emittedBefore = harness.emitted.length;
      const answer = await store.updateInstalled("missing", choiceOf());
      assert.deepEqual(answer, before);
      assert.deepEqual(store.list(), before);
      assert.equal(harness.emitted.length, emittedBefore);
    });
  });
});

describe("store uninstallApp", () => {
  it("removes the app, saves, emits and clears its origin", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await store.installApp(validApp({ id: "gone", entry: "https://example.org/path" }), choiceOf());
      const answer = await store.uninstallApp("gone");

      assert.deepEqual(answer, []);
      assert.deepEqual(await readInstalled(harness), []);
      assert.equal(harness.emitted.length, 2);
      assert.deepEqual(harness.emitted[1], []);
      assert.deepEqual(harness.cleared, ["https://example.org"]);
    });
  });

  it("forgets what else belonged to the app, and does not throw when that fails", async () => {
    await withStore(async (harness) => {
      const forgotten: string[] = [];
      const store = await harness.store({
        onUninstall: async (id) => {
          forgotten.push(id);
        },
      });
      await store.installApp(validApp({ id: "gone" }), choiceOf());
      await store.uninstallApp("gone");
      assert.deepEqual(forgotten, ["gone"]);

      const failing = await harness.store({
        onUninstall: () => {
          throw new Error("the cleanup failed");
        },
      });
      await failing.installApp(validApp({ id: "again" }), choiceOf());
      await assert.doesNotReject(() => failing.uninstallApp("again"));
    });
  });

  it("removes the app's saved layout folder, and a missing one is fine", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "whatsapp" })]));
      const store = await harness.store();
      await store.catalogue(false);
      harness.bodies.set(BASE + "whatsapp/extension/adapter.css", "css");
      harness.bodies.set(BASE + "whatsapp/extension/adapter.js", "js");
      await store.installApp(
        validApp({
          id: "whatsapp",
          adapter: { css: "extension/adapter.css", js: "extension/adapter.js", runAt: "document-idle" },
        }),
        choiceOf(),
      );
      assert.ok(existsSync(join(harness.share, "apps", "whatsapp")));

      await store.uninstallApp("whatsapp");
      assert.equal(existsSync(join(harness.share, "apps", "whatsapp")), false);

      await assert.doesNotReject(() => store.uninstallApp("whatsapp"));
    });
  });

  it("does not clear anything for a light app, and removes its bundle folder", async () => {
    await withStore(async (harness) => {
      const hash = setBundle(harness, "light", "1.0.0", [{ path: "index.html", body: "hi" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ id: "light", name: "Light", filesHash: hash })]));
      const store = await harness.store();
      await store.catalogue(false);
      await store.installApp(lightRecord({ id: "light", name: "Light" }), choiceOf());
      assert.ok(existsSync(join(harness.share, "apps", "light")));

      const answer = await store.uninstallApp("light");
      assert.deepEqual(answer, []);
      assert.deepEqual(harness.cleared, []);
      assert.equal(existsSync(join(harness.share, "apps", "light")), false);
    });
  });

  it("clears the app's own partition after removing the record", async () => {
    await withStore(async (harness) => {
      const partitions: string[] = [];
      const store = await harness.store({
        clearPartition: async (partition, url) => {
          partitions.push(partition + " " + url);
        },
      });
      await store.installApp(validApp({ id: "gone", entry: "https://example.org/path" }), choiceOf());

      await store.uninstallApp("gone");
      assert.deepEqual(partitions, ["persist:app-gone https://example.org/"]);
    });
  });

  it("clears a light app's partition too", async () => {
    await withStore(async (harness) => {
      const hash = setBundle(harness, "light", "1.0.0", [{ path: "index.html", body: "hi" }]);
      harness.bodies.set(CATALOGUE_URL, catalogueBody([lightRecord({ id: "light", name: "Light", filesHash: hash })]));
      const partitions: string[] = [];
      const store = await harness.store({
        clearPartition: async (partition) => {
          partitions.push(partition);
        },
      });
      await store.catalogue(false);
      await store.installApp(lightRecord({ id: "light", name: "Light" }), choiceOf());

      await store.uninstallApp("light");
      assert.deepEqual(partitions, ["persist:app-light"]);
    });
  });

  it("does not throw when clearing the app's partition rejects", async () => {
    await withStore(async (harness) => {
      const store = await harness.store({
        clearPartition: async () => {
          throw new Error("the partition cleaner failed");
        },
      });
      await store.installApp(validApp({ id: "gone" }), choiceOf());

      await assert.doesNotReject(() => store.uninstallApp("gone"));
    });
  });
  it("does not throw when clearing the site data rejects", async () => {
    await withStore(async (harness) => {
      const store = await harness.store({
        clearSiteData: async (origin) => {
          harness.cleared.push(origin);
          throw new Error("the cleaner failed");
        },
      });
      await store.installApp(validApp({ id: "gone", entry: "https://example.org/path" }), choiceOf());

      let answer: Installed[] = [];
      await assert.doesNotReject(async () => {
        answer = await store.uninstallApp("gone");
      });
      await new Promise<void>((resolve) => setImmediate(resolve));
      assert.deepEqual(answer, []);
      assert.deepEqual(harness.cleared, ["https://example.org"]);
    });
  });

  it("changes nothing for an unknown id and does not clear anything", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await store.installApp(validApp({ id: "keep" }), choiceOf());
      const before = store.list();
      const emittedBefore = harness.emitted.length;
      const answer = await store.uninstallApp("missing");
      assert.deepEqual(answer, before);
      assert.deepEqual(store.list(), before);
      assert.equal(harness.emitted.length, emittedBefore);
      assert.deepEqual(harness.cleared, []);
    });
  });
});

describe("store inspectSite", () => {
  it("rejects a non-HTTPS address", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();
      await assert.rejects(store.inspectSite("http://example.org/"), /HTTPS/);
      await assert.rejects(store.inspectSite("not a url"), /HTTPS/);
      assert.deepEqual(harness.calls, [], "it does not fetch a non-HTTPS site");
    });
  });

  it("answers a pwa when it reads a manifest, with its name, icon and colour", async () => {
    await withStore(async (harness) => {
      const page = "https://example.org/page";
      harness.bodies.set(
        page,
        '<html><head><link rel="manifest" href="/m.json"><title>Page title</title></head></html>',
      );
      harness.bodies.set(
        "https://example.org/m.json",
        JSON.stringify({
          name: "Manifest Name",
          theme_color: "#abc",
          icons: [
            { src: "/i-512.png", sizes: "512x512" },
            { src: "/i-192.png", sizes: "192x192" },
            { src: "/i-96.png", sizes: "96x96" },
          ],
        }),
      );
      const store = await harness.store();
      const answer = await store.inspectSite(page);

      assert.deepEqual(answer, {
        id: "example-org",
        kind: "pwa",
        name: "Manifest Name",
        description: "",
        icon: { name: "", url: "https://example.org/i-192.png", file: "", text: "", ink: false },
        color: "#aabbcc",
        categories: [],
        layouts: ["phone", "desktop"],
        entry: page,
        window: null,
        adapter: null,
        uses: [],
        version: "",
        filesHash: "",
        lock: null,
        home: null,
        source: "site",
        tested: [],
      });
      assert.deepEqual(harness.calls, [page, "https://example.org/m.json"]);
    });
  });

  it("answers a site when the page has no manifest", async () => {
    await withStore(async (harness) => {
      const page = "https://example.org/page";
      harness.bodies.set(page, '<link rel="icon" href="/favicon.png"><title>A site</title>');
      const answer = await (await harness.store()).inspectSite(page);
      assert.equal(answer.kind, "site");
      assert.equal(answer.icon.url, "https://example.org/favicon.png");
      assert.equal(answer.name, "A site");
    });
  });

  it("resolves a relative manifest icon against the manifest's own URL", async () => {
    await withStore(async (harness) => {
      const page = "https://example.org/page";
      harness.bodies.set(page, '<link rel="manifest" href="sub/m.json">');
      harness.bodies.set(
        "https://example.org/sub/m.json",
        JSON.stringify({
          name: "Sub",
          icons: [
            { src: "icons/192.png", sizes: "192x192" },
            { src: "icons/512.png", sizes: "512x512" },
          ],
        }),
      );
      const answer = await (await harness.store()).inspectSite(page);
      assert.equal(answer.icon.url, "https://example.org/sub/icons/192.png");
    });
  });

  it("normalises an eight-digit manifest colour", async () => {
    await withStore(async (harness) => {
      const page = "https://example.org/page";
      harness.bodies.set(page, '<link rel="manifest" href="/m.json">');
      harness.bodies.set(
        "https://example.org/m.json",
        JSON.stringify({ name: "Eight", theme_color: "#11223380", icons: [] }),
      );
      const answer = await (await harness.store()).inspectSite(page);
      assert.equal(answer.color, "#112233");
    });
  });

  it("falls back to apple-touch-icon, then rel=icon, then the title, then the host", async () => {
    await withStore(async (harness) => {
      const store = await harness.store();

      harness.bodies.set(
        "https://example.org/a",
        '<link rel="apple-touch-icon" href="/apple.png"><link rel="icon" href="/favicon.png"><title>Title A</title>',
      );
      const apple = await store.inspectSite("https://example.org/a");
      assert.equal(apple.icon.url, "https://example.org/apple.png");
      assert.equal(apple.name, "Title A");

      harness.bodies.set(
        "https://example.org/b",
        '<link rel="icon" href="/favicon.png"><title>Title B</title>',
      );
      const favicon = await store.inspectSite("https://example.org/b");
      assert.equal(favicon.icon.url, "https://example.org/favicon.png");

      harness.bodies.set("https://example.org/c", "<title>Tom &amp; Jerry &#65;</title>");
      const titled = await store.inspectSite("https://example.org/c");
      assert.equal(titled.name, "Tom & Jerry A");
      assert.equal(titled.icon.url, "");

      harness.bodies.set("https://example.org/d", "<html><body>no title here</body></html>");
      const untitled = await store.inspectSite("https://example.org/d");
      assert.equal(untitled.name, "example.org");
      assert.equal(untitled.icon.url, "");
    });
  });

  it("ignores an icon that resolves to plain HTTP", async () => {
    await withStore(async (harness) => {
      const page = "https://example.org/page";
      harness.bodies.set(
        page,
        '<link rel="apple-touch-icon" href="http://example.org/apple.png"><link rel="icon" href="http://example.org/favicon.png"><title>Still Named</title>',
      );
      const answer = await (await harness.store()).inspectSite(page);
      assert.equal(answer.icon.url, "");
      assert.equal(answer.name, "Still Named");
    });
  });

  it("uses the page's meta theme-color when the manifest has none", async () => {
    await withStore(async (harness) => {
      const page = "https://example.org/page";
      harness.bodies.set(
        page,
        '<meta name="theme-color" content="#ABCDEF"><title>Meta</title>',
      );
      const meta = await (await harness.store()).inspectSite(page);
      assert.equal(meta.color, "#abcdef");

      harness.bodies.set(
        "https://example.org/three",
        '<meta name="theme-color" content="#0f0"><title>Meta three</title>',
      );
      const three = await (await harness.store()).inspectSite("https://example.org/three");
      assert.equal(three.color, "#00ff00");

      harness.bodies.set(
        "https://example.org/manifest-meta",
        '<link rel="manifest" href="/m.json"><meta name="theme-color" content="#123456">',
      );
      harness.bodies.set(
        "https://example.org/m.json",
        JSON.stringify({ name: "M", icons: [] }),
      );
      const fromMeta = await (await harness.store()).inspectSite("https://example.org/manifest-meta");
      assert.equal(fromMeta.color, "#123456");
    });
  });
});

describe("store service", () => {
  it("names its methods in order and answers through invoke", async () => {
    await withStore(async (harness) => {
      harness.bodies.set(CATALOGUE_URL, catalogueBody([validApp({ id: "one", name: "One" })]));
      const store = await harness.store();
      const service = storeService(store);

      assert.equal(service.name, "store");
      assert.deepEqual(
        service.methods.map((entry) => entry.name),
        ["storeCatalogue", "appAdapter", "appOrigin", "lockLooks", "homeLooks", "keyboardLooks", "keyboardLayout", "inspectSite", "installDeveloper"],
      );
      assert.deepEqual(service.events, ["installed"]);

      const catalogue = (await service.methods[0]!.invoke(new Args([false]))) as Catalogue;
      assert.equal(catalogue.apps[0]?.id, "one");

      const adapter = (await service.methods[1]!.invoke(new Args(["via"]))) as { css: string; js: string; runAt: string };
      assert.deepEqual(adapter, { css: "", js: "", runAt: "document-idle" });

      const origin = (await service.methods[2]!.invoke(new Args(["via"]))) as string;
      assert.equal(origin, "");
    });
  });
});
