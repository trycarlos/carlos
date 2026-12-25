import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { hostname, release, uptime } from "node:os";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp, FRAME_READY, shellService } from "../src/app.ts";
import type { Cdp } from "../engine/chromium/cdp.ts";
import { ServiceHost } from "../host/host.ts";
import { Args } from "../host/service.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const web = pageDir();
const launcher = "/tmp/chromium-launch";

type Brand = { brand: string; version: string };
type Hints = { platform: string; platformVersion: string; mobile: boolean };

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

/** A contract method asked on the page's channel, as the page asks it: its value, or null when it failed. */
const ask = (app: ChromiumApp, name: string, args: unknown[] = []): Promise<unknown> =>
  app.evaluate(`new Promise((resolve) => {
    const id = "ask:" + Math.random();
    const stop = window.__desktopPortListen((frame) => {
      if (frame && frame.kind === "response" && frame.id === id) {
        stop();
        resolve(frame.ok ? frame.value : null);
      }
    });
    window.__desktopPortSend({ kind: "request", id, name: ${JSON.stringify(name)}, payload: ${JSON.stringify(args)} });
  })`);

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(50);
  }
  return false;
};

const nextFrameReady = (app: ChromiumApp): Promise<boolean> =>
  new Promise((resolve) => {
    const cdp = app.cdp;
    let settled = false;
    const finish = (value: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(false), 15000);
    if (cdp === null) {
      finish(false);
      return;
    }
    cdp.on("Runtime.consoleAPICalled", (params) => {
      const args = params["args"];
      if (params["type"] !== "debug" || !Array.isArray(args)) return;
      const first = args[0];
      const value = typeof first === "object" && first !== null ? (first as Record<string, unknown>)["value"] : undefined;
      if (value === FRAME_READY) finish(true);
    });
  });

const valueOf = (result: Record<string, unknown>): unknown => {
  const inner = result["result"];
  if (typeof inner === "object" && inner !== null && !Array.isArray(inner)) return (inner as Record<string, unknown>)["value"];
  return undefined;
};

const evalOn = async (cdp: Cdp, sessionId: string, expression: string): Promise<unknown> => {
  const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return valueOf(result);
};

const collectWebviews = (app: ChromiumApp): string[] => {
  const sessions: string[] = [];
  const cdp = app.cdp;
  if (cdp === null) return sessions;
  cdp.on("Target.attachedToTarget", (params, from) => {
    if (from !== undefined && from !== app.sessionId) return;
    const info = params["targetInfo"];
    const type = typeof info === "object" && info !== null && !Array.isArray(info) ? (info as Record<string, unknown>)["type"] : undefined;
    const id = params["sessionId"];
    if ((type === "webview" || type === "other") && typeof id === "string") sessions.push(id);
  });
  return sessions;
};

const chromiumApp = (userDataDir: string, downloads?: string): ChromiumApp =>
  new ChromiumApp({
    web,
    light: join(here, "..", "light", "packages", "light"),
    launcher,
    chromium: "/usr/bin/chromium",
    userDataDir,
    downloads,
    flags: ["--headless=new", "--no-proxy-server"],
    iwa: true,
  });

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

