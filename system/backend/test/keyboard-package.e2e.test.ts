/**
 * @file End to end, and a measurement (ARCHITECTURE.md, "The keyboard"): a key typed into
 * the shell's search field by carlOS's own keyboard, in the page, against the same key typed by a
 * keyboard package in the keyboard component's frame, which reaches the field over the host API
 * (the probe fixture: one key, typed when the finger lifts). Touches go in over CDP as a finger's;
 * the time is from the touch's end leaving here to the field's input event, stamped in the page.
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp } from "../src/app.ts";
import { setLightApps } from "../src/iwa.ts";
import { Store, storeService } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const web = pageDir();
const launcher = "/tmp/chromium-launch-keyboard-package";
const probe = join(here, "fixtures", "keyboard-probe");
const SAMPLES = 40;

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(50);
  }
  return false;
};

/** The system folder as the carlos package lays it out, with the probe keyboard in it. */
const systemFolder = (root: string): string => {
  const record = JSON.parse(readFileSync(join(probe, "app.json"), "utf8")) as Record<string, unknown>;
  const version = String(record["version"]);
  const folder = join(root, "system", "keyboard-probe");
  mkdirSync(join(folder, version), { recursive: true });
  cpSync(join(probe, "bundle"), join(folder, version), { recursive: true });
  writeFileSync(join(folder, "current"), version + "\n");
  writeFileSync(join(folder, "app.json"), JSON.stringify(record));
  return join(root, "system");
};

/** @param values milliseconds */
const summary = (values: number[]): { median: number; p90: number; max: number } => {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
  return { median: at(0.5), p90: at(0.9), max: sorted.at(-1)! };
};

