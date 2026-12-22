/**
 * @file End to end: a Light app's companion page in a real Chromium. A local HTTPS site is served
 * with a self-signed certificate (Chromium is only launched with a test flag to accept it; the
 * record's entry stays https), the bundle's page script is installed while the frame is on
 * about:blank, and it exchanges JSON messages with the backend. Messages from another origin are
 * dropped.
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer as createHttpsServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp, FRAME_READY } from "../src/app.ts";
import { setLightApps } from "../src/loopback.ts";
import { CATALOGUE_URL, Store, storeService } from "../src/store.ts";
import type { FetchBytes, FetchText } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";
import { filesJsonOf, recordWithFilesHash, signedCatalogue } from "./signed-catalogue.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const launcher = "/tmp/chromium-launch-app-page";
const chromium = "/usr/bin/chromium";
const BASE = "https://fixture.test/";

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

const serveHttps = (
  cert: Buffer,
  key: Buffer,
  body: (url: string) => string,
): Promise<{ origin: string; close: () => Promise<void> }> =>
  new Promise((resolve, reject) => {
    const server = createHttpsServer({ cert, key }, (request, response) => {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(body(request.url ?? "/"));
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({
        origin: "https://127.0.0.1:" + String(port),
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });

describe("a companion page end to end", () => {
  before(() => {
    if (!existsSync(chromium)) return;
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("installs the bundle's script, exchanges JSON, and drops another origin", { timeout: 180000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-app-page-"));
    const keyPath = join(root, "key.pem");
    const certPath = join(root, "cert.pem");
    const made = spawnSync(
      "openssl",
      ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath, "-out", certPath, "-days", "1", "-subj", "/CN=127.0.0.1"],
      { encoding: "utf8" },
    );
    assert.equal(made.status, 0, made.stderr);
    const cert = readFileSync(certPath);
    const key = readFileSync(keyPath);
    const site = await serveHttps(cert, key, () => "<!doctype html><title>companion site</title><p>site</p>");
    const other = await serveHttps(cert, key, () => "<!doctype html><title>other site</title><p>other</p>");
    const pageScript = [
      'page.send({ type: "ready" });',
      "let heard = 0;",
      'for (const name of ["visibilitychange", "focus", "blur"]) { window.addEventListener(name, () => { heard += 1; }); document.addEventListener(name, () => { heard += 1; }); }',
      "const rest = async function () {",
      "  const start = performance.now();",
      "  for (let i = 0; i < 8; i += 1) await new Promise((next) => setTimeout(next, 50));",
      "  const timers = Math.round(performance.now() - start);",
      "  await new Promise((next) => requestAnimationFrame(next));",
      "  await new Promise((next) => requestIdleCallback(next));",
      '  page.send({ type: "rested", timers, hidden: document.hidden, state: document.visibilityState, focus: document.hasFocus(), heard });',
      "};",
      "page.onMessage(function (value) {",
      '  if (value.type === "rest") { void rest(); return; }',
      '  page.send({ type: "echo", value: value });',
      "});",
    ].join("\n");
    const record: Record<string, unknown> = {
      id: "companion",
      kind: "light",
      name: "Companion",
      description: "The companion page fixture",
      icon: { name: "", url: "", file: "", text: "C", ink: false },
      color: "#112233",
      categories: [],
      layouts: ["phone", "desktop"],
      entry: "bundle/",
      window: null,
      adapter: null,
      uses: [],
      version: "1.0.0",
      source: "catalogue",
      page: { entry: site.origin + "/", script: "page.js", hosts: ["127.0.0.1"] },
      tested: [],
    };
    const html = readFileSync(join(here, "fixtures", "hello-light", "bundle", "index.html"), "utf8");
    const filesJson = filesJsonOf("1.0.0", [
      { path: "index.html", body: html },
      { path: "page.js", body: pageScript },
    ]);
    const withHash = recordWithFilesHash(record, filesJson);
    const catalogue = signedCatalogue({ base: BASE, apps: [withHash], defaults: [] });
    const texts = new Map<string, string>();
    const blobs = new Map<string, Buffer>();
    texts.set(CATALOGUE_URL, catalogue.text);
    texts.set(CATALOGUE_URL + ".sig", catalogue.signature);
    texts.set(BASE + "companion/bundle/files.json", filesJson);
    texts.set(BASE + "companion/bundle/index.html", html);
    texts.set(BASE + "companion/bundle/page.js", pageScript);
    blobs.set(BASE + "companion/bundle/files.json", Buffer.from(filesJson));
    blobs.set(BASE + "companion/bundle/index.html", Buffer.from(html));
    blobs.set(BASE + "companion/bundle/page.js", Buffer.from(pageScript));
    const fetchText: FetchText = async (url) => {
      const body = texts.get(url);
      if (body === undefined) throw new Error("no fake text for " + url);
      return body;
    };
    const fetchBytes: FetchBytes = async (url) => {
      const body = blobs.get(url);
      if (body === undefined) throw new Error("no fake bytes for " + url);
      return Buffer.from(body);
    };
    const state = join(root, "state");
    const app = new ChromiumApp({
      web: pageDir(),
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium,
      userDataDir: join(root, "profile"),
      flags: ["--headless=new", "--no-proxy-server", "--ignore-certificate-errors"],
      iwa: true,
    });
    app.handle("systemInfo", () => Promise.resolve({ hostname: "app-page", uptime: 0, kernel: "test" }));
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
    app.pageOf = (id) => store.appPage(id);
    try {
      await served.store.add("setting", { id: "device", onboarded: true, booted: true });
      await store.open();
      setLightApps({ dir: state, installed: (id) => store.isLightApp(id) });
      const ready = readyPromise(app);
      app.start();
      await withTimeout(ready, 90000, "IWA page ready");
      const port = await serverPort(app);
      store.port = port;
      assert.equal(await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000), true, "the page is up");

      await store.installApp(record, { granted: [], start: false, notifications: false });
      assert.deepEqual(store.appPage("companion"), record.page);

      const cdp = app.cdp;
      assert.ok(cdp !== null);
      let configured = 0;
      cdp.on("Runtime.consoleAPICalled", (params) => {
        const args = params["args"];
        if (!Array.isArray(args) || args.length === 0) return;
        const first = args[0];
        if (typeof first !== "object" || first === null) return;
        if (params["type"] === "debug" && (first as Record<string, unknown>)["value"] === FRAME_READY) configured += 1;
      });

      await app.evaluate(`(() => {
        const frame = document.createElement("controlledframe");
        frame.setAttribute("partition", "persist:app-companion");
        frame.style.position = "fixed";
        frame.style.left = "-2000px";
        frame.style.width = "320px";
        frame.style.height = "200px";
        frame.setAttribute("src", "about:blank");
        window.__pageFrame = frame;
        window.__pageEvents = [];
        document.body.appendChild(frame);
        return true;
      })()`);
      assert.equal(await waitFor(async () => configured >= 1, 40000), true, "the frame was configured");

      const tag = "companionpage1";
      await app.evaluate(`(() => {
        const frame = window.__pageFrame;
        return Promise.resolve(frame.executeScript({ code: ${JSON.stringify("document.documentElement.dataset.carlosFrame = " + JSON.stringify(tag) + ";")} }));
      })()`);

      await app.evaluate(`(() => {
        window.__appPageEvents = [];
        window.__desktopPortListen((frame) => {
          if (frame && frame.kind === "event" && frame.event === "appPage") window.__appPageEvents.push(frame.value);
        });
        return true;
      })()`);
      const events = async (): Promise<Array<{ app: string; text: string }>> => {
        const raw = await app.evaluate("window.__appPageEvents");
        if (!Array.isArray(raw)) return [];
        const list: Array<{ app: string; text: string }> = [];
        for (const entry of raw) {
          if (typeof entry !== "object" || entry === null) continue;
          const record = entry as Record<string, unknown>;
          if (typeof record["app"] === "string" && typeof record["text"] === "string") {
            list.push({ app: record["app"], text: record["text"] });
          }
        }
        return list;
      };
      assert.equal(await app.openAppPage("missing-tag", "companion"), false, "a missing tag answers false");
      assert.equal(await app.sendAppPage("companion", "{}"), false, "no page frame yet answers false");
      assert.equal(await app.openAppPage(tag, "companion"), true, "the script is installed into the tagged frame");
      assert.equal(await app.sendAppPage("companion", "a".repeat(1024 * 1024 + 1)), false, "a message over 1 MiB answers false");

      await app.evaluate(`(() => {
        const frame = window.__pageFrame;
        frame.setAttribute("src", ${JSON.stringify(site.origin + "/")});
        return true;
      })()`);
      const gotReady = await waitFor(async () => (await events()).some((event) => event.text === '{"type":"ready"}'), 30000);
      assert.equal(gotReady, true, "the page script sent its ready message");
      assert.equal((await events()).find((event) => event.text === '{"type":"ready"}')?.app, "companion");

      assert.equal(await app.sendAppPage("companion", '{"type":"rest"}'), true);
      const restedOf = async (): Promise<Record<string, unknown> | null> => {
        const found = (await events()).find((event) => event.text.includes('"rested"'));
        return found === undefined ? null : JSON.parse(found.text) as Record<string, unknown>;
      };
      assert.equal(await waitFor(async () => (await restedOf()) !== null, 12000), true, "timers, a frame and idle work run in the hidden page");
      const rested = await restedOf();
      assert.equal(Number(rested?.["timers"]) < 2000, true, "eight timers of 50 ms took " + String(rested?.["timers"]) + " ms");
      assert.deepEqual([rested?.["hidden"], rested?.["state"], rested?.["focus"], rested?.["heard"]], [true, "hidden", false, 0], "the page still sees itself hidden");

      assert.equal(await app.sendAppPage("companion", JSON.stringify({ type: "ping", n: 7 })), true);
      const gotEcho = await waitFor(
        async () =>
          (await events()).some((event) => {
            if (event.app !== "companion") return false;
            try {
              const parsed = JSON.parse(event.text) as Record<string, unknown>;
              return parsed["type"] === "echo" && typeof parsed["value"] === "object" && parsed["value"] !== null && (parsed["value"] as Record<string, unknown>)["n"] === 7;
            } catch {
              return false;
            }
          }),
        20000,
      );
      assert.equal(gotEcho, true, "the page answered the message sent into it");

      await app.evaluate(`(() => {
        const frame = window.__pageFrame;
        frame.setAttribute("src", ${JSON.stringify(other.origin + "/")});
        return true;
      })()`);
      await waitFor(async () => {
        const url = await app.evaluate("window.__pageFrame.getAttribute('src')");
        return typeof url === "string" && url === other.origin + "/";
      }, 10000);
      await delay(1000);
      const sent = await app.evaluate(`(() => {
        const frame = window.__pageFrame;
        return Promise.resolve(frame.executeScript({ code: ${JSON.stringify('(() => { if (typeof window.__carlosPage === "function") { window.__carlosPage(JSON.stringify({ type: "bad" })); return "called"; } return "no-binding"; })()')} }));
      })()`);
      t.diagnostic("origin guard probe: " + JSON.stringify(sent));
      await delay(1000);
      assert.equal((await events()).some((event) => event.text.includes('"bad"')), false, "a message from another origin is dropped");
    } finally {
      setLightApps(null);
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      await served.dispose();
      catalogue.dispose();
      await site.close();
      await other.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