describe("ChromiumApp", () => {
  before(() => {
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("exposes the shell's methods and events through shellService", async () => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-service-"));
    try {
      const app = chromiumApp(userDataDir);
      const service = shellService(app);

      assert.equal(service.name, "shell");
      assert.deepEqual(
        service.methods.map((entry) => entry.name),
        ["blocklist", "filters", "setPageScripts", "setFrameLayers", "frameIdentities", "setFrameAgent", "openAppPage", "sendAppPage", "locationInUse", "locateOnce", "setLocation", "setLocationSource", "locationStatus", "cameraUrl", "musicStream", "setNotifyHosts", "insertText", "pressKey", "paste", "printPage", "gpuInfo", "systemInfo"],
      );
      assert.deepEqual(service.events, ["open", "download", "siteNotification", "appPage", "screen", "powerHold", "volumeKey", "screenshot", "screenshotPrepare", "screenFading", "shortcut", "tick"]);

      const byName = (name: string) => service.methods.find((entry) => entry.name === name)!;
      const info = (await byName("systemInfo").invoke(new Args([]))) as Record<string, unknown>;
      assert.equal(info["hostname"], hostname());
      assert.equal(info["kernel"], release());

      const hosted = await byName("setNotifyHosts").invoke(new Args([["127.0.0.1"]]));
      assert.equal(hosted, true);
      const layered = await byName("setFrameLayers").invoke(new Args([[{ name: "notifications", code: "1" }]]));
      assert.equal(layered, true);
    } finally {
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("carries light's bridge over the DevTools pipe", { timeout: 90000 }, async () => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-test-"));
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    let calls = 0;
    app.handle("systemInfo", () => {
      calls += 1;
      return Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() });
    });
    let readyResolve: (() => void) | null = null;
    const ready = new Promise<void>((resolve) => {
      readyResolve = resolve;
    });
    app.onConnect = () => {
      if (readyResolve !== null) readyResolve();
    };
    const shown = new Promise<string>((resolve) => {
      app.on("shown", (value) => {
        if (typeof value === "string") resolve(value);
      });
    });
    const served = await serveModelsOn(app, { twice: (value) => Number(value) * 2 });
    app.start();
    try {
      await withTimeout(ready, 60000, "page ready");
      // The shell is the isolated app Chromium opened: no second (ordinary browser) window.
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      const targets = await cdp.send("Target.getTargets");
      const infos = Array.isArray(targets["targetInfos"]) ? (targets["targetInfos"] as unknown[]) : [];
      const apps = infos.filter((entry) => typeof entry === "object" && entry !== null && (entry as Record<string, unknown>)["type"] === "app");
      assert.equal(apps.length, 1, "exactly one app target");
      const appUrl = typeof apps[0] === "object" && apps[0] !== null ? (apps[0] as Record<string, unknown>)["url"] : undefined;
      assert.ok(typeof appUrl === "string" && appUrl.startsWith(app.origin), "the app target is the shell's origin");
      const text = await withTimeout(shown, 30000, "page shown");
      assert.match(text, /carlOS/);
      assert.ok(text.includes(hostname()), "the shown text names the hostname");
      // The page's rpc channel over the bridge: a request the page posts is served by the backend's
      // port (the contract's methods beside the models and the test's own), and the answer comes
      // back to the page's listener; an event the backend sends arrives as a frame on it.
      await app.evaluate(`window.__ask = (name, payload) => new Promise((resolve) => {
        const id = "probe:" + Math.random();
        const stop = window.__desktopPortListen((frame) => {
          if (frame && frame.kind === "response" && frame.id === id) {
            stop();
            resolve(frame);
          }
        });
        window.__desktopPortSend({ kind: "request", id, name, payload });
      })`);
      const info = (await withTimeout(app.evaluate("window.__ask('systemInfo', []).then((frame) => frame.value)"), 5000, "systemInfo")) as Record<string, unknown>;
      assert.equal(info["hostname"], hostname());
      assert.equal(info["kernel"], release());
      const answer = (await withTimeout(app.evaluate("window.__ask('twice', 21)"), 5000, "port answer")) as Record<string, unknown>;
      assert.equal(answer["ok"], true);
      assert.equal(answer["value"], 42, "the backend served the page's request over the port");
      await app.evaluate("window.__ticks = []; window.__desktopPortListen((frame) => { if (frame && frame.kind === 'event' && frame.event === 'tick') window.__ticks.push(frame.value); })");
      app.emit("tick", 424242);
      const sawTick = await waitFor(async () => (await app.evaluate("window.__ticks.includes(424242)")) === true, 5000);
      assert.equal(sawTick, true, "an event the backend sent came as a frame on the channel");

      // An iframe has the binding too, but its frames are refused: only the main frame's own
      // context at the shell's origin reaches the backend.
      const before = calls;
      await app.evaluate(`(async () => {
        const frame = document.createElement("iframe");
        frame.src = "about:blank";
        await new Promise((resolve) => {
          frame.onload = () => resolve(true);
          document.body.append(frame);
        });
        const child = frame.contentWindow;
        window.__iframeHadBinding = child !== null && typeof child.__desktopSend === "function";
        if (window.__iframeHadBinding) child.__desktopSend(JSON.stringify([9999, "$port", [{ kind: "request", id: "iframe:1", name: "systemInfo", payload: [] }]]));
      })()`);
      const ran = await waitFor(async () => (await app.evaluate("window.__iframeHadBinding")) === true, 5000);
      assert.equal(ran, true, "the iframe ran and saw the binding");
      await delay(500);
      assert.equal(calls, before, "the iframe's call never reached the handler");
      const mainStill = await withTimeout(app.evaluate("window.__ask('systemInfo', []).then((frame) => frame.ok)"), 5000, "main frame call");
      assert.equal(mainStill, true, "the main frame still calls");
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      await served.dispose();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("reports GPU info over the bridge", { timeout: 90000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-gpu-"));
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    app.handle("gpuInfo", () => app.gpuInfo());
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 60000, "page ready");
      const gpu = await withTimeout(ask(app, "gpuInfo"), 20000, "gpuInfo");
      assert.ok(typeof gpu === "object" && gpu !== null && !Array.isArray(gpu), "gpuInfo round-trips over the page's channel and returned an object");
      const record = gpu as Record<string, unknown>;
      const renderer = record["renderer"];
      assert.equal(typeof renderer, "string", "renderer is a string");
      assert.ok(typeof renderer === "string" && renderer.length > 0, "renderer is non-empty");
      const features = record["features"];
      assert.ok(typeof features === "object" && features !== null && !Array.isArray(features), "features is an object");
      assert.ok(Object.hasOwn(features as Record<string, unknown>, "gpu_compositing"), "features has gpu_compositing");
      // The backend's one startup line (`carlos-shell: gpu <renderer> (hardware|software)`) is
      // written by backend.ts, which this test deliberately does not import: the method's
      // result is what is asserted here.
      t.diagnostic("gpu renderer: " + String(renderer));
      t.diagnostic("gpu features: " + JSON.stringify(features));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("sets the root's background and font when chosen in Settings' Look page, under Metro", { timeout: 90000 }, async () => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-look-"));
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 60000, "page ready");
      const available = await waitFor(async () => (await app.evaluate("window.__settings ? true : false")) === true, 20000);
      assert.equal(available, true, "Settings is up");
      const chosen = await app.evaluate(`(async () => {
        const until = async (find) => {
          for (let i = 0; i < 200; i += 1) {
            const value = find();
            if (value) return value;
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
          return null;
        };
        const pick = async (selector, applied) => {
          for (let i = 0; i < 60; i += 1) {
            const element = document.querySelector(selector);
            if (element) element.click();
            if (applied()) return true;
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          return false;
        };
        window.__shell.open("settings");
        await until(() => document.querySelector("carlos-app-settings"));
        const look = await until(() => {
          window.__settings.show("look");
          return window.__settings.page() === "look" ? true : null;
        });
        if (!look) return { error: "look", page: window.__settings.page() };
        const root = document.documentElement;
        const metro = await pick('[aria-label="Use Metro"]', () => document.querySelector('.look-bg[aria-label="Veil Nebula"]') !== null);
        if (!metro) return { error: "metro", page: window.__settings.page() };
        const veil = await until(() => document.querySelector('.look-bg[aria-label="Veil Nebula"]'));
        if (!veil) return { error: "veil", page: window.__settings.page() };
        const background = await pick('.look-bg[aria-label="Veil Nebula"]', () => root.style.getPropertyValue("--carlos-wallpaper").includes("veil-nebula"));
        if (!background) return { error: "background", wallpaper: root.style.getPropertyValue("--carlos-wallpaper"), page: window.__settings.page() };
        const geist = await until(() => document.querySelector('.look-font[aria-label="Geist"]'));
        if (!geist) return { error: "geist", page: window.__settings.page() };
        const font = await pick('.look-font[aria-label="Geist"]', () => root.style.getPropertyValue("--font-family-base").startsWith('"Geist"'));
        if (!font) return { error: "font", font: root.style.getPropertyValue("--font-family-base"), page: window.__settings.page() };
        return {
          wallpaper: root.style.getPropertyValue("--carlos-wallpaper"),
          font: root.style.getPropertyValue("--font-family-base"),
        };
      })()`);
      const record = chosen as Record<string, string> | null;
      assert.ok(record !== null && !("error" in record), "the Look page and its choices were found: " + JSON.stringify(chosen));
      assert.match(record.wallpaper, /veil-nebula\.jpg/);
      assert.match(record.font, /^"Geist"/);
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("installs the shell as an IWA and hides the controlled frame marks", { timeout: 180000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-iwa-"));
    const requests: { path: string; headers: Record<string, string | string[] | undefined> }[] = [];
    const page = createServer((req, res) => {
      requests.push({ path: req.url ?? "", headers: req.headers });
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "accept-ch": "Sec-CH-UA-Platform-Version, Sec-CH-UA-Full-Version-List, Sec-CH-UA-Arch, Sec-CH-UA-Bitness",
      });
      res.end("<!doctype html><html><head><meta charset=\"utf-8\"><title>frame page</title></head><body><p>frame page</p></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const pageUrl = "http://127.0.0.1:" + String(bound.port) + "/page";
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    let calls = 0;
    app.handle("systemInfo", () => {
      calls += 1;
      return Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() });
    });
    let readyResolve: (() => void) | null = null;
    const ready = new Promise<void>((resolve) => {
      readyResolve = resolve;
    });
    app.onConnect = () => {
      if (readyResolve !== null) readyResolve();
    };
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      assert.match(app.origin, /^isolated-app:\/\/[a-z2-7]+$/, "the bridge trusts the isolated-app origin");
      const infoHost = await waitFor(async () => ((await ask(app, "systemInfo")) as Record<string, unknown> | null)?.["hostname"] === hostname(), 20000);
      assert.equal(infoHost, true, "systemInfo round-trips over the isolated-app's channel");
      assert.ok(calls > 0);

      const hooks = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 20000);
      assert.equal(hooks, true, "the automation hooks are up");
      await app.evaluate("window.__shell.open('browser')");
      const addressReady = await waitFor(async () => (await app.evaluate("document.querySelector('input[aria-label=\"Address\"]') ? true : false")) === true, 10000);
      assert.equal(addressReady, true, "the browser's address field is up");
      // The new page does not open a tab on about:blank on its own; prime the frame so the first
      // real navigation is the one the server sees, and wait for the backend to give it its identity.
      const configured = nextFrameReady(app);
      await app.evaluate("window.__browser.navigate('about:blank')");
      const primed = await waitFor(async () => (await app.evaluate("(() => { const frame = window.__browser.active(); return frame ? frame.src : ''; })()")) === "about:blank", 10000);
      assert.equal(primed, true, "the tab's frame starts on about:blank");
      assert.equal(await configured, true, "the backend configured the frame's identity before its first real request");

      const navigated = await app.evaluate(`(() => {
        const input = document.querySelector('input[aria-label="Address"]');
        input.value = ${JSON.stringify(pageUrl)};
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        return true;
      })()`);
      assert.equal(navigated, true);

      const loaded = await waitFor(async () => requests.some((entry) => entry.path.startsWith("/page")), 30000);
      assert.equal(loaded, true, "the controlled frame reached the test server");

      let raw: string | null = null;
      const reportEnd = Date.now() + 30000;
      while (Date.now() < reportEnd && raw === null) {
        const value = await app.evaluate(`(async () => {
          const frame = window.__browser && window.__browser.active();
          if (!frame) return null;
          try {
            return await frame.executeScript({ code: "JSON.stringify({ top: window.top === window, brands: (navigator.userAgentData && navigator.userAgentData.brands) || [], webdriver: navigator.webdriver, ua: navigator.userAgent })" });
          } catch (error) {
            return null;
          }
        })()`);
        if (typeof value === "string") raw = value;
        else if (Array.isArray(value) && typeof value[0] === "string") raw = value[0];
        else await delay(100);
      }
      assert.ok(raw !== null, "the frame reported its identity");
      const report = JSON.parse(raw) as { top: boolean; brands: unknown; webdriver: unknown; ua: unknown };
      assert.equal(report.top, true, "the controlled frame page is top-level");
      assert.equal(JSON.stringify(report.brands).includes("ControlledFrame"), false, "userAgentData has no ControlledFrame brand");

      const request = requests.find((entry) => entry.path.startsWith("/page"));
      assert.ok(request !== undefined);
      const secChUa = String(request.headers["sec-ch-ua"] ?? "");
      assert.equal(secChUa.includes("ControlledFrame"), false, "sec-ch-ua has no ControlledFrame brand");
      // Opening a URL from the address bar is a navigation the user typed: the server must see
      // it as such (and send SameSite=Strict cookies), not as one the page started itself.
      assert.equal(request.headers["sec-fetch-site"], "none", "a typed navigation is Sec-Fetch-Site: none");

      const shellBrands = (await withTimeout(app.evaluate("navigator.userAgentData.brands"), 5000, "shell brands")) as Brand[];
      const shellHints = (await withTimeout(
        app.evaluate(`navigator.userAgentData.getHighEntropyValues(["architecture", "bitness", "fullVersionList", "model", "platformVersion", "uaFullVersion", "wow64"])`),
        5000,
        "shell high entropy hints",
      )) as Hints;
      const formatted = shellBrands.map((entry) => `"${entry.brand}";v="${entry.version}"`).join(", ");
      assert.equal(secChUa, formatted, "sec-ch-ua is the shell page's brands, in its order");
      assert.equal(request.headers["sec-ch-ua-platform"], JSON.stringify(shellHints.platform), "sec-ch-ua-platform is the shell page's");
      assert.equal(request.headers["sec-ch-ua-mobile"], shellHints.mobile ? "?1" : "?0", "sec-ch-ua-mobile is the shell page's");
      assert.equal(JSON.stringify(request.headers).includes("ControlledFrame"), false, "no request header carries the ControlledFrame brand");

      // The first response asked for high-entropy hints; a reload then sends them.
      await delay(750);
      const reloaded = await app.evaluate("(() => { window.__browser.active().reload(); return true; })()");
      assert.equal(reloaded, true);
      const secondLoaded = await waitFor(async () => requests.filter((entry) => entry.path.startsWith("/page")).length >= 2, 30000);
      assert.equal(secondLoaded, true, "the reloaded controlled frame reached the test server again");
      const second = requests.filter((entry) => entry.path.startsWith("/page"))[1];
      assert.ok(second !== undefined);
      assert.equal(String(second.headers["sec-ch-ua"] ?? ""), formatted, "the high-entropy request keeps the shell page's brands");
      assert.equal(String(second.headers["sec-ch-ua-platform-version"] ?? ""), JSON.stringify(shellHints.platformVersion), "sec-ch-ua-platform-version is the shell page's");
      assert.equal(JSON.stringify(second.headers).includes("ControlledFrame"), false, "no high-entropy request header carries the ControlledFrame brand");
      t.diagnostic("navigator.webdriver in a controlled frame: " + String(report.webdriver));
      t.diagnostic("shell brands: " + JSON.stringify(shellBrands));
      t.diagnostic("shell platformVersion: " + shellHints.platformVersion);
      t.diagnostic("controlled frame sec-ch-ua (high entropy): " + String(second.headers["sec-ch-ua"] ?? ""));
      t.diagnostic("controlled frame sec-ch-ua-platform-version: " + String(second.headers["sec-ch-ua-platform-version"] ?? ""));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("gives a phone's controlled frames Android Chrome's mobile identity", { timeout: 180000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-mobile-"));
    const requests: { path: string; headers: Record<string, unknown> }[] = [];
    const page = createServer((req, res) => {
      requests.push({ path: req.url ?? "", headers: req.headers as Record<string, unknown> });
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><head><meta charset=\"utf-8\"><title>mobile</title></head><body><p>mobile</p></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const pageUrl = "http://127.0.0.1:" + String(bound.port) + "/page";
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      mobile: true,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    new ServiceHost([shellService(app)]).register(app);
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      await app.evaluate("window.__shell.open('browser')");
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      const configured = nextFrameReady(app);
      await app.evaluate("window.__browser.navigate('about:blank')");
      const primed = await waitFor(async () => (await app.evaluate("(() => { const frame = window.__browser.active(); return frame ? frame.src : ''; })()")) === "about:blank", 10000);
      assert.equal(primed, true, "the tab's frame starts on about:blank");
      assert.equal(await configured, true, "the frame's identity was configured before its first request");
      await app.evaluate("window.__browser.navigate(" + JSON.stringify(pageUrl) + ")");
      const loaded = await waitFor(async () => requests.some((entry) => entry.path.startsWith("/page")), 30000);
      assert.equal(loaded, true, "the controlled frame reached the test server");

      let report: { ua: string; mobile: boolean; platform: string } | null = null;
      const end = Date.now() + 30000;
      while (Date.now() < end && report === null) {
        const value = await app.evaluate(`(async () => {
          const frame = window.__browser && window.__browser.active();
          if (!frame) return null;
          try {
            return await frame.executeScript({ code: "JSON.stringify({ ua: navigator.userAgent, mobile: navigator.userAgentData ? navigator.userAgentData.mobile : false, platform: navigator.userAgentData ? navigator.userAgentData.platform : '' })" });
          } catch (error) {
            return null;
          }
        })()`);
        const raw = typeof value === "string" ? value : Array.isArray(value) && typeof value[0] === "string" ? value[0] : null;
        if (raw !== null) report = JSON.parse(raw) as { ua: string; mobile: boolean; platform: string };
        else await delay(100);
      }
      assert.ok(report !== null, "the frame reported its identity");
      assert.match(report.ua, /Android 10; K\).*Chrome\/.* Mobile Safari\/537\.36$/, "the frame's user agent is Android Chrome's mobile one");
      assert.equal(report.mobile, true, "userAgentData says mobile");
      assert.equal(report.platform, "Android", "the frame's client hints say Android");

      const request = requests.find((entry) => entry.path.startsWith("/page"));
      assert.ok(request !== undefined);
      assert.equal(request.headers["sec-ch-ua-platform"], '"Android"', "a request carries Android in its client hints");
      assert.equal(request.headers["sec-ch-ua-mobile"], "?1", "a request says it is mobile");
      assert.equal(JSON.stringify(request.headers).includes("ControlledFrame"), false, "no request header carries the ControlledFrame brand");
      t.diagnostic("mobile frame user agent: " + report.ua);
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("opens an open event's URL in a new tab", { timeout: 180000 }, async () => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-open-"));
    const requests: string[] = [];
    const page = createServer((req, res) => {
      requests.push(req.url ?? "");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><head><meta charset=\"utf-8\"><title>opened page</title></head><body><p>opened page</p></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const openUrl = "http://127.0.0.1:" + String(bound.port) + "/opened";
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      flags: ["--headless=new", "--no-proxy-server"],
      iwa: true,
    });
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const logs: string[] = [];
    app.onLog = (level, text) => {
      logs.push(level + " " + text);
    };
    let readyResolve: (() => void) | null = null;
    const ready = new Promise<void>((resolve) => {
      readyResolve = resolve;
    });
    app.onConnect = () => {
      if (readyResolve !== null) readyResolve();
    };
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const readyBrowser = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(readyBrowser, true, "the browser app is up");
      await app.evaluate("window.__shell.open('browser')");
      const blank = await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      assert.equal(blank, true, "the browser starts with one blank tab");
      const beforeOpen = await app.evaluate("window.__browser.count()");
      assert.equal(beforeOpen, 1, "the browser starts with one blank tab");
      app.emit("open", openUrl);
      // The first address fills the blank tab; the next one gets a tab of its own.
      const filled = await waitFor(async () => (await app.evaluate("(() => { const f = window.__browser.active(); return f ? f.src : ''; })()")) === openUrl, 10000);
      assert.equal(filled, true, "the open event's URL went into the blank tab");
      assert.equal(await app.evaluate("window.__browser.count()"), 1, "no tab was added beside the blank one");
      app.emit("open", openUrl + "?second");
      const grew = await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 2, 10000);
      assert.equal(grew, true, "a second open event made a new tab");
      const reached = await waitFor(async () => requests.some((path) => path.startsWith("/opened")), 30000);
      assert.equal(reached, true, "the opened tab reached the test server");
      // The journal names the site, never the address (docs/privacy.md).
      const logged = await waitFor(async () => logs.some((line) => line.startsWith("info browser: tab loaded 127.0.0.1")), 30000);
      assert.equal(logged, true, "the backend saw the tab load");
      assert.equal(logs.some((line) => line.includes("/opened")), false, "no log line carries the page's path");
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("handles browser shortcuts from the shell and from a controlled frame", { timeout: 180000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-keys-"));
    const requests: string[] = [];
    const page = createServer((req, res) => {
      requests.push(req.url ?? "");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><head><meta charset=\"utf-8\"><title>keys</title></head><body><p>keys</p></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const pageUrl = "http://127.0.0.1:" + String(bound.port) + "/keys";
    const app = chromiumApp(userDataDir);
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      await app.evaluate("window.__shell.open('browser')");
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(pageUrl) + ")");
      const reached = await waitFor(async () => requests.some((path) => path.startsWith("/keys")), 30000);
      assert.equal(reached, true, "the shortcut test page reached the test server");
      const frameReady = await waitFor(async () => (await app.evaluate("(() => { const f = window.__browser.active(); return f ? f.src : ''; })()")) === pageUrl, 10000);
      assert.equal(frameReady, true, "the tab's frame is up");
      await delay(500);
      const before = (await app.evaluate("window.__browser.count()")) as number;
      assert.equal(typeof before, "number");

      // CDP Input.dispatchKeyEvent on the webview target never reaches the embedded page
      // headless (mouse events do), so the frame-to-shell path is exercised with a synthetic
      // key event inside the frame: the content script turns it into a consolemessage.
      const dispatched = await app.evaluate(`(async () => {
        try {
          await window.__browser.active().executeScript({ code: "window.dispatchEvent(new KeyboardEvent('keydown', { key: 't', ctrlKey: true }))" });
          return true;
        } catch (error) {
          return String(error);
        }
      })()`);
      assert.equal(dispatched, true);
      const fromFrame = await waitFor(async () => (await app.evaluate("window.__browser.count()")) === before + 1, 10000);
      assert.equal(fromFrame, true, "a shortcut inside the frame reached the shell");
      // Ctrl+W, Ctrl+T and Ctrl+L are handled by the shell's own document listener.
      await app.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "w", ctrlKey: true }))`);
      const closed = await waitFor(async () => (await app.evaluate("window.__browser.count()")) === before, 10000);
      assert.equal(closed, true, "Ctrl+W closed the tab");
      await app.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "t", ctrlKey: true }))`);
      const opened = await waitFor(async () => (await app.evaluate("window.__browser.count()")) === before + 1, 10000);
      assert.equal(opened, true, "Ctrl+T opened a tab");
      await app.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "w", ctrlKey: true }))`);
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === before, 10000);
      await app.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "l", ctrlKey: true }))`);
      const focused = await waitFor(async () => (await app.evaluate("document.activeElement && document.activeElement.getAttribute('aria-label')")) === "Address", 5000);
      assert.equal(focused, true, "Ctrl+L focused the address field");
      t.diagnostic("the frame-to-shell path used a synthetic event because CDP key events do not cross into the guest headless");
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("downloads a controlled frame's attachment into its directory with a safe name", { timeout: 180000 }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-shell-download-"));
    const userDataDir = join(root, "profile");
    const downloads = join(root, "downloads");
    const body = "downloaded text";
    const page = createServer((req, res) => {
      if ((req.url ?? "").startsWith("/file")) {
        res.writeHead(200, {
          "content-type": "text/plain",
          "content-disposition": 'attachment; filename="../../evil.txt"',
        });
        res.end(body);
        return;
      }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><body><p>downloads</p></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const fileUrl = "http://127.0.0.1:" + String(bound.port) + "/file";
    const app = chromiumApp(userDataDir, downloads);
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      await app.evaluate("window.__downloads = []; window.__desktopPortListen((frame) => { if (frame && frame.kind === 'event' && frame.event === 'download') window.__downloads.push(frame.value); })");
      await app.evaluate("window.__shell.open('browser')");
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(fileUrl) + ")");
      const done = await waitFor(async () => {
        const states = await app.evaluate("window.__downloads.map((item) => item.state)");
        return Array.isArray(states) && states.includes("done");
      }, 30000);
      assert.equal(done, true, "the page received a done download event");
      assert.equal(existsSync(join(downloads, "evil.txt")), true, "the attachment is inside the downloads directory");
      assert.equal(readFileSync(join(downloads, "evil.txt"), "utf8"), body);
      assert.deepEqual(readdirSync(downloads), ["evil.txt"], "nothing else landed in the downloads directory");
      assert.deepEqual(readdirSync(root).sort(), ["downloads", "profile", "shell-origin"], "nothing landed outside the downloads directory but the recorded shell origin");
      const events = (await app.evaluate("window.__downloads")) as { id: string; url: string; file: string; state: string; received: number; total: number }[];
      const finished = events.filter((event) => event.state === "done");
      assert.equal(finished.length, 1);
      assert.equal(finished[0].url, fileUrl);
      assert.equal(finished[0].file, join(downloads, "evil.txt"));
      assert.equal(finished[0].received, body.length);
      assert.equal(finished[0].total, body.length);
      t.diagnostic("download events: " + JSON.stringify(events.map((event) => event.state)));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("blocks hosts from the blocklist but never the tab's own document", { timeout: 180000 }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-shell-blocklist-"));
    const userDataDir = join(root, "profile");
    const listFile = join(root, "blocklist.txt");
    writeFileSync(listFile, "# a test list\n0.0.0.0 ads.test.local # ads\n");
    const requests: { path: string; host: string }[] = [];
    let pagePort = 0;
    const page = createServer((req, res) => {
      const path = req.url ?? "";
      const host = String(req.headers.host ?? "").split(":")[0];
      requests.push({ path, host });
      if (path.startsWith("/page")) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(
          "<!doctype html><html><head><meta charset=\"utf-8\"><title>blocklist</title></head><body>" +
            "<img src=\"http://ads.test.local:" + String(pagePort) + "/pixel.png\">" +
            "<img src=\"http://ok.test.local:" + String(pagePort) + "/ok.png\">" +
            "</body></html>",
        );
        return;
      }
      res.writeHead(200, { "content-type": "image/png" });
      res.end("");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    pagePort = bound.port;
    const pageUrl = "http://ok.test.local:" + String(pagePort) + "/page";
    const directUrl = "http://ads.test.local:" + String(pagePort) + "/page";
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      blocklist: listFile,
      flags: ["--headless=new", "--no-proxy-server", "--host-resolver-rules=MAP *.test.local 127.0.0.1"],
      iwa: true,
    });
    new ServiceHost([shellService(app)]).register(app);
    const logs: string[] = [];
    app.onLog = (level, text) => {
      logs.push(level + " " + text);
    };
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      await app.evaluate("window.__shell.open('browser')");
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      const blocked = await ask(app, "blocklist", [0]);
      assert.equal(typeof blocked === "string" && blocked.includes("0.0.0.0 ads.test.local"), true, "the backend returns the list's text");

      await app.evaluate("window.__browser.openTab(" + JSON.stringify(pageUrl) + ")");
      const allowed = await waitFor(async () => requests.some((entry) => entry.path === "/ok.png" && entry.host === "ok.test.local"), 30000);
      assert.equal(allowed, true, "the allowed image was requested");
      const counted = await waitFor(async () => (await app.evaluate("window.__browser.blocked()")) === 1, 10000);
      assert.equal(counted, true, "the tab counted the blocked request");
      const logged = await waitFor(async () => logs.some((line) => line.startsWith("info browser: blocked on ")), 10000);
      assert.equal(logged, true, "the page logged the first blocked request");
      await delay(500);
      assert.equal(requests.some((entry) => entry.path === "/pixel.png" && entry.host === "ads.test.local"), false, "the blocked image never reached the server");

      // A blocked host typed into the address bar is still the tab's own document: only the
      // subresources it pulls in are refused.
      const before = requests.filter((entry) => entry.path === "/page" && entry.host === "ads.test.local").length;
      const configured = nextFrameReady(app);
      await app.evaluate("window.__browser.openTab('about:blank')");
      await waitFor(async () => (await app.evaluate("(() => { const frame = window.__browser.active(); return frame ? frame.src : ''; })()")) === "about:blank", 10000);
      await configured;
      await app.evaluate("window.__browser.navigate(" + JSON.stringify(directUrl) + ")");
      const directLoaded = await waitFor(async () => requests.filter((entry) => entry.path === "/page" && entry.host === "ads.test.local").length > before, 30000);
      assert.equal(directLoaded, true, "a blocked host's main document still loads");
      t.diagnostic("blocked requests counted in the tab: " + String(await app.evaluate("window.__browser.blocked()")));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(root, { recursive: true, force: true });
    }
  });

  // The pop-up opens and loads in its own tab (the backend logs it); whether it keeps its
  // opener is unconfirmed: headless, the click's pop-up with rel=opener stalled.
  it("applies filter list network, cosmetic and scriptlet rules", { timeout: 180000 }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-shell-filters-"));
    const userDataDir = join(root, "profile");
    const filtersFile = join(root, "filters.txt");
    writeFileSync(
      filtersFile,
      [
        "! a test list",
        "||ok.test.local*/ad.js",
        "ok.test.local##.ad-box",
        "ok.test.local##+js(json-prune, adPlacements playerAds)",
        "ok.test.local##+js(unmute, .ytp-unmute)",
      ].join("\n") + "\n",
    );
    const requests: { path: string; host: string }[] = [];
    let pagePort = 0;
    const page = createServer((req, res) => {
      const path = req.url ?? "";
      const host = String(req.headers.host ?? "").split(":")[0];
      requests.push({ path, host });
      if (path.startsWith("/page")) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(
          "<!doctype html><html><head><meta charset=\"utf-8\"><title>filters</title>" +
            "<script src=\"http://ok.test.local:" + String(pagePort) + "/ad.js\"></script>" +
            "</head><body><div class=\"ad-box\">ad</div><div id=\"ok\">ok</div>" +
            "<video muted id=\"v\"></video><button class=\"ytp-unmute\" onclick=\"document.documentElement.dataset.unmuted = String(Number(document.documentElement.dataset.unmuted || 0) + 1); this.style.display='none';\">Tap to unmute</button>" +
            "<script>const __v = document.getElementById('v'); Object.defineProperty(__v, 'paused', { get: () => false }); Object.defineProperty(__v, 'ended', { get: () => false }); Object.defineProperty(__v, 'readyState', { get: () => 4 }); Object.defineProperty(__v, 'currentTime', { get: () => 1 }); document.documentElement.dataset.pruned = JSON.stringify(JSON.parse('{\"adPlacements\":[1],\"playerAds\":[2],\"keep\":3}'));</script>" +
            "</body></html>",
        );
        return;
      }
      if (path.startsWith("/ad.js")) {
        res.writeHead(200, { "content-type": "text/javascript" });
        res.end("window.__adLoaded = true;");
        return;
      }
      res.writeHead(404);
      res.end("");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    pagePort = bound.port;
    const pageUrl = "http://ok.test.local:" + String(pagePort) + "/page";
    const app = new ChromiumApp({
      web,
      light: join(here, "..", "light", "packages", "light"),
      launcher,
      chromium: "/usr/bin/chromium",
      userDataDir,
      filters: filtersFile,
      flags: ["--headless=new", "--no-proxy-server", "--host-resolver-rules=MAP *.test.local 127.0.0.1"],
      iwa: true,
    });
    new ServiceHost([shellService(app)]).register(app);
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      await app.evaluate("window.__shell.open('browser')");
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      const scriptlets = await waitFor(async () => app.pageScripts.length > 0, 15000);
      assert.equal(scriptlets, true, "the page handed the backend its scriptlets");
      const served = await ask(app, "filters", [0]);
      assert.equal(typeof served === "string" && served.includes("ok.test.local##.ad-box"), true, "the backend serves the filter list text");

      await app.evaluate("window.__browser.openTab(" + JSON.stringify(pageUrl) + ")");
      const loaded = await waitFor(async () => requests.some((entry) => entry.path.startsWith("/page")), 30000);
      assert.equal(loaded, true, "the page loaded");
      await waitFor(async () => (await app.evaluate("(() => { const f = window.__browser.active(); return f ? f.src : ''; })()")) === pageUrl, 10000);
      const filtered = await waitFor(async () => Number(await app.evaluate("window.__browser.blocked()")) >= 1, 10000);
      assert.equal(filtered, true, "the network filter counted the blocked script");
      await delay(300);
      assert.equal(requests.some((entry) => entry.path === "/ad.js"), false, "the $script filter's URL never reached the server");
      const raw = await app.evaluate(`(async () => {
        const frame = window.__browser.active();
        if (!frame) return null;
        try {
          return await frame.executeScript({ code: "JSON.stringify({ pruned: document.documentElement.dataset.pruned, ad: getComputedStyle(document.querySelector('.ad-box')).display, ok: getComputedStyle(document.querySelector('#ok')).display, unmuted: document.documentElement.dataset.unmuted || '' })" });
        } catch (error) {
          return null;
        }
      })()`);
      const reported = typeof raw === "string" ? raw : Array.isArray(raw) && typeof raw[0] === "string" ? raw[0] : null;
      assert.ok(reported !== null, "the frame reported its styles and scriptlet result");
      const value = JSON.parse(reported) as { pruned: string; ad: string; ok: string; unmuted: string };
      assert.deepEqual(JSON.parse(value.pruned), { keep: 3 }, "the json-prune scriptlet removed the ad fields");
      assert.equal(value.ad, "none", "the cosmetic rule hid the ad element");
      assert.notEqual(value.ok, "none", "the cosmetic rule only hid its selector");
      const unmuted = await waitFor(async () => {
        const rawNow = await app.evaluate(`(async () => {
          const frame = window.__browser.active();
          if (!frame) return null;
          try {
            return await frame.executeScript({ code: "document.documentElement.dataset.unmuted || ''" });
          } catch (error) {
            return null;
          }
        })()`);
        return (typeof rawNow === "string" ? rawNow : Array.isArray(rawNow) && typeof rawNow[0] === "string" ? rawNow[0] : "") === "1";
      }, 3000);
      assert.equal(unmuted, true, "the unmute scriptlet clicked the visible Tap to unmute control once");
      t.diagnostic("filtered page: " + reported);
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(root, { recursive: true, force: true });
    }
  });

  // Headless Chromium never confirmed the pop-up's opener (e21573b7): to revisit with a real window,
  // on the phone or a desktop image, as the permission test below.
  it.skip("keeps a pop-up's opener through attach", { timeout: 180000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-popup-"));
    const requests: string[] = [];
    const page = createServer((req, res) => {
      const path = req.url ?? "";
      requests.push(path);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      if (path.startsWith("/popup")) {
        res.end("<!doctype html><html><body><script>opener.postMessage('hello from popup', '*');</script></body></html>");
        return;
      }
      res.end("<!doctype html><html><body><a href=\"/popup\" target=\"_blank\" rel=\"opener\">popup</a><script>window.__messages = []; addEventListener('message', (event) => { window.__messages.push(event.data); });</script></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const openerUrl = "http://127.0.0.1:" + String(bound.port) + "/opener";
    const app = chromiumApp(userDataDir);
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const logs: string[] = [];
    app.onLog = (level, text) => {
      logs.push(level + " " + text);
    };
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      const webviews = collectWebviews(app);
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(openerUrl) + ")");
      const reached = await waitFor(async () => requests.some((path) => path.startsWith("/opener")), 30000);
      assert.equal(reached, true, "the opener page reached the test server");
      const seen = await waitFor(async () => webviews.length > 0, 10000);
      assert.equal(seen, true, "the opener's webview target attached");
      const before = (await app.evaluate("window.__browser.count()")) as number;
      assert.equal(typeof before, "number");
      const session = webviews[0];
      const rect = (await evalOn(cdp, session, "(() => { const link = document.querySelector('a'); const box = link.getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2 }; })()")) as { x: number; y: number };
      assert.equal(typeof rect.x, "number");
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: rect.x, y: rect.y }, session);
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: rect.x, y: rect.y, button: "left", clickCount: 1 }, session);
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: rect.x, y: rect.y, button: "left", clickCount: 1 }, session);
      const grew = await waitFor(async () => (await app.evaluate("window.__browser.count()")) === before + 1, 20000);
      assert.equal(grew, true, "the pop-up made a new tab");
      const heard = await waitFor(async () => {
        const value = await evalOn(cdp, session, "JSON.stringify(window.__messages)");
        return typeof value === "string" && value.includes("hello from popup");
      }, 20000);
      assert.equal(heard, true, "the opener received the pop-up's message");
      const messages = await evalOn(cdp, session, "JSON.stringify(window.__messages)");
      t.diagnostic("opener messages: " + String(messages));
      t.diagnostic("attach warnings: " + (logs.filter((line) => line.includes("new window")).join("; ") || "none"));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it("catches a pinned site's notification and ignores a host the page did not name", { timeout: 180000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-notify-"));
    const body = "<!doctype html><html><body><script>window.__perm = ''; try { new Notification('Mãe', { body: 'Chegou bem?', tag: 'chat' }); } catch (error) { window.__noteError = String(error); } navigator.permissions.query({ name: 'notifications' }).then((status) => { window.__perm = status.state; });</script></body></html>";
    const requests: string[] = [];
    const page = createServer((req, res) => {
      requests.push(req.url ?? "");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(body);
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const port = String(bound.port);
    const app = chromiumApp(userDataDir);
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      await app.evaluate("window.__shell.open('browser')");
      await waitFor(async () => (await app.evaluate("window.__browser.count()")) === 1, 10000);
      // The event reaches the page, not the backend's own listeners.
      await app.evaluate("window.__sites = []; window.__desktopPortListen((frame) => { if (frame && frame.kind === 'event' && frame.event === 'siteNotification') window.__sites.push(frame.value); })");
      // Only 127.0.0.1 may notify; localhost is a different host and keeps its real Notification.
      app.setNotifyHosts(["127.0.0.1"]);
      app.setFrameLayers([{
        name: "notifications",
        code: `(() => {
          if (location.hostname !== "127.0.0.1") return;
          if (window.__carlosNotifyInstalled) return;
          window.__carlosNotifyInstalled = true;
          const send = (data) => {
            try { if (typeof window.__carlosNotify === "function") window.__carlosNotify(JSON.stringify(data)); } catch (error) {}
          };
          class CarlosNotification {
            static get permission() { return "granted"; }
            static requestPermission(callback) { if (typeof callback === "function") callback("granted"); return Promise.resolve("granted"); }
            constructor(title, options) {
              const o = options !== null && typeof options === "object" ? options : {};
              this.title = typeof title === "string" ? title : "";
              this.body = typeof o.body === "string" ? o.body : "";
              this.tag = typeof o.tag === "string" ? o.tag : "";
              send({ title: this.title, body: this.body, tag: this.tag });
            }
          }
          try { window.Notification = CarlosNotification; } catch (error) {}
          const permissions = navigator.permissions;
          if (permissions !== null && typeof permissions === "object" && typeof permissions.query === "function") {
            const original = permissions.query.bind(permissions);
            permissions.query = function (descriptor) {
              if (descriptor !== null && typeof descriptor === "object" && descriptor.name === "notifications") {
                return Promise.resolve({ state: "granted", onchange: null, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } });
              }
              return original(descriptor);
            };
          }
        })();`,
      }]);
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      await app.evaluate("window.__browser.openTab(" + JSON.stringify("http://localhost:" + port + "/other") + ")");
      const other = await waitFor(async () => requests.some((path) => path.startsWith("/other")), 20000);
      assert.equal(other, true, "the other host's page loaded");
      await delay(1000);
      assert.equal(await app.evaluate("window.__sites.length"), 0, "a host not in the list sent nothing");
      await app.evaluate("window.__browser.openTab(" + JSON.stringify("http://127.0.0.1:" + port + "/pinned") + ")");
      const reachedPath = await waitFor(async () => requests.some((path) => path.startsWith("/pinned")), 20000);
      assert.equal(reachedPath, true, "the pinned host's page loaded");
      const reached = await waitFor(async () => ((await app.evaluate("window.__sites.length")) as number) > 0, 20000);
      assert.equal(reached, true, "the pinned host's notification reached the page");
      const event = (await app.evaluate("window.__sites[0]")) as Record<string, unknown>;
      assert.equal(event["origin"], "http://127.0.0.1:" + port);
      assert.equal(event["title"], "Mãe");
      assert.equal(event["body"], "Chegou bem?");
      assert.equal(event["tag"], "chat");
      // The shim answers the site's permission check too.
      const allowed = [...app.webviewSessions].pop();
      assert.ok(typeof allowed === "string");
      const permitted = await waitFor(async () => (await evalOn(cdp, allowed, "window.__perm")) === "granted", 10000);
      assert.equal(permitted, true, "the pinned host sees notifications granted");
      t.diagnostic("notification: " + JSON.stringify({ origin: event["origin"], title: event["title"], body: event["body"], tag: event["tag"] }));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  // permissionrequest never fired headless, for geolocation or for the microphone: Chromium
  // answered the frame itself. To revisit in the image, where a real window asks.
  it.skip("denies permission requests by default", { timeout: 180000 }, async (t) => {
    const userDataDir = mkdtempSync(join(tmpdir(), "carlos-shell-geo-"));
    const requests: string[] = [];
    const page = createServer((req, res) => {
      requests.push(req.url ?? "");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><body><script>window.__geo = -1; navigator.mediaDevices.getUserMedia({ audio: true }).then(() => { window.__geo = 0; }, (error) => { window.__geo = error.name === 'NotAllowedError' ? 1 : 2; });</script></body></html>");
    });
    await new Promise<void>((resolve) => page.listen(0, "127.0.0.1", resolve));
    const bound = page.address();
    assert.ok(bound !== null && typeof bound !== "string");
    const geoUrl = "http://127.0.0.1:" + String(bound.port) + "/geo";
    const app = chromiumApp(userDataDir);
    app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
    const logs: string[] = [];
    app.onLog = (level, text) => {
      logs.push(level + " " + text);
    };
    const ready = readyPromise(app);
    await serveModelsOn(app);
    app.start();
    try {
      await withTimeout(ready, 90000, "IWA page ready");
      const up = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
      assert.equal(up, true, "the browser app is up");
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      const webviews = collectWebviews(app);
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(geoUrl) + ")");
      const reached = await waitFor(async () => requests.some((path) => path.startsWith("/geo")), 30000);
      assert.equal(reached, true, "the geolocation page reached the test server");
      const seen = await waitFor(async () => webviews.length > 0, 10000);
      assert.equal(seen, true, "the page's webview target attached");
      const session = webviews[0];
      const denied = await waitFor(async () => (await evalOn(cdp, session, "window.__geo")) === 1, 20000);
      const code = await evalOn(cdp, session, "window.__geo");
      assert.equal(denied, true, "the page saw PERMISSION_DENIED");
      assert.equal(code, 1);
      const logged = await waitFor(async () => logs.some((line) => line.startsWith("info permission denied media ")), 10000);
      assert.equal(logged, true, "the backend logged the denial");
      t.diagnostic("geolocation error code: " + String(code));
      t.diagnostic("denial log: " + (logs.find((line) => line.startsWith("info permission denied media ")) ?? "none"));
    } finally {
      app.quit();
      await delay(1000);
      if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
      page.close();
      rmSync(userDataDir, { recursive: true, force: true });
    }
  });

});
