/**
 * @file End to end: a page read with the keyboard out of the way, with real Chromium and a phone's
 * width. Hiding the keyboard lets go of the page's field, so a swipe or a tap on the text does not
 * raise it; a tap in the field does.
 *
 * Run: cd system/backend && node --test test/keyboard-read.e2e.test.ts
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
import { describe, it } from "node:test";
import { ChromiumApp } from "../src/app.ts";
import { Store, storeService } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const launcher = "/tmp/chromium-launch-keyboard-read";
const chromium = "/usr/bin/chromium";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if (await check()) return true;
    } catch {}
    await delay(100);
  }
  return false;
};

const page = (title: string, body: string): string =>
  `<!doctype html><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{margin:0;font:20px sans-serif}a,p{display:block;height:80px;margin:0;padding:20px}</style>${body}`;

describe("a page read without the keyboard, end to end", () => {
  it("stays down over a page's text once hidden, and comes back for a tap in the field", { timeout: 180000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async () => {
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
    const root = mkdtempSync(join(tmpdir(), "carlos-keyboard-read-"));
    const asked: string[] = [];
    const server = createServer((request, response) => {
      const path = request.url ?? "/";
      asked.push(path);
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(path === "/" ? page("Fields", '<input id=f value="Some text" style="display:block;font:20px monospace;width:380px;height:50px;box-sizing:border-box;padding:0"><p style="height:3000px">A long text to read</p>') : "");
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    const origin = "http://127.0.0.1:" + String((server.address() as AddressInfo).port);
    const app = new ChromiumApp({
      web: pageDir(),
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium,
      userDataDir: join(root, "profile"),
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    const logs: string[] = [];
    app.onLog = (level, text) => logs.push(level + " " + text);
    app.handle("systemInfo", () => Promise.resolve({ hostname: "keyboard-read", uptime: 0, kernel: "test" }));
    const store = new Store({ dir: join(root, "state"), cache: join(root, "catalogue.json") });
    new ServiceHost([storeService(store)]).register(app);
    const served = await serveModelsOn(app);
    await served.store.add("setting", { id: "device", onboarded: true, booted: true, weather: { mode: "off", name: "", latitude: 0, longitude: 0 } });
    await store.open();
    const connected = new Promise<void>((resolve) => {
      app.onConnect = () => resolve();
    });
    app.start();
    try {
      await connected;
      assert.equal(await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000), true, "the automation hooks are up");
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      const session = app.sessionId ?? undefined;
      await app.evaluate("window.__shell.mode('phone')");
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 400, height: 860, deviceScaleFactor: 1, mobile: false }, session);
      assert.equal(await waitFor(async () => (await app.evaluate("window.__shell.size() === 'compact'")) === true, 10000), true, "a phone's width");
      await app.evaluate("window.__shell.unlock()");
      await app.evaluate("window.__shell.open('browser')");
      assert.equal(await waitFor(async () => Number(await app.evaluate("window.__browser.count()")) >= 1, 15000), true, "the Browser is open");
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(origin + "/") + ")");
      const titled = (title: string) => waitFor(async () => (await app.evaluate(`document.querySelector("carlos-app-browser") !== null && window.__browser.active()?.getBoundingClientRect().height > 100`)) === true && asked.includes(title), 20000);
      assert.equal(await titled("/"), true, "the page is loaded: " + logs.slice(-5).join("; "));
      await delay(1500);

      const top = Number(await app.evaluate("window.__browser.active().getBoundingClientRect().top"));
      const inPage = async (code: string): Promise<unknown> => JSON.parse(String(await app.evaluate("(async () => { const a = await window.__browser.active().executeScript({ code: " + JSON.stringify(code) + " }); return JSON.stringify(Array.isArray(a) ? a[0] : a); })()")));
      const touch = (type: string, points: { x: number; y: number }[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((point) => ({ ...point, id: 1 })) }, session);
      const tap = async (x: number, y: number): Promise<void> => {
        await touch("touchStart", [{ x, y }]);
        await delay(40);
        await touch("touchEnd", []);
        await delay(60);
      };
      const place = async (code: string): Promise<{ x: number; y: number }> => JSON.parse(String(await app.evaluate("(() => { " + code + " })()"))) as { x: number; y: number };
      const shown = async (): Promise<boolean> => (await app.evaluate("document.body.classList.contains('keyboard-open')")) === true;
      const active = () => inPage("document.activeElement.id");
      const swipe = async (by: number): Promise<void> => {
        await touch("touchStart", [{ x: 200, y: top + 300 }]);
        for (let step = 1; step <= 8; step += 1) {
          await touch("touchMove", [{ x: 200, y: top + 300 + (step * by) / 8 }]);
          await delay(16);
        }
        await touch("touchEnd", []);
      };
      /** Whether the keyboard stays down for a second, a flash counting as up. */
      const staysDown = async (): Promise<boolean> => {
        for (let i = 0; i < 20; i += 1) {
          if (await shown()) return false;
          await delay(50);
        }
        return true;
      };
      const raised = async (what: string): Promise<void> => {
        await tap(60, top + 25);
        assert.equal(await waitFor(shown, 3000), true, what);
        await delay(500);
      };

      await raised("a tap in the field raises the keyboard");
      const back = await place(`const r = document.querySelector("carlos-navbar button").getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });`);
      await tap(back.x, back.y);
      assert.equal(await waitFor(async () => !(await shown()), 3000), true, "Back hides it");
      assert.equal(await waitFor(async () => (await active()) === "", 2000), true, "and the page's field is let go of");
      await swipe(-120);
      assert.equal(await staysDown(), true, "a swipe over the text only scrolls");
      assert.ok(Number(await inPage("scrollY")) > 20, "the page scrolled");
      await tap(200, top + 300);
      assert.equal(await staysDown(), true, "a tap on the text does nothing");
      await inPage("(() => { scrollTo(0, 0); return true; })()");
      await delay(300);

      await raised("a tap in the field raises it again");
      await app.evaluate("window.__shell.home()");
      assert.equal(await waitFor(async () => !(await shown()), 3000), true, "Home hides it");
      await app.evaluate("window.__shell.open('browser')");
      await delay(700);
      await swipe(-120);
      assert.equal(await staysDown(), true, "and a page come back to is read without it");
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      await served.dispose();
      server.closeAllConnections();
      await new Promise<void>((done) => server.close(() => done()));
      rmSync(root, { recursive: true, force: true });
      rmSync(launcher, { force: true });
    }
  });
});
