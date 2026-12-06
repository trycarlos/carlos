/**
 * @file The access shim and the frame permissions in a real Chromium: a controlled frame in the
 * shell page asks through the shim, a page-side relay (an isolated-world content script) forwards
 * the ask, the test answers as the page would, and the frame's media `permissionrequest` is allowed
 * only after the test allowed. Also the backend's `framePermission` over CDP for geolocation.
 *
 * Run: cd /home/alanleal/Projects/lightos/shell && node --test test/access.e2e.test.ts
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
import { ChromiumApp, FRAME_READY } from "../src/app.ts";
import { Store, storeService } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const launcher = "/tmp/chromium-launch-access";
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

interface ProbePage {
  port: number;
  close: () => Promise<void>;
}

const serveProbe = (): Promise<ProbePage> =>
  new Promise((resolve, reject) => {
    const server = createServer((_request, response) => {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end("<!doctype html><title>access-probe</title><p>probe</p>");
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({
        port,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });

const INSTALL = `(() => {
  if (window.__accessTest) return "already";
  const state = { events: [], mediaMode: "deny", frame: null, loaded: false };
  window.__accessTest = state;
  state.make = (partition, src) => {
    const old = state.frame;
    if (old) old.remove();
    state.events = [];
    state.loaded = false;
    state.mediaMode = "deny";
    const frame = document.createElement("controlledframe");
    frame.setAttribute("partition", partition);
    frame.style.width = "200px";
    frame.style.height = "150px";
    frame.addEventListener("permissionrequest", (event) => {
      const req = event.request ?? (event.permissionRequest && event.permissionRequest.request) ?? null;
      state.events.push({
        type: event.type,
        permission: typeof event.permission === "string" ? event.permission : null,
        url: req && typeof req.url === "string" ? req.url : typeof event.url === "string" ? event.url : "",
      });
      try {
        if (state.mediaMode === "allow" && req && typeof req.allow === "function") req.allow();
        else if (req && typeof req.deny === "function") req.deny();
      } catch (error) {}
    });
    frame.addEventListener("loadstop", () => { state.loaded = true; });
    frame.setAttribute("src", "about:blank");
    document.body.appendChild(frame);
    state.frame = frame;
    if (src) state.go(src);
    return true;
  };
  state.go = (src) => { state.loaded = false; state.frame.setAttribute("src", src); return true; };
  state.exec = (code) => state.frame.executeScript({ code });
  state.reset = (mode) => { state.events = []; state.mediaMode = mode; return true; };
  return "made";
})()`;

const RELAY = `(() => {
  if (window.__carlosAccessRelay) return "already";
  window.__carlosAccessRelay = true;
  window.addEventListener("carlos-access", (event) => {
    try {
      const text = typeof event.detail === "string" ? event.detail : String(event.detail);
      console.log("CARLOS-ACCESS:" + text);
    } catch (error) {}
  });
  return "relayed";
})()`;

const GUM = (constraints: string): string => `(async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(${constraints});
    const tracks = stream.getTracks().map((track) => ({ kind: track.kind, label: track.label, readyState: track.readyState }));
    return JSON.stringify({ ok: true, tracks });
  } catch (error) {
    return JSON.stringify({ ok: false, name: error && error.name, message: error && error.message });
  }
})()`;

const FORGED_GUM = `(() => {
  if (!window.__forgedAnswer) {
    window.__forgedAnswer = true;
    window.addEventListener("carlos-access", (event) => {
      try {
        const detail = JSON.parse(event.detail);
        window.dispatchEvent(new CustomEvent("carlos-access-answer", { detail: JSON.stringify({ id: detail.id, allowed: true }) }));
      } catch (error) {}
    });
  }
  return navigator.mediaDevices.getUserMedia({ audio: true }).then(
    (stream) => JSON.stringify({ ok: true, tracks: stream.getTracks().map((track) => track.kind) }),
    (error) => JSON.stringify({ ok: false, name: error && error.name, message: error && error.message }),
  );
})()`;

const GEO = `(async () => {
  const answer = await new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ ok: true, latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }),
      (error) => resolve({ ok: false, code: error.code, message: error.message }),
      { timeout: 4000, maximumAge: 0 });
  });
  return JSON.stringify(answer);
})()`;

interface StartOptions {
  web: string;
  root: string;
}

const startApp = async (options: StartOptions): Promise<{ app: ChromiumApp; store: Store; served: { dispose: () => Promise<void> } }> => {
  const app = new ChromiumApp({
    web: options.web,
    light: join(here, "..", "light", "packages", "light"),
    launcher,
    chromium,
    userDataDir: join(options.root, "profile"),
    flags: ["--headless=new", "--no-proxy-server", "--use-fake-device-for-media-stream"],
    iwa: true,
  });
  app.handle("systemInfo", () => Promise.resolve({ hostname: "access", uptime: 0, kernel: "test" }));
  const store = new Store({ dir: join(options.root, "state"), cache: join(options.root, "catalogue.json") });
  new ServiceHost([storeService(store)]).register(app);
  const served = await serveModelsOn(app);
  await served.store.add("setting", { id: "device", onboarded: true, booted: true });
  await store.open();
  let ready: () => void = () => undefined;
  const connected = new Promise<void>((resolve) => { ready = resolve; });
  app.onConnect = () => ready();
  app.start();
  await connected;
  return { app, store, served };
};

const stopApp = async (app: ChromiumApp, served: { dispose: () => Promise<void> }): Promise<void> => {
  app.quit();
  await delay(1000);
  if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
  await served.dispose();
};

interface TargetInfo {
  targetId: string;
  url: string;
  title: string;
  type: string;
  browserContextId?: string;
}

const targets = async (app: ChromiumApp): Promise<TargetInfo[]> => {
  const cdp = app.cdp;
  if (cdp === null) return [];
  const listed = await cdp.send("Target.getTargets");
  const infos = Array.isArray(listed["targetInfos"]) ? (listed["targetInfos"] as unknown[]) : [];
  const out: TargetInfo[] = [];
  for (const entry of infos) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const record = entry as Record<string, unknown>;
    if (typeof record["targetId"] !== "string" || typeof record["url"] !== "string") continue;
    out.push({
      targetId: record["targetId"],
      url: record["url"],
      title: typeof record["title"] === "string" ? record["title"] : "",
      type: typeof record["type"] === "string" ? record["type"] : "",
      browserContextId: typeof record["browserContextId"] === "string" ? record["browserContextId"] : undefined,
    });
  }
  return out;
};

const frameTarget = async (app: ChromiumApp, origin: string): Promise<TargetInfo | null> => {
  const found = (await targets(app)).filter((one) => one.url.startsWith(origin));
  return found.at(-1) ?? null;
};

const attachTarget = async (app: ChromiumApp, targetId: string): Promise<string | null> => {
  const cdp = app.cdp;
  if (cdp === null) return null;
  try {
    const attached = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    return typeof attached["sessionId"] === "string" ? attached["sessionId"] : null;
  } catch {
    return null;
  }
};

const frameTreeId = (tree: Record<string, unknown>): string | null => {
  const frameTree = tree["frameTree"];
  if (typeof frameTree !== "object" || frameTree === null || Array.isArray(frameTree)) return null;
  const frame = (frameTree as Record<string, unknown>)["frame"];
  if (typeof frame !== "object" || frame === null || Array.isArray(frame)) return null;
  const id = (frame as Record<string, unknown>)["id"];
  return typeof id === "string" ? id : null;
};

/** A frame's executeScript answer, which may be the string or an array holding it. */
const scriptResult = (raw: unknown): Record<string, unknown> | null => {
  let text: string | null = null;
  if (typeof raw === "string") text = raw;
  else if (Array.isArray(raw) && typeof raw[0] === "string") text = raw[0];
  if (text === null || !text.startsWith("{")) return null;
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
};

