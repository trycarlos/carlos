/**
 * @file End to end: the caret of a web page's field put from the keyboard's own line, with real
 * Chromium and a phone's width. A tap in the field shows on the line where it put the caret; a tap
 * on the line, or a finger along it, moves the caret in an input, a text area and an editable
 * element; and the page has the focus between keys.
 *
 * Run: cd system/backend && node --test test/keyboard-line.e2e.test.ts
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
const launcher = "/tmp/chromium-launch-keyboard-line";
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

describe("the caret put from the keyboard's line, end to end", () => {
  it("puts the caret where the finger is, in every kind of field, and the page has the focus between keys", { timeout: 180000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async () => {
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
    const root = mkdtempSync(join(tmpdir(), "carlos-keyboard-line-"));
    const asked: string[] = [];
    const server = createServer((request, response) => {
      const path = request.url ?? "/";
      asked.push(path);
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(path === "/" ? page("Fields", '<input id=f value="The quick brown fox jumps over" style="display:block;font:20px monospace;width:380px;height:50px;box-sizing:border-box;padding:0"><textarea id=t style="display:block;font:20px monospace;width:380px;height:120px;box-sizing:border-box;padding:0">First line of words here\nSecond line of words</textarea><div id=c contenteditable style="font:20px monospace;height:60px">Editable words in a box here</div>') : "");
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
    app.handle("systemInfo", () => Promise.resolve({ hostname: "keyboard-line", uptime: 0, kernel: "test" }));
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
      const key = (id: string) => place(`const r = document.querySelector('carlos-keyboard [data-key="${id}"]').getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });`);
      /** Where the keyboard's line has the place before its nth character. */
      const stop = (n: number) => place(`const line = document.querySelector("carlos-keyboard-line"); const r = line.querySelector(".line-run").getBoundingClientRect(); return JSON.stringify({ x: r.left + line.measure().stops[${String(n)}], y: r.top + r.height / 2 });`);
      const press = async (id: string): Promise<void> => {
        const at = await key(id);
        await tap(at.x, at.y);
      };
      const text = async (): Promise<string> => String(await app.evaluate("(() => { const text = document.querySelector('carlos-keyboard-line').text; return text === null ? '' : text.before + '|' + text.after; })()"));
      const caret = () => inPage("(() => { const a = document.activeElement; const s = getSelection(); return [a.id, a.selectionStart ?? s.focusOffset, a.selectionEnd ?? s.anchorOffset]; })()");
      const value = () => inPage("(() => { const a = document.activeElement; return a.value ?? a.textContent; })()");
      const focused = () => inPage("document.hasFocus()");
      const shows = async (expected: string, what: string): Promise<void> => {
        await waitFor(async () => (await text()) === expected, 3000);
        assert.equal(await text(), expected, what);
      };

      await tap(12 * 5 + 2, top + 25);
      await shows("The q|uick brown fox jumps over", "the line has the caret where the first tap put it");
      assert.deepEqual(await caret(), ["f", 5, 5]);

      await delay(700);
      const at = await stop(9);
      assert.equal(await app.evaluate("Math.round(document.querySelector('carlos-keyboard').getBoundingClientRect().top - document.querySelector('carlos-app-browser .toolbar').getBoundingClientRect().bottom)"), 0, "the Browser's bar sits on the keyboard");
      await tap(at.x, at.y);
      await shows("The quick| brown fox jumps over", "a tap on the line puts the caret there");
      assert.deepEqual(await caret(), ["f", 9, 9]);

      const from = await stop(9);
      const to = await stop(3);
      await touch("touchStart", [from]);
      for (let step = 1; step <= 6; step += 1) {
        await touch("touchMove", [{ x: from.x + ((to.x - from.x) * step) / 6, y: from.y }]);
        await delay(30);
      }
      await touch("touchEnd", []);
      await shows("The| quick brown fox jumps over", "a finger along the line takes the caret with it");
      assert.deepEqual(await caret(), ["f", 3, 3]);

      await press("char:n");
      await press("char:s");
      await shows("Thens| quick brown fox jumps over", "keys type where the caret was put");
      assert.equal(await value(), "Thens quick brown fox jumps over");
      assert.equal(await waitFor(async () => (await focused()) === true, 2000), true, "the page has the focus again after a key");

      await press("action:shift");
      await delay(500);
      await press("char:n");
      await press("char:s");
      await shows("ThensNs| quick brown fox jumps over", "shift is for the next letter alone, however long after it");
      await press("action:layer");
      await delay(500);
      assert.equal(await app.evaluate("document.querySelector('carlos-keyboard [data-key=\"char:1\"]') !== null"), true, "the symbols stay");
      await press("action:layer");
      await delay(300);

      await app.evaluate("navigator.clipboard.writeText('Copied ')");
      await inPage("(() => { document.addEventListener('paste', (event) => { document.body.dataset.pasted = String(event.isTrusted) + ' ' + event.clipboardData.getData('text'); }); return true; })()");
      const inBar = (what: string) => place(`const r = document.querySelector('carlos-keyboard ${what}').getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });`);
      const tools = await inBar("[data-tools]");
      await tap(tools.x, tools.y);
      const paste = await inBar('[data-tool="paste"]');
      await tap(paste.x, paste.y);
      await shows("ThensNsCopied | quick brown fox jumps over", "the keyboard pastes what was copied");
      assert.equal(await inPage("document.body.dataset.pasted"), "true Copied ", "a paste of the page's own");

      // The mouse seen as a phone's touch: the one input over CDP that makes Chromium's long press.
      const held = { x: 12 * 18, y: top + 25, button: "left", clickCount: 1 };
      await cdp.send("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" }, session);
      void cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...held }, session).catch(() => undefined);
      await delay(1000);
      void cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...held }, session).catch(() => undefined);
      await delay(200);
      await cdp.send("Emulation.setEmitTouchEventsForMouse", { enabled: false }, session);
      const bar = "document.querySelector('carlos-selection-bar [data-action=\"paste\"]')";
      assert.equal(await waitFor(async () => (await app.evaluate(bar + " !== null")) === true, 4000), true, "a held word's menu has Paste");
      const item = await place("const r = " + bar + ".getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });");
      await tap(item.x, item.y);
      assert.equal(await waitFor(async () => (await value()) === "ThensNsCopied  Copied  brown fox jumps over", 3000), true, "pasted in place of the word: " + String(await value()));

      await tap(12 * 6 + 2, top + 62);
      await shows("First |line of words here", "a text area's caret");
      await tap((await stop(10)).x, at.y);
      await shows("First line| of words here", "a text area's caret put from the line");
      assert.deepEqual(await caret(), ["t", 10, 10]);

      await tap(12 * 9 + 2, top + 182);
      await shows("Editable |words in a box here", "an editable element's caret");
      await tap((await stop(14)).x, at.y);
      await shows("Editable words| in a box here", "an editable element's caret put from the line");
      await press("char:s");
      assert.equal(await waitFor(async () => (await value()) === "Editable wordss in a box here", 3000), true, "typed there: " + String(await value()));

      await inPage("(() => { const box = document.getElementById('f'); box.value = ''; box.focus(); return true; })()");
      await shows("|", "an empty field");
      await delay(700);
      for (const id of ["char:t", "char:h", "char:e"]) {
        await press(id);
        await delay(250);
      }
      await shows("The|", "an empty field starts with one capital");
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
