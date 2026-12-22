/**
 * @file End to end: install a Light bundle through the Store, open it from the shell page, and
 * read what the app asked carlos for from its controlled frame's title over CDP (never by
 * evaluating code inside the frame). The battery is granted, the network is not.
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp } from "../src/app.ts";
import { setLightApps } from "../src/loopback.ts";
import { CATALOGUE_URL, Store, storeService } from "../src/store.ts";
import type { FetchBytes, FetchText } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";
import { filesJsonOf, recordWithFilesHash, signedCatalogue } from "./signed-catalogue.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const web = pageDir();
const launcher = "/tmp/chromium-launch-light-app";
const fixture = join(here, "fixtures", "hello-light");
const BASE = "https://fixture.test/";

const RECORD: Record<string, unknown> = {
  id: "hello",
  kind: "light",
  name: "Hello",
  description: "The end-to-end fixture",
  icon: { name: "", url: "", file: "", text: "H", ink: false },
  color: "#112233",
  categories: [],
  layouts: ["phone", "desktop"],
  entry: "bundle/",
  window: null,
  adapter: null,
  uses: ["system:battery", "system:network"],
  version: "1.0.0",
  source: "catalogue",
  tested: [],
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label + " timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(50);
  }
  return false;
};

/** The path inside the fixture folder a catalogue URL names; refuses anything outside it. */
const relativeOf = (url: string): string => {
  if (!url.startsWith(BASE)) throw new Error("outside the fixture: " + url);
  const rest = url.slice(BASE.length);
  if (!rest.startsWith("hello/")) throw new Error("outside the fixture: " + url);
  const path = rest.slice("hello/".length);
  if (path.includes("..") || path.startsWith("/") || path.length === 0) {
    throw new Error("outside the fixture: " + url);
  }
  return path;
};

interface TargetRecord {
  url: string;
  title: string;
}

/** The controlled frame's target on the app's origin, from Target.getTargets (never its code). */
const appTarget = async (app: ChromiumApp, origin: string): Promise<TargetRecord | null> => {
  const cdp = app.cdp;
  if (cdp === null) return null;
  const listed = await cdp.send("Target.getTargets");
  const infos = Array.isArray(listed["targetInfos"]) ? (listed["targetInfos"] as unknown[]) : [];
  for (const entry of infos) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const record = entry as Record<string, unknown>;
    const url = record["url"];
    const title = record["title"];
    if (typeof url === "string" && url.startsWith(origin) && typeof title === "string") return { url, title };
  }
  return null;
};

interface Answer {
  status: number;
  body: Buffer;
}

const get = (port: number, host: string, path: string): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const req = httpRequest({ host: "127.0.0.1", port, path, headers: { host } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

const serverPort = (app: ChromiumApp): Promise<number> =>
  withTimeout(
    new Promise<number>((resolve) => {
      const timer = setInterval(() => {
        const server = app.iwaServer;
        if (server !== null && server.port > 0) {
          clearInterval(timer);
          resolve(server.port);
        }
      }, 50);
    }),
    15000,
    "the loopback server",
  );

const readyPromise = (app: ChromiumApp): Promise<void> => {
  let resolveReady: (() => void) | null = null;
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });
  app.onConnect = () => {
    if (resolveReady !== null) resolveReady();
  };
  return ready;
};