interface AccessLine {
  session: string | undefined;
  detail: string;
}

/** Run an expression in a frame's main world (executeScript is its own world). */
const mainEval = async (cdp: NonNullable<ChromiumApp["cdp"]>, session: string, expression: string): Promise<unknown> => {
  const answer = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, session);
  const result = answer["result"];
  if (typeof result === "object" && result !== null && !Array.isArray(result)) return (result as Record<string, unknown>)["value"];
  return undefined;
};

const answer = async (app: ChromiumApp, id: string, allowed: boolean): Promise<void> => {
  const payload = JSON.stringify(JSON.stringify({ id, allowed }));
  const code = `window.dispatchEvent(new CustomEvent("carlos-access-answer", { detail: ${payload} }))`;
  await app.evaluate(`window.__accessTest.exec(${JSON.stringify(code)})`);
};

const asked = async (lines: AccessLine[], ms: number): Promise<Record<string, unknown> | null> => {
  let found: Record<string, unknown> | null = null;
  await waitFor(async () => {
    for (const line of lines) {
      try {
        const detail = JSON.parse(line.detail) as Record<string, unknown>;
        if (Array.isArray(detail["want"])) {
          found = detail;
          return true;
        }
      } catch {
        // Not one of ours.
      }
    }
    return false;
  }, ms);
  return found;
};

