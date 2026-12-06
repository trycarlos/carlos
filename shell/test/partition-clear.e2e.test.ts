/**
 * @file End to end: uninstalling an app clears the controlled frame's own partition. A frame in
 * `persist:app-<id>` stores a value and a cookie, the app is uninstalled through the Store, and a
 * new frame in the same partition finds neither. The partition is cleared by the page's
 * `<controlledframe>.clearData()`, which the backend asks for after removing the record.
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp } from "../src/app.ts";
import { Store, storeService } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const launcher = "/tmp/chromium-launch-partition-clear";
const chromium = "/usr/bin/chromium";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(100);
  }
  return false;
};

const serveProbe = (): Promise<{ port: number; close: () => Promise<void> }> =>
  new Promise((resolve, reject) => {
    const server = createServer((_request, response) => {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end("<!doctype html><title>partition-clear</title><p>probe</p>");
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({ port, close: () => new Promise<void>((done) => server.close(() => done())) });
    });
  });

const RECORD = (id: string, entry: string): Record<string, unknown> => ({
  id,
  kind: "site",
  name: "Probe",
  description: "The partition-clear fixture",
  icon: { name: "", url: "", file: "", text: "P", ink: false },
  color: "#112233",
  categories: [],
  layouts: ["phone", "desktop"],
  entry,
  window: null,
  adapter: null,
  uses: [],
  version: "1.0",
  source: "catalogue",
  tested: [],
});

const CHOICE = { granted: [], refused: [], start: false, notifications: false };

describe("uninstalling clears the app's partition", () => {
  before(() => {
    if (!existsSync(chromium)) return;
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../pkgs/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("a new frame in the same partition sees no cookie and no storage", { timeout: 120000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-partition-clear-"));
    const probe = await serveProbe();
    const origin = "http://127.0.0.1:" + String(probe.port);
    const app = new ChromiumApp({ web: pageDir(), light: join(here, "..", "light", "packages", "light"), launcher, chromium, userDataDir: join(root, "profile"), flags: ["--headless=new", "--no-proxy-server"], iwa: true });
    app.handle("systemInfo", () => Promise.resolve({ hostname: "partition-clear", uptime: 0, kernel: "test" }));
    const store = new Store({
      dir: join(root, "state"),
      cache: join(root, "catalogue.json"),
      clearPartition: (partition, url) => app.clearPartition(partition, url),
    });
    new ServiceHost([storeService(store)]).register(app);
    const served = await serveModelsOn(app);
    await served.store.add("setting", { id: "device", onboarded: true, booted: true });
    await store.open();
    let ready: () => void = () => undefined;
    const connected = new Promise<void>((resolve) => { ready = resolve; });
    app.onConnect = () => ready();
    app.start();
    await connected;
    try {
      assert.equal(await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000), true, "the page is up");
      await store.installApp(RECORD("probe", "https://127.0.0.1:" + String(probe.port) + "/"), CHOICE);

      const make = (partition: string) => `(() => {
        const frame = document.createElement("controlledframe");
        frame.setAttribute("partition", ${JSON.stringify(partition)});
        frame.style.width = "200px";
        frame.style.height = "150px";
        window.__partitionFrame = frame;
        window.__partitionLoaded = false;
        frame.addEventListener("loadstop", () => { window.__partitionLoaded = true; });
        frame.setAttribute("src", ${JSON.stringify(origin + "/")});
        document.body.appendChild(frame);
        return true;
      })()`;

      await app.evaluate(make("persist:app-probe"));
      assert.equal(await waitFor(async () => (await app.evaluate("window.__partitionLoaded === true")) === true, 15000), true, "the first frame loaded");
      await app.evaluate(`window.__partitionFrame.executeScript({ code: "localStorage.setItem('kept','yes'); document.cookie='kept=yes; path=/';" })`);
      const before = await app.evaluate(`window.__partitionFrame.executeScript({ code: "JSON.stringify({ storage: localStorage.getItem('kept'), cookie: document.cookie })" })`);
      assert.ok(JSON.stringify(before).includes('kept'), "the partition holds a value and a cookie before uninstall");
      await app.evaluate("window.__partitionFrame.remove()");

      const left = await store.uninstallApp("probe");
      assert.deepEqual(left, [], "the record is gone before the partition is cleared");

      await app.evaluate(make("persist:app-probe"));
      assert.equal(await waitFor(async () => (await app.evaluate("window.__partitionLoaded === true")) === true, 15000), true, "the second frame loaded");
      const raw = await app.evaluate(`window.__partitionFrame.executeScript({ code: "JSON.stringify({ storage: localStorage.getItem('kept'), cookie: document.cookie })" })`);
      const text = Array.isArray(raw) && typeof raw[0] === "string" ? raw[0] : String(raw);
      t.diagnostic("after uninstall: " + text);
      const after = JSON.parse(text) as { storage: string | null; cookie: string };
      assert.equal(after.storage, null, "localStorage is gone");
      assert.equal(after.cookie, "", "the cookie is gone");
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      await served.dispose();
      await probe.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