describe("a Light app end to end", () => {
  before(() => {
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("installs, opens, answers the granted battery and refuses the network", { timeout: 180000 }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-light-app-"));
    const state = join(root, "state");
    const userDataDir = join(root, "profile");
    const fixtureHtml = readFileSync(join(fixture, "bundle", "index.html"), "utf8");
    const filesJson = filesJsonOf("1.0.0", [{ path: "index.html", body: fixtureHtml }]);
    const record = recordWithFilesHash(RECORD, filesJson);
    const catalogue = signedCatalogue({ base: BASE, apps: [record], defaults: [] });
    const fetchText: FetchText = async (url, _limit) => {
      if (url === CATALOGUE_URL) return catalogue.text;
      if (url === CATALOGUE_URL + ".sig") return catalogue.signature;
      if (url === BASE + "hello/bundle/files.json") return filesJson;
      return readFileSync(join(fixture, relativeOf(url)), "utf8");
    };
    const fetchBytes: FetchBytes = async (url, _limit) => {
      if (url === BASE + "hello/bundle/files.json") return Buffer.from(filesJson);
      return readFileSync(join(fixture, relativeOf(url)));
    };
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    const logs: string[] = [];
    app.onLog = (level, text) => {
      logs.push(level + " " + text);
    };
    app.handle("systemInfo", () => Promise.resolve({ hostname: "hello-light", uptime: 0, kernel: "test" }));
    // The same wiring backend.ts gives: the Store in the state folder, its lookup to the loopback
    // server, and its changes pushed to the page as `installed`.
    const store = new Store({
      dir: state,
      cache: join(root, "catalogue.json"),
      fetchText,
      fetchBytes,
      publicKey: catalogue.publicKey,
      emitInstalled: (apps) => app.emit("installed", apps),
    });
    new ServiceHost([storeService(store)]).register(app);
    const served = await serveModelsOn(app);
    await store.open();
    setLightApps({ dir: state, installed: (id) => store.isLightApp(id) });
    const ready = readyPromise(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const port = await serverPort(app);
      store.port = port;
      const origin = "http://hello.apps.localhost:" + String(port) + "/";
      assert.equal(store.appOrigin("hello"), "", "nothing is installed yet");

      const installed = await store.installApp(record, { granted: ["system:battery"] });
      assert.equal(installed.length, 1);
      assert.equal(installed[0]?.id, "hello");
      assert.deepEqual(installed[0]?.granted, ["system:battery"], "only the battery was granted");
      assert.equal(store.appOrigin("hello"), origin);

      // Drive the page as a person does: open Start and click the app's row in All apps. The
      // automation hook's open only launches the shell's own apps, not installed ones.
      const hooks = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 20000);
      assert.equal(hooks, true, "the automation hooks are up");
      await app.evaluate("window.__shell.toggleStart()");
      const opened = await waitFor(async () => {
        try {
          return (await app.evaluate(`(() => {
            const button = [...document.querySelectorAll('.list .app [part~=lc-list-row-row]')].find((element) => [...element.querySelectorAll('span')].some((span) => (span.textContent || '').trim() === 'Hello'));
            if (!button) return false;
            button.click();
            return true;
          })()`)) === true;
        } catch {
          return false;
        }
      }, 20000);
      assert.equal(opened, true, "the page opened the installed app's window from All apps");

      let target: TargetRecord | null = null;
      const settled = await waitFor(async () => {
        target = await appTarget(app, origin);
        if (target === null) return false;
        return /(ready-error:|battery-error:|network:)/.test(target.title) && /\bbattery:/.test(target.title);
      }, 30000);
      assert.ok(target !== null, "the controlled frame's target is on " + origin);
      const found = target as TargetRecord | null;
      assert.ok(found !== null);
      const title = found.title;
      t.diagnostic("frame target url: " + found.url);
      t.diagnostic("frame target title: " + title);
      t.diagnostic("page logs: " + (logs.length > 0 ? logs.join("; ") : "none"));
      assert.equal(settled, true, "the fixture wrote its result into document.title within 30 s: " + title);
      assert.ok(found.url.startsWith(origin), "the frame loaded the app's loopback origin");

      const readyMatch = /ready:([^ ]+) caps:([^ ]+)/.exec(title);
      assert.ok(readyMatch !== null, "the title reports carlos.ready: " + title);
      assert.equal(readyMatch[1], "Hello", "ready answered with the app's name");
      assert.equal(readyMatch[2], "system:battery", "ready answered with the app's one granted capability");

      const battery = /battery:(\{[^}]*\})/.exec(title);
      assert.ok(battery !== null, "the title reports the battery as the backend shapes it ({ present, level, charging }): " + title);
      const parsed = JSON.parse(battery[1] ?? "{}") as Record<string, unknown>;
      assert.equal(typeof parsed["present"], "boolean", "the battery answer says whether there is one");
      if (parsed["present"] === true) {
        assert.equal(typeof parsed["level"], "number", "a battery's answer carries its level");
        assert.ok(["yes", "no", "unknown"].includes(String(parsed["charging"])), "charging is yes, no or unknown");
      }

      assert.ok(
        title.includes("network:Hello may not use system:network"),
        "the network request was refused with the page's refusal text: " + title,
      );

      const served = await get(port, "hello.apps.localhost:" + String(port), "/");
      assert.equal(served.status, 200, "the server answered GET / on the app's Host");
      assert.equal(served.body.toString("utf8"), fixtureHtml, "the server served the installed fixture");

      const listed = await app.evaluate("window.__shell.windows().some((win) => win.id === 'app:hello')");
      assert.equal(listed, true, "the app's window is open before uninstalling");

      let threw = false;
      try {
        await store.uninstallApp("hello");
      } catch (error) {
        threw = true;
        t.diagnostic("uninstall threw: " + String(error));
      }
      assert.equal(threw, false, "uninstalling does not throw");
      assert.equal(store.appOrigin("hello"), "", "appOrigin answers \"\" once uninstalled");
      const closed = await waitFor(
        async () => (await app.evaluate("window.__shell.windows().some((win) => win.id === 'app:hello')")) === false,
        10000,
      );
      assert.equal(closed, true, "the app's window closed without an error");
    } finally {
      setLightApps(null);
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      await served.dispose();
      catalogue.dispose();
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses a catalogue with a wrong signature and a file that is not its sha256", { timeout: 30000 }, async () => {
    const root = mkdtempSync(join(tmpdir(), "carlos-light-refusals-"));
    const fixtureHtml = readFileSync(join(fixture, "bundle", "index.html"));
    const filesJson = filesJsonOf("1.0.0", [{ path: "index.html", body: fixtureHtml }]);
    const record = recordWithFilesHash(RECORD, filesJson);
    const good = signedCatalogue({ base: BASE, apps: [record], defaults: [] });
    const wrong = signedCatalogue({ base: BASE, apps: [record], defaults: [] });
    const bundleUrl = BASE + "hello/bundle/files.json";
    const fetchTextFor = (catalogue: { text: string; signature: string }): FetchText => async (url) => {
      if (url === CATALOGUE_URL) return catalogue.text;
      if (url === CATALOGUE_URL + ".sig") return catalogue.signature;
      throw new Error("unexpected text fetch: " + url);
    };
    try {
      const wrongStore = new Store({
        dir: join(root, "wrong-state"),
        cache: join(root, "wrong-catalogue.json"),
        publicKey: good.publicKey,
        fetchText: fetchTextFor({ text: good.text, signature: wrong.signature }),
        fetchBytes: async () => Buffer.from(filesJson),
      });
      const refused = await wrongStore.catalogue(true);
      assert.equal(refused.offline, true, "a wrongly signed catalogue is not accepted");
      assert.deepEqual(refused.apps, [], "a wrongly signed catalogue offers no apps");

      const tampered = Buffer.from(fixtureHtml);
      tampered[0] = tampered[0]! ^ 0xff;
      const tamperedStore = new Store({
        dir: join(root, "tampered-state"),
        cache: join(root, "tampered-catalogue.json"),
        publicKey: good.publicKey,
        fetchText: fetchTextFor(good),
        fetchBytes: async (url) => (url === bundleUrl ? Buffer.from(filesJson) : tampered),
      });
      await assert.rejects(
        tamperedStore.installApp(record, { granted: [] }),
        /does not match its sha256/,
        "a file whose bytes do not match its sha256 is refused",
      );
      assert.equal(existsSync(join(root, "tampered-state", "apps", "hello")), false, "nothing of the refused bundle is kept");
      assert.deepEqual(tamperedStore.list(), [], "the refused app is not installed");
    } finally {
      good.dispose();
      wrong.dispose();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