const stopped = async (lines: AccessLine[], stoppedName: string, ms: number): Promise<boolean> =>
  waitFor(async () => {
    for (const line of lines) {
      try {
        const detail = JSON.parse(line.detail) as Record<string, unknown>;
        if (detail["stopped"] === stoppedName) return true;
      } catch {
        // Not one of ours.
      }
    }
    return false;
  }, ms);

describe("frame access", () => {
  before(() => {
    if (!existsSync(chromium)) return;
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../pkgs/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("asks through the shim, enforces media in Chromium, and sets location over CDP", { timeout: 180000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-access-"));
    const page = await serveProbe();
    const origin = "http://127.0.0.1:" + String(page.port);
    let started: Awaited<ReturnType<typeof startApp>> | null = null;
    try {
      started = await startApp({ web: pageDir(), root });
      const { app } = started;
      const ready = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000);
      assert.equal(ready, true, "the page is up");
      await app.evaluate(INSTALL);
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      const lines: AccessLine[] = [];
      let configured = false;
      cdp.on("Runtime.consoleAPICalled", (params, from) => {
        const args = params["args"];
        if (!Array.isArray(args) || args.length === 0) return;
        const first = args[0];
        if (typeof first !== "object" || first === null) return;
        const value = (first as Record<string, unknown>)["value"];
        if (typeof value === "string" && value.startsWith("CARLOS-ACCESS:")) lines.push({ session: from, detail: value.slice("CARLOS-ACCESS:".length) });
        if (params["type"] === "debug" && value === FRAME_READY) configured = true;
      });

      // Start on about:blank and wait until the backend has configured the paused target, as the
      // page does with a tab, so the shim is registered before the probe page runs.
      await app.evaluate('window.__accessTest.make("persist:access-one")');
      assert.equal(await waitFor(async () => configured, 40000), true, "the frame was configured");
      await app.evaluate(`window.__accessTest.go(${JSON.stringify(origin)})`);
      const loaded = await waitFor(async () => (await frameTarget(app, origin)) !== null, 20000);
      assert.equal(loaded, true, "the controlled frame loaded");
      await delay(1500);
      const target = await frameTarget(app, origin);
      assert.ok(target !== null, "the frame has a target");
      const context = target.browserContextId;
      assert.equal(typeof context, "string", "the frame lives in a browser context");
      const frameSession = await attachTarget(app, target.targetId);
      assert.ok(frameSession !== null, "the frame target attached");
      await cdp.send("Runtime.enable", {}, frameSession);
      const tree = await cdp.send("Page.getFrameTree", {}, frameSession);
      const frameId = frameTreeId(tree);
      assert.ok(frameId !== null, "the frame's id");
      const world = await cdp.send("Page.createIsolatedWorld", { frameId, worldName: "carlos-access-relay" }, frameSession);
      const contextId = world["executionContextId"];
      assert.equal(typeof contextId, "number", "the relay's isolated world");
      await cdp.send("Runtime.evaluate", { expression: RELAY, contextId }, frameSession);
      t.diagnostic("frame context: " + String(context) + " target type: " + target.type);
      const shimReady = await waitFor(async () => (await mainEval(cdp, frameSession, "!!window.__carlosAccessInstalled")) === true, 30000);
      assert.equal(shimReady, true, "the access shim is installed in the frame");

      // (a) allowed media: the shim asks for the microphone, the test allows, Chromium allows.
      lines.length = 0;
      await app.evaluate('window.__accessTest.reset("deny")');
      const audioPromise = mainEval(cdp, frameSession, GUM("{ audio: true }"));
      const audioAsk = await asked(lines, 10000);
      assert.ok(audioAsk !== null, "the shim asked for the microphone");
      assert.deepEqual(audioAsk["want"], ["microphone"]);
      await app.evaluate('window.__accessTest.mediaMode = "allow"');
      await answer(app, String(audioAsk["id"]), true);
      const audio = scriptResult(await audioPromise);
      assert.equal(audio?.["ok"], true, "allowed getUserMedia resolved");
      const tracks = Array.isArray(audio?.["tracks"]) ? (audio?.["tracks"] as Array<Record<string, unknown>>) : [];
      assert.equal(tracks[0]?.["kind"], "audio");
      assert.equal(tracks[0]?.["readyState"], "live");

      // (b) refused media: the test refuses, the original is never called, no event fires.
      lines.length = 0;
      await app.evaluate('window.__accessTest.reset("deny")');
      const refusedPromise = mainEval(cdp, frameSession, GUM("{ audio: true }"));
      const refusedAsk = await asked(lines, 10000);
      assert.ok(refusedAsk !== null);
      await answer(app, String(refusedAsk["id"]), false);
      const refused = scriptResult(await refusedPromise);
      assert.equal(refused?.["ok"], false);
      assert.equal(refused?.["name"], "NotAllowedError");
      const refusedEvents = await app.evaluate("window.__accessTest.events");
      assert.equal(Array.isArray(refusedEvents) ? refusedEvents.length : -1, 0, "no permission request was made");

      // (c) a site forging the answer still meets Chromium's refused permission request.
      lines.length = 0;
      await app.evaluate('window.__accessTest.reset("deny")');
      const forged = scriptResult(await mainEval(cdp, frameSession, FORGED_GUM));
      assert.equal(forged?.["ok"], false, "the forged answer did not grant the camera");
      assert.equal(forged?.["name"], "NotAllowedError");
      const forgedEvents = await app.evaluate("window.__accessTest.events");
      const forgedList = Array.isArray(forgedEvents) ? (forgedEvents as Array<Record<string, unknown>>) : [];
      assert.equal(forgedList.length, 1, "the media request fired and was denied");
      assert.equal(forgedList[0]?.["permission"], "media");

      // (d) location: framePermission(granted) with a position override succeeds through the shim.
      const known = await waitFor(async () => app.deniedContexts.has(String(context)), 5000);
      assert.equal(known, true, "the frame's context is known to the backend");
      await cdp.send("Emulation.setGeolocationOverride", { latitude: 1.25, longitude: 2.5, accuracy: 5 }, frameSession);
      await app.framePermission(origin, "location", "granted");
      lines.length = 0;
      const locatedPromise = mainEval(cdp, frameSession, GEO);
      const locatedAsk = await asked(lines, 10000);
      assert.ok(locatedAsk !== null, "the shim asked for the location");
      assert.deepEqual(locatedAsk["want"], ["location"]);
      await answer(app, String(locatedAsk["id"]), true);
      const located = scriptResult(await locatedPromise);
      assert.equal(located?.["ok"], true, "granted location succeeded");
      assert.equal(located?.["latitude"], 1.25);
      assert.equal(located?.["longitude"], 2.5);
      assert.equal(await stopped(lines, "location", 5000), true, "the shim reported the location use ended");

      // Denied again: the shim asks and is allowed, but Chromium refuses the position.
      await app.framePermission(origin, "location", "denied");
      lines.length = 0;
      const deniedPromise = mainEval(cdp, frameSession, GEO);
      const deniedAsk = await asked(lines, 10000);
      assert.ok(deniedAsk !== null);
      await answer(app, String(deniedAsk["id"]), true);
      const denied = scriptResult(await deniedPromise);
      assert.equal(denied?.["ok"], false, "denied location failed");
      assert.equal(denied?.["code"], 1);
    } finally {
      if (started !== null) await stopApp(started.app, started.served);
      await page.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