describe("a keyboard package end to end", () => {
  before(() => {
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("types from its frame through the host API, and how long a key takes against the page's own keyboard", { timeout: 240000 }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-keyboard-package-"));
    const system = systemFolder(root);
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir: join(root, "profile"),
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    const logs: string[] = [];
    app.onLog = (level, text) => logs.push(level + " " + text);
    app.handle("systemInfo", () => Promise.resolve({ hostname: "keyboard-package", uptime: 0, kernel: "test" }));
    // Even a device without a PIN waits for the backend to confirm the unlock.
    app.handle("unlock", () => Promise.resolve({ ok: true, wait: 0 }));
    const store = new Store({ dir: join(root, "state"), cache: join(root, "catalogue.json"), systemDir: system });
    new ServiceHost([storeService(store)]).register(app);
    const served = await serveModelsOn(app);
    // A person set up already, the weather decided: no first-use screens, and no location question
    // from the weather's first ask, over the keyboard (it came a moment after the home, and a run
    // that took that moment tapped the question's button in place of the key).
    await served.store.add("setting", { id: "device", onboarded: true, booted: true, weather: { mode: "off", name: "", latitude: 0, longitude: 0 } });
    await store.open();
    setLightApps({ dir: join(root, "state"), systemDir: system, installed: (id) => store.isLightApp(id) });
    let ready: () => void = () => undefined;
    const connected = new Promise<void>((resolve) => {
      ready = resolve;
    });
    app.onConnect = () => ready();
    app.start();
    try {
      await connected;
      const port = await (async () => {
        for (let i = 0; i < 300; i += 1) {
          const server = app.iwaServer;
          if (server !== null && server.port > 0) return server.port;
          await delay(50);
        }
        return 0;
      })();
      assert.ok(port > 0, "the loopback server listens");
      store.port = port;
      assert.deepEqual(store.keyboardLooks().map((one) => one.id), ["keyboard-probe"], "the probe is the system's keyboard");
      const cdp = app.cdp;
      assert.ok(cdp !== null);

      const up = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 20000);
      assert.equal(up, true, "the automation hooks are up");
      await app.evaluate("window.__shell.mode('phone')");
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 400, height: 860, deviceScaleFactor: 1, mobile: false }, app.sessionId ?? undefined);
      const hooks = await waitFor(async () => (await app.evaluate("window.__shell.size() === 'compact'")) === true, 10000);
      t.diagnostic("viewport: " + JSON.stringify(await app.evaluate("({ width: innerWidth, size: window.__shell.size(), session: " + JSON.stringify(app.sessionId) + " })")));
      assert.equal(hooks, true, "the automation hooks are up, at a phone's width");
      await app.evaluate("window.__shell.unlock()");
      const unlocked = await waitFor(async () => (await app.evaluate("document.body.classList.contains('locked')")) === false, 5000);
      assert.equal(unlocked, true, "the lock opened");
      await delay(800);
      await app.evaluate("window.__shell.search()");
      const opened = await waitFor(async () => (await app.evaluate(`(() => {
        const k = document.querySelector("carlos-keyboard");
        const field = document.activeElement;
        return !!k && !k.hidden && field instanceof HTMLInputElement;
      })()`)) === true, 10000);
      assert.equal(opened, true, "the search field has the focus and the keyboard is up");
      await delay(800);
      await app.evaluate(`(() => {
        window.__typed = 0;
        window.__typedAt = 0;
        const field = document.activeElement;
        window.__field = field;
        field.addEventListener("input", () => { window.__typed += 1; window.__typedAt = Date.now(); });
      })()`);

      /** One touch at a point, its time from the touch's end leaving here to the field's input event. */
      const keyTime = async (x: number, y: number): Promise<number> => {
        const before = (await app.evaluate("window.__typed")) as number;
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }, app.sessionId ?? undefined);
        await delay(40);
        const sent = Date.now();
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, app.sessionId ?? undefined);
        const typed = await waitFor(async () => ((await app.evaluate("window.__typed")) as number) > before, 3000);
        if (!typed) t.diagnostic("missed at " + String(x) + "," + String(y) + ": " + JSON.stringify(await app.evaluate(`(() => {
          const under = document.elementFromPoint(${x}, ${y});
          return { under: under && (under.tagName + "." + under.className + " " + (under.getAttribute("data-key") || "")), active: document.activeElement && document.activeElement.tagName, value: window.__field.value };
        })()`)));
        assert.equal(typed, true, "the key reached the field");
        const at = (await app.evaluate("window.__typedAt")) as number;
        await delay(120);
        return at - sent;
      };

      const own = (await app.evaluate(`(() => {
        const key = document.querySelector('carlos-keyboard button[data-base="k"]');
        const r = key.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      })()`)) as [number, number];
      const page: number[] = [];
      for (let i = 0; i < SAMPLES; i += 1) page.push(await keyTime(own[0], own[1]));

      const chosenAt = Date.now();
      await app.evaluate("window.__shell.useKeyboard('keyboard-probe')");
      const framed = await waitFor(async () => (await app.evaluate(`(() => {
        const frame = document.querySelector("carlos-keyboard controlledframe");
        return !!frame && frame.getBoundingClientRect().height > 100;
      })()`)) === true, 15000);
      assert.equal(framed, true, "the probe's frame is in the keyboard, at the height it asked for");
      const drawn = await waitFor(async () => logs.some((line) => line.includes("keyboard-probe: keyboard.shown")), 15000);
      assert.equal(drawn, true, "the probe said it is shown");
      const firstFrame = Date.now() - chosenAt;
      await delay(500);
      const centre = (await app.evaluate(`(() => {
        const r = document.querySelector("carlos-keyboard controlledframe").getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      })()`)) as [number, number];
      const framedTimes: number[] = [];
      for (let i = 0; i < SAMPLES; i += 1) framedTimes.push(await keyTime(centre[0], centre[1]));

      assert.ok(logs.some((line) => line.includes("keyboard-probe: refused a request to network-probe.invalid")), "the probe's request outside its origin was refused");
      const fallback = await app.evaluate(`document.querySelector("carlos-keyboard button[data-base='k']") !== null`);
      assert.equal(fallback, false, "the probe stayed, the built-in keys did not stand in");
      const value = (await app.evaluate("window.__field.value")) as string;
      assert.equal(value, "k".repeat(SAMPLES * 2), "every key reached the field, the page's and the probe's");
      const inPage = summary(page);
      const inFrame = summary(framedTimes);
      t.diagnostic("in the page: median " + String(inPage.median) + " ms, p90 " + String(inPage.p90) + " ms, max " + String(inPage.max) + " ms");
      t.diagnostic("in a frame: median " + String(inFrame.median) + " ms, p90 " + String(inFrame.p90) + " ms, max " + String(inFrame.max) + " ms");
      t.diagnostic("the probe's first frame, from being chosen: " + String(firstFrame) + " ms");
      t.diagnostic("page logs: " + logs.filter((line) => !line.includes("unknown request")).slice(-8).join("; "));
    } finally {
      setLightApps(null);
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      rmSync(root, { recursive: true, force: true });
    }
  });
});
