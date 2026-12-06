/**
 * @file Spike, not a test of the product: how a <controlledframe> in the carlOS IWA can be granted
 * or refused camera, microphone, geolocation, notifications and clipboard. It starts the real
 * ChromiumApp, creates controlled frames of its own in the page, calls the web APIs inside them and
 * records what the frame's permissionrequest event says, what the page can allow or deny, and what
 * CDP Browser.setPermission does. Findings: spike-permissions.md beside this file.
 *
 * Run: cd /home/alanleal/Projects/lightos/shell && node --test test/spike-permissions.e2e.test.ts
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
const launcher = "/tmp/chromium-launch-spike-permissions";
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

/** A bare page on 127.0.0.1 (a secure context) plus a second path for a second partition. */
const serveProbe = (): Promise<ProbePage> =>
  new Promise((resolve, reject) => {
    const server = createServer((_request, response) => {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end("<!doctype html><title>spike-probe</title><p>spike</p>");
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

/** The page-side helpers: make a frame, record events, call executeScript, answer records. */
const INSTALL = `(() => {
  if (window.__spike) return "already";
  const state = { events: [], mode: "deny", frame: null, loaded: false, lastError: "", pending: null, raw: [] };
  window.__spike = state;
  state.record = (event) => {
    const req = event.request ?? (event.permissionRequest && event.permissionRequest.request) ?? null;
    const nested = event.permissionRequest ?? null;
    const safe = (value) => { try { return JSON.stringify(value); } catch { return null; } };
    const rec = {
      type: event.type,
      keys: Object.keys(event),
      permission: typeof event.permission === "string" ? event.permission : null,
      hasRequest: !!req,
      requestKeys: req ? Object.keys(req) : null,
      allow: !!(req && typeof req.allow === "function"),
      deny: !!(req && typeof req.deny === "function"),
      cancel: !!(req && typeof req.cancel === "function"),
      url: req && typeof req.url === "string" ? req.url : null,
      requestPermission: req && typeof req.permission === "string" ? req.permission : null,
      nestedKeys: nested ? Object.keys(nested) : null,
      detail: safe(event),
      requestDetail: safe(req),
      nestedDetail: safe(nested),
    };
    state.events.push(rec);
    state.pending = req;
    try {
      if (state.mode === "allow" && req && typeof req.allow === "function") req.allow();
      else if (state.mode === "deny" && req && typeof req.deny === "function") req.deny();
      else if (state.mode === "deny" && req && typeof req.cancel === "function") req.cancel();
    } catch (error) { state.lastError = String(error); }
  };
  state.make = (partition, src, allow) => {
    const old = state.frame;
    if (old) old.remove();
    state.events = [];
    state.loaded = false;
    const frame = document.createElement("controlledframe");
    frame.setAttribute("partition", partition);
    if (allow) frame.setAttribute("allow", allow);
    frame.style.width = "200px";
    frame.style.height = "150px";
    frame.addEventListener("permissionrequest", (event) => state.record(event));
    frame.addEventListener("loadstop", () => { state.loaded = true; });
    frame.setAttribute("src", src);
    document.body.appendChild(frame);
    state.frame = frame;
    const proto = Object.getPrototypeOf(frame);
    state.methods = proto ? Object.getOwnPropertyNames(proto) : [];
    return state.methods;
  };
  state.reset = (mode) => { state.events = []; state.mode = mode; state.pending = null; state.lastError = ""; return true; };
  state.exec = (code) => state.frame.executeScript({ code });
  window.__spike_last = "";
  return "made";
})()`;

const PROBE_PREFIX = "SPIKE:";

const probeCode = (body: string): string => `(async () => {
  let result;
  try { result = { ok: true, value: await (async () => { ${body} })() }; }
  catch (error) { result = { ok: false, name: error && error.name, message: error && error.message }; }
  const text = JSON.stringify(result);
  document.title = ${JSON.stringify(PROBE_PREFIX)} + text;
  return text;
})()`;

const GUMM = (constraints: string): string =>
  probeCode(`const stream = await navigator.mediaDevices.getUserMedia(${constraints});
    const tracks = stream.getTracks().map((track) => ({ kind: track.kind, label: track.label, readyState: track.readyState }));
    window.__spikeStream = stream;
    return tracks;`);

const START_GUM = `(() => {
  navigator.mediaDevices.getUserMedia({ video: true }).then(
    (stream) => { document.title = ${JSON.stringify(PROBE_PREFIX)} + JSON.stringify({ ok: true, tracks: stream.getTracks().map((track) => track.kind) }); },
    (error) => { document.title = ${JSON.stringify(PROBE_PREFIX)} + JSON.stringify({ ok: false, name: error && error.name, message: error && error.message }); });
  window.__spikeStream2 = true;
  return "started";
})()`;

const GEO = probeCode(`const answer = await new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ ok: true, latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }),
      (error) => resolve({ ok: false, code: error.code, message: error.message }),
      { timeout: 4000, maximumAge: 0 });
  });
  return answer;`);

const NOTIFICATION = probeCode(`const available = typeof Notification !== "undefined";
  if (!available) return { available: false };
  const permission = await Notification.requestPermission();
  let constructed = null;
  try { const made = new Notification("spike notification"); constructed = made && typeof made === "object"; }
  catch (error) { constructed = "threw: " + String(error && error.name) + " " + String(error && error.message); }
  return { available: true, permission, constructed };`);

const CLIP_READ = probeCode(`if (!navigator.clipboard) return { clipboard: false };
  const text = await navigator.clipboard.readText();
  return { clipboard: true, text };`);

const CLIP_WRITE = probeCode(`if (!navigator.clipboard) return { clipboard: false };
  await navigator.clipboard.writeText("spike-clip");
  return { clipboard: true, wrote: "spike-clip" };`);

const QUERY = (name: string): string =>
  probeCode(`const status = await navigator.permissions.query({ name: ${JSON.stringify(name)} });
    return { state: status.state };`);

interface StartOptions {
  web: string;
  root: string;
  extraFlags?: string[];
}

const startApp = async (options: StartOptions): Promise<{ app: ChromiumApp; store: Store; served: { dispose: () => Promise<void> } }> => {
  const app = new ChromiumApp({
    web: options.web,
    light: join(here, "..", "light", "packages", "light"),
    launcher,
    chromium,
    userDataDir: join(options.root, "profile"),
    flags: ["--headless=new", "--no-proxy-server", "--use-fake-device-for-media-stream", ...(options.extraFlags ?? [])],
    iwa: true,
  });
  app.handle("systemInfo", () => Promise.resolve({ hostname: "spike-permissions", uptime: 0, kernel: "test" }));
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
      browserContextId: typeof record["browserContextId"] === "string" ? record["browserContextId"] : undefined,
    });
  }
  return out;
};

const frameTarget = async (app: ChromiumApp, origin: string): Promise<TargetInfo | null> => {
  const found = (await targets(app)).filter((one) => one.url.startsWith(origin));
  return found.at(-1) ?? null;
};

/** Attach to a frame's target for Emulation/Page calls; answer its session id. */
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

/** The frame's answer, from executeScript or from the title it wrote. */
const resultOf = async (app: ChromiumApp, origin: string, value: unknown, timeoutMs = 8000): Promise<Record<string, unknown> | null> => {
  const fromValue = (raw: unknown): Record<string, unknown> | null => {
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
  const direct = fromValue(value);
  if (direct !== null) return direct;
  let found: Record<string, unknown> | null = null;
  await waitFor(async () => {
    const target = await frameTarget(app, origin);
    if (target === null) return false;
    const at = target.title.indexOf(PROBE_PREFIX);
    if (at < 0) return false;
    found = fromValue(target.title.slice(at + PROBE_PREFIX.length));
    return found !== null;
  }, timeoutMs);
  return found;
};

/** Reset the frame's event list and mode, run the probe, and answer its events and its result. */
const probe = async (
  app: ChromiumApp,
  origin: string,
  mode: string,
  code: string,
): Promise<{ result: Record<string, unknown> | null; events: Array<Record<string, unknown>> }> => {
  await app.evaluate(`window.__spike.reset(${JSON.stringify(mode)})`);
  const raw = await app.evaluate(`window.__spike.exec(${JSON.stringify(code)})`);
  await delay(300);
  const result = await resultOf(app, origin, raw);
  const events = (await app.evaluate("window.__spike.events")) as Array<Record<string, unknown>>;
  return { result, events };
};

const short = (value: unknown): string => {
  const text = JSON.stringify(value);
  return text !== undefined && text.length > 1400 ? text.slice(0, 1400) + "…" : String(text);
};

const line = (label: string, value: unknown): string => label + ": " + short(value);

describe("spike: permissions in a controlled frame", () => {
  before(() => {
    if (!existsSync(chromium)) return;
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../pkgs/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("the normal IWA, then without its denials, then CDP grants", { timeout: 170000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-spike-permissions-"));
    const page = await serveProbe();
    const origin = "http://127.0.0.1:" + String(page.port);
    let started: Awaited<ReturnType<typeof startApp>> | null = null;
    try {
      started = await startApp({ web: pageDir(), root });
      const { app } = started;
      const ready = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000);
      assert.equal(ready, true, "the page is up");
      await app.evaluate(INSTALL);
      const iwaOrigin = (await app.evaluate("location.origin")) as string;
      t.diagnostic("IWA origin: " + iwaOrigin);

      const methods = await app.evaluate(`window.__spike.make("persist:spike-one", ${JSON.stringify(origin)})`);
      const loaded = await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      assert.equal(loaded, true, "the controlled frame loaded the probe page");
      t.diagnostic("controlledframe prototype methods: " + short(methods));
      await delay(2500);
      const firstTarget = await frameTarget(app, origin);
      t.diagnostic("frame target: " + short(firstTarget));
      const context = firstTarget?.browserContextId;
      const frameSession = firstTarget !== null ? await attachTarget(app, firstTarget.targetId) : null;
      if (frameSession !== null) {
        try {
          await app.cdp?.send("Emulation.setGeolocationOverride", { latitude: 1.25, longitude: 2.5, accuracy: 5 }, frameSession);
          await app.cdp?.send("Page.bringToFront", {}, frameSession);
        } catch (error) {
          t.diagnostic("frame emulation: " + String(error));
        }
      }
      const iwaContext = (await targets(app)).find((one) => one.url.startsWith("isolated-app://"))?.browserContextId;
      t.diagnostic("frame context: " + String(context) + " IWA context: " + String(iwaContext));

      // ── 1. carlOS's startup and per-context denials are in place ───────────────────────────
      t.diagnostic("=== 1. with carlOS's denials in place ===");
      const APIs: Array<[string, string]> = [
        ["gum-audio", GUMM("{ audio: true }")],
        ["gum-video", GUMM("{ video: true }")],
        ["geolocation", GEO],
        ["notification", NOTIFICATION],
        ["clipboard-read", CLIP_READ],
        ["clipboard-write", CLIP_WRITE],
        ["query-camera", QUERY("camera")],
        ["query-microphone", QUERY("microphone")],
        ["query-geolocation", QUERY("geolocation")],
        ["query-notifications", QUERY("notifications")],
        ["query-clipboard-read", QUERY("clipboard-read")],
      ];
      for (const [name, code] of APIs) {
        const { result, events } = await probe(app, origin, "deny", code);
        t.diagnostic(line(name, { result, events }));
      }

      // ── 2. the same without the denials ────────────────────────────────────────────────────
      t.diagnostic("=== 2. after Browser.resetPermissions ===");
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      try {
        await cdp.send("Browser.resetPermissions", {});
      } catch (error) {
        t.diagnostic("resetPermissions (default): " + String(error));
      }
      if (context !== undefined) {
        try {
          await cdp.send("Browser.resetPermissions", { browserContextId: context });
        } catch (error) {
          t.diagnostic("resetPermissions (context): " + String(error));
        }
      }
      for (const [name, code] of APIs) {
        const { result, events } = await probe(app, origin, "deny", code);
        t.diagnostic(line(name, { result, events }));
      }

      // ── 3. allow media from the event, then with the IWA itself granted ───────────────────
      t.diagnostic("=== 3. event.request.allow() for media ===");
      for (const [name, code] of [["gum-audio-allow", GUMM("{ audio: true }")], ["gum-video-allow", GUMM("{ video: true }")], ["gum-both-allow", GUMM("{ audio: true, video: true }")]] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "allow", code);
        t.diagnostic(line(name, { result, events }));
      }
      if (iwaContext !== undefined) {
        for (const name of ["camera", "microphone", "geolocation", "notifications", "clipboard-read", "clipboard-write"]) {
          try {
            await cdp.send("Browser.setPermission", { permission: { name }, setting: "granted", origin: iwaOrigin, browserContextId: iwaContext });
          } catch (error) {
            t.diagnostic("IWA setPermission " + name + ": " + String(error));
          }
        }
      }
      t.diagnostic("=== 3b. event allow, IWA origin granted ===");
      for (const [name, code] of [["gum-audio-allow-iwa", GUMM("{ audio: true }")], ["gum-video-allow-iwa", GUMM("{ video: true }")]] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "allow", code);
        t.diagnostic(line(name, { result, events }));
      }

      // ── 4. CDP grant for the frame's own origin, no event ─────────────────────────────────
      t.diagnostic("=== 4. Browser.setPermission granted for the frame origin ===");
      const setOriginPermission = async (name: string, setting: string, withOrigin = true): Promise<void> => {
        const params: Record<string, unknown> = { permission: { name }, setting };
        if (withOrigin) params["origin"] = origin;
        if (context !== undefined) params["browserContextId"] = context;
        await cdp.send("Browser.setPermission", params);
      };
      await setOriginPermission("camera", "granted");
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ video: true }"));
        t.diagnostic(line("camera granted by origin, event denial armed", { result, events }));
      }
      await setOriginPermission("microphone", "granted");
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ audio: true }"));
        t.diagnostic(line("microphone granted by origin, event denial armed", { result, events }));
      }
      // A context-wide denied (no origin) beside the per-origin grant.
      await setOriginPermission("camera", "denied", false);
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ video: true }"));
        t.diagnostic(line("context-wide denied + per-origin granted", { result, events }));
      }
      // Setting the origin back to denied stops it.
      await setOriginPermission("camera", "denied");
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ video: true }"));
        t.diagnostic(line("origin set back to denied", { result, events }));
      }
      await setOriginPermission("camera", "granted");
      await setOriginPermission("microphone", "granted");

      // A second partition, same origin, same context: does the grant reach it?
      t.diagnostic("=== 4b. a second partition, same origin ===");
      await app.evaluate(`window.__spike.make("persist:spike-two", ${JSON.stringify(origin)})`);
      const loadedTwo = await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      t.diagnostic("second frame loaded: " + String(loadedTwo));
      await delay(1200);
      const secondTarget = await frameTarget(app, origin);
      t.diagnostic("second frame target: " + short(secondTarget));
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ video: true }"));
        t.diagnostic(line("second partition camera", { result, events }));
      }

      // ── 5. is a live stream observable? ──────────────────────────────────────────────────
      t.diagnostic("=== 5. a live stream and what the shell can see ===");
      const seen: string[] = [];
      cdp.on("Page.media", (params) => seen.push("Page.media " + short(params)));
      const anyEvent = (_params: Record<string, unknown>, session: string | undefined): void => {
        seen.push("event on " + String(session));
      };
      for (const name of ["Page.frameAttached", "Page.frameDetached", "Page.frameNavigated", "Browser.downloadWillBegin", "Media.playerPropertiesChanged", "Media.playerEventsAdded", "Page.javascriptDialogOpening"]) cdp.on(name, anyEvent);
      const state = await app.evaluate(`(() => {
        const frame = window.__spike.frame;
        const names = [];
        for (const key in frame) names.push(key);
        const proto = Object.getPrototypeOf(frame);
        return { own: names.slice(0, 80), proto: proto ? Object.getOwnPropertyNames(proto) : [], hasCaptureState: typeof frame.getAudioVideoCaptureState };
      })()`);
      t.diagnostic(line("frame capture-state surface", state));
      await probe(app, origin, "allow", GUMM("{ video: true }"));
      const live = await app.evaluate(`(() => {
        const frame = window.__spike.frame;
        let capture = "no method";
        try { if (typeof frame.getAudioVideoCaptureState === "function") capture = JSON.stringify(frame.getAudioVideoCaptureState()); } catch (error) { capture = "threw " + String(error); }
        return { capture, stream: window.__spikeStream ? window.__spikeStream.getTracks().map((one) => one.readyState) : null };
      })()`);
      t.diagnostic(line("while live", live));
      await delay(1500);
      t.diagnostic("CDP events while live: " + (seen.length > 0 ? seen.slice(-10).join("; ") : "none"));
      const stopped = await app.evaluate(`(() => { if (window.__spikeStream) window.__spikeStream.getTracks().forEach((track) => track.stop()); return true; })()`);
      t.diagnostic("stopped: " + short(stopped));
      await delay(1000);

      // ── 6. notifications after granting on the frame's origin ────────────────────────────
      t.diagnostic("=== 6. notifications ===");
      await setOriginPermission("notifications", "granted");
      {
        const { result, events } = await probe(app, origin, "allow", NOTIFICATION);
        t.diagnostic(line("notification after grant", { result, events }));
      }
      await setOriginPermission("notifications", "denied");
      {
        const { result, events } = await probe(app, origin, "allow", NOTIFICATION);
        t.diagnostic(line("notification after deny", { result, events }));
      }
    } finally {
      if (started !== null) await stopApp(started.app, started.served);
      await page.close();
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("a page build whose permissions_policy names the media features", { timeout: 150000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-spike-policy-"));
    const page = await serveProbe();
    const origin = "http://127.0.0.1:" + String(page.port);
    const web = join(root, "web");
    cpSync(pageDir(), web, { recursive: true });
    const manifestPath = join(web, "manifest.webmanifest");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
    const policy = (manifest["permissions_policy"] ?? {}) as Record<string, unknown>;
    for (const feature of ["camera", "microphone", "geolocation", "clipboard-read", "clipboard-write", "notifications"]) policy[feature] = ["self", "*"];
    manifest["permissions_policy"] = policy;
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    t.diagnostic("extended permissions_policy: " + JSON.stringify(policy));
    let started: Awaited<ReturnType<typeof startApp>> | null = null;
    try {
      started = await startApp({ web, root });
      const { app } = started;
      const ready = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000);
      assert.equal(ready, true, "the page is up");
      await app.evaluate(INSTALL);
      const iwaOrigin = (await app.evaluate("location.origin")) as string;
      await app.evaluate(`window.__spike.make("persist:spike-policy", ${JSON.stringify(origin)})`);
      const loaded = await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      assert.equal(loaded, true, "the controlled frame loaded");
      await delay(1500);
      const target = await frameTarget(app, origin);
      const context = target?.browserContextId;
      const iwaContext = (await targets(app)).find((one) => one.url.startsWith("isolated-app://"))?.browserContextId;
      t.diagnostic("IWA origin: " + iwaOrigin + " frame context: " + String(context));
      const cdp = app.cdp;
      assert.ok(cdp !== null);
      // Remove carlOS's denials for this context, so only the event answers.
      try { await cdp.send("Browser.resetPermissions", {}); } catch {}
      if (context !== undefined) try { await cdp.send("Browser.resetPermissions", { browserContextId: context }); } catch {}
      const frameSession = target !== null ? await attachTarget(app, target.targetId) : null;
      if (frameSession !== null) {
        try {
          await cdp.send("Emulation.setGeolocationOverride", { latitude: 1.25, longitude: 2.5, accuracy: 5 }, frameSession);
          await cdp.send("Page.bringToFront", {}, frameSession);
        } catch (error) {
          t.diagnostic("frame emulation: " + String(error));
        }
      }
      const setFor = async (name: string, setting: string, withOrigin = true): Promise<void> => {
        const params: Record<string, unknown> = { permission: { name }, setting };
        if (withOrigin) params["origin"] = origin;
        if (context !== undefined) params["browserContextId"] = context;
        await cdp.send("Browser.setPermission", params);
      };
      t.diagnostic("=== 2b. without denials, every permission prompted, policy extended ===");
      for (const name of ["camera", "microphone", "geolocation", "notifications", "clipboard-read", "clipboard-write"]) {
        try { await setFor(name, "prompt"); } catch (error) { t.diagnostic("prompt " + name + ": " + String(error)); }
      }
      for (const [name, code] of [
        ["gum-audio-prompt", GUMM("{ audio: true }")],
        ["gum-video-prompt", GUMM("{ video: true }")],
        ["geolocation-prompt", GEO],
        ["notification-prompt", NOTIFICATION],
        ["clipboard-read-prompt", CLIP_READ],
        ["clipboard-write-prompt", CLIP_WRITE],
        ["query-camera-prompt", QUERY("camera")],
        ["query-geolocation-prompt", QUERY("geolocation")],
        ["query-notifications-prompt", QUERY("notifications")],
        ["query-clipboard-read-prompt", QUERY("clipboard-read")],
      ] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "deny", code);
        t.diagnostic(line(name, { result, events }));
      }
      t.diagnostic("=== 2c. geolocation and notifications with the event answering allow ===");
      for (const [name, code] of [["geolocation-allow", GEO], ["notification-allow", NOTIFICATION], ["clipboard-read-allow", CLIP_READ], ["clipboard-write-allow", CLIP_WRITE]] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "allow", code);
        t.diagnostic(line(name, { result, events }));
      }
      t.diagnostic("=== 4. CDP per-origin grants (extended policy) ===");
      // Restore a context-wide denial first, then grant per origin over it.
      for (const name of ["camera", "microphone"]) {
        await setFor(name, "denied", false);
        await setFor(name, "granted", true);
      }
      for (const [name, code] of [["camera-origin-granted", GUMM("{ video: true }")], ["microphone-origin-granted", GUMM("{ audio: true }")]] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "deny", code);
        t.diagnostic(line("context denied + origin granted, event denial armed: " + name, { result, events }));
      }
      await setFor("camera", "denied", true);
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ video: true }"));
        t.diagnostic(line("origin set back to denied", { result, events }));
      }
      await setFor("camera", "granted", true);
      await app.evaluate(`window.__spike.make("persist:spike-policy-two", ${JSON.stringify(origin)})`);
      const loadedTwo = await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      const secondTarget = await frameTarget(app, origin);
      t.diagnostic("second partition loaded: " + String(loadedTwo) + " target: " + short(secondTarget));
      await delay(1000);
      {
        const { result, events } = await probe(app, origin, "deny", GUMM("{ video: true }"));
        t.diagnostic(line("second partition, camera origin granted", { result, events }));
      }
      t.diagnostic("=== 4c. CDP granted, the event left unanswered: does gUM wait? ===");
      await app.evaluate(`window.__spike.reset("record")`);
      await app.evaluate(`window.__spike.exec(${JSON.stringify(START_GUM)})`);
      await delay(2500);
      {
        const pendingEvents = (await app.evaluate("window.__spike.events")) as Array<Record<string, unknown>>;
        const current = await frameTarget(app, origin);
        const settled = current !== null && current.title.includes(PROBE_PREFIX);
        t.diagnostic(line("event left unanswered", { settled, title: current?.title, events: pendingEvents }));
        await app.evaluate("window.__spike.pending && window.__spike.pending.deny()");
        await delay(300);
      }
      // Back to the first partition's frame for the remaining probes.
      await app.evaluate(`window.__spike.make("persist:spike-policy", ${JSON.stringify(origin)})`);
      await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      await delay(1000);
      t.diagnostic("=== 3c. extended policy, event allow only ===");
      for (const [name, code] of [["gum-audio-policy", GUMM("{ audio: true }")], ["gum-video-policy", GUMM("{ video: true }")]] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "allow", code);
        t.diagnostic(line(name, { result, events }));
      }
      t.diagnostic("=== 3d. extended policy, event allow and IWA origin granted ===");
      if (iwaContext !== undefined) {
        for (const name of ["camera", "microphone"]) {
          await cdp.send("Browser.setPermission", { permission: { name }, setting: "granted", origin: iwaOrigin, browserContextId: iwaContext });
        }
      }
      for (const [name, code] of [["gum-audio-policy-iwa", GUMM("{ audio: true }")], ["gum-video-policy-iwa", GUMM("{ video: true }")]] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "allow", code);
        t.diagnostic(line(name, { result, events }));
      }
      t.diagnostic("=== 4d. media with the IWA granted: does the frame origin's setting matter? ===");
      await setFor("camera", "denied", false);
      await setFor("camera", "granted", true);
      {
        const { result, events } = await probe(app, origin, "allow", GUMM("{ video: true }"));
        t.diagnostic(line("context denied, origin granted, event allows", { result, events }));
      }
      await setFor("camera", "denied", true);
      {
        const { result, events } = await probe(app, origin, "allow", GUMM("{ video: true }"));
        t.diagnostic(line("origin denied, IWA granted, event allows", { result, events }));
      }
      await setFor("camera", "granted", true);
      await app.evaluate(`window.__spike.make("persist:spike-policy-three", ${JSON.stringify(origin)})`);
      await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      await delay(1000);
      {
        const { result, events } = await probe(app, origin, "allow", GUMM("{ video: true }"));
        t.diagnostic(line("third partition, event allows, IWA granted", { result, events }));
      }
      t.diagnostic("=== 2d. an allow attribute, a focused frame, every permission prompted ===");
      for (const name of ["camera", "microphone", "geolocation", "notifications", "clipboard-read", "clipboard-write"]) {
        try { await setFor(name, "prompt"); } catch (error) { t.diagnostic("prompt " + name + ": " + String(error)); }
      }
      const allow = "camera; microphone; geolocation; notifications; clipboard-read; clipboard-write";
      await app.evaluate(`window.__spike.make("persist:spike-allow", ${JSON.stringify(origin)}, ${JSON.stringify(allow)})`);
      await waitFor(async () => (await app.evaluate("window.__spike.loaded")) === true, 20000);
      await delay(1200);
      const allowTarget = await frameTarget(app, origin);
      const allowSession = allowTarget !== null ? await attachTarget(app, allowTarget.targetId) : null;
      t.diagnostic("allow frame target: " + short(allowTarget));
      if (allowSession !== null) {
        for (const [method, params] of [
          ["Emulation.setGeolocationOverride", { latitude: 1.25, longitude: 2.5, accuracy: 5 }],
          ["Emulation.setFocusEmulationEnabled", { enabled: true }],
          ["Page.bringToFront", {}],
        ] as Array<[string, Record<string, unknown>]>) {
          try { await cdp.send(method, params, allowSession); } catch (error) { t.diagnostic(method + ": " + String(error)); }
        }
      }
      t.diagnostic("hasFocus in the allow frame: " + short(await app.evaluate(`window.__spike.exec("document.hasFocus()")`)));
      for (const [name, code] of [
        ["allow-frame-geolocation", GEO],
        ["allow-frame-notification", NOTIFICATION],
        ["allow-frame-clipboard-read", CLIP_READ],
        ["allow-frame-clipboard-write", CLIP_WRITE],
        ["allow-frame-gum-audio", GUMM("{ audio: true }")],
        ["allow-frame-query-geolocation", QUERY("geolocation")],
        ["allow-frame-query-notifications", QUERY("notifications")],
        ["allow-frame-query-clipboard-read", QUERY("clipboard-read")],
      ] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "allow", code);
        t.diagnostic(line(name, { result, events }));
      }
      t.diagnostic("=== 2e. CDP grants for geolocation, notifications and clipboard, focused frame ===");
      for (const name of ["geolocation", "notifications", "clipboard-read", "clipboard-write"]) {
        try { await setFor(name, "granted"); } catch (error) { t.diagnostic("grant " + name + ": " + String(error)); }
      }
      for (const [name, code] of [
        ["granted-geolocation", GEO],
        ["granted-notification", NOTIFICATION],
        ["granted-clipboard-read", CLIP_READ],
        ["granted-clipboard-write", CLIP_WRITE],
      ] as Array<[string, string]>) {
        const { result, events } = await probe(app, origin, "deny", code);
        t.diagnostic(line(name, { result, events }));
      }
      await setFor("geolocation", "denied");
      {
        const { result, events } = await probe(app, origin, "deny", GEO);
        t.diagnostic(line("geolocation set back to denied", { result, events }));
      }
      t.diagnostic("=== 3e. extended policy, no event answer, just permissions.query ===");
      for (const name of ["camera", "microphone", "geolocation", "notifications", "clipboard-read", "clipboard-write"]) {
        const { result } = await probe(app, origin, "deny", QUERY(name));
        t.diagnostic(line("query " + name, result));
      }
    } finally {
      if (started !== null) await stopApp(started.app, started.served);
      await page.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
