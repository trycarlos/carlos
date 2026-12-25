/**
 * @file Chromium's engine: the mechanism behind carlOS's policy, over the DevTools protocol
 * connection of one launch. It launches Chromium, installs and attaches the shell page, carries
 * its trusted channel and the controlled frames; `ChromiumApp` keeps the policy (which
 * permissions are denied, which are kept, how a download is named, what a frame's identity is)
 * and calls this.
 */
import { mkdirSync, readFileSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { ChildProcess } from "node:child_process";
import { initScript } from "../../light/packages/light/native/desktop/init.js";
import type { DownloadPolicy, EngineCalls, GpuInfo, MemoryDump, MemoryEngine, Permission, ShellPage, ShellStart } from "../engine.ts";
import { portShim } from "../../src/port.ts";
import type { Cdp } from "./cdp.ts";
import { ChromiumFrames } from "./frames.ts";
import { mergeFeatures } from "./features.ts";
import { KEY_CODES, keyInfo } from "./keys.ts";
import { launchChromium } from "./launch.ts";
import { memoryDump as readMemoryDump, processIds } from "./memory.ts";
import { forgetOrigin, installedOrigins, useSystemFrame } from "./profile.ts";
import { canonicalShellOrigin, chooseShellOrigin, readShellOrigin, writeShellOrigin } from "./shell-origin.ts";

/** carlOS's frame permission names, and what Chromium calls each. */
const CDP_NAMES: Record<Permission, string> = {
  location: "geolocation",
  "clipboard-read": "clipboard-read",
  notifications: "notifications",
};

/** The call side the page sees at document start; replies come back as `__desktopReply`. */
const callShim = `(() => {
  if (typeof window.__desktop === "function") return;
  const send = window.__desktopSend;
  if (typeof send !== "function") return;
  const pending = new Map();
  let next = 0;
  window.__desktop = (method, args) => new Promise((resolve) => {
    const id = ++next;
    pending.set(id, resolve);
    send(JSON.stringify([id, method, args]));
  });
  window.__desktopReply = (id, reply) => {
    const resolve = pending.get(id);
    if (!resolve) return;
    pending.delete(id);
    resolve(reply);
  };
})();`;

/** The longest a DevTools call on the startup path may take before it counts as failed. */
const STARTUP_CALL_TIMEOUT = 10000;

/** The longest the shell page may take to connect after its target was attached: generous, as a
 * phone's first boot compiles the page for a fresh profile and a slow VM is slower still. */
const STARTUP_READY_TIMEOUT = 60000;

/** The number of Chromium launches a startup gets before it gives up. */
const STARTUP_ATTEMPTS = 3;

/** A DevTools call on the startup path: one that never answers fails instead of hanging. */
const startupSend = (cdp: Cdp, method: string, params?: Record<string, unknown>, sessionId?: string): Promise<Record<string, unknown>> =>
  cdp.send(method, params, sessionId, STARTUP_CALL_TIMEOUT);

/** Wait `ms` milliseconds. */
const pause = (ms: number): Promise<void> =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** The main frame's id inside a Page.getFrameTree reply, or null. */
const frameTreeId = (result: Record<string, unknown>): string | null => {
  const tree = result["frameTree"];
  if (typeof tree !== "object" || tree === null || Array.isArray(tree)) return null;
  const frame = (tree as Record<string, unknown>)["frame"];
  if (typeof frame !== "object" || frame === null || Array.isArray(frame)) return null;
  const id = (frame as Record<string, unknown>)["id"];
  return typeof id === "string" ? id : null;
};

/** `isolated-app://<id>/` to `isolated-app://<id>`; anything else unchanged. */
const appOrigin = (url: string): string => {
  const prefix = "isolated-app://";
  if (!url.startsWith(prefix)) return url;
  const rest = url.slice(prefix.length);
  const slash = rest.indexOf("/");
  const host = slash >= 0 ? rest.slice(0, slash) : rest;
  return prefix + host;
};

/** One download the engine is tracking, keyed by DevTools' guid. */
interface DownloadRecord {
  url: string;
  file: string;
  received: number;
  total: number;
}

/** The record an object-shaped reply carries, or an empty record for anything else. */
const recordOf = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

export class ChromiumEngine implements EngineCalls, ShellPage {
  cdp: Cdp | null = null;
  frames: ChromiumFrames | null = null;
  child: ChildProcess | null = null;
  sessionId: string | null = null;
  /** The shell page's own origin. */
  origin = "";
  /** The shell's main frame id; its id is the target's. */
  mainFrameId: string | null = null;
  /** The browser's own user agent. */
  userAgent = "";
  /** The shell page's client hints, once read. */
  userAgentMetadata: Record<string, unknown> | null = null;
  /** The shell page's client hints, once read; a frame attached meanwhile waits on it. */
  hints: Promise<Record<string, unknown> | null> | null = null;
  /** Browser contexts whose site permissions were denied already. */
  deniedContexts = new Set<string>();
  /** The launch's options, passed in by `start`. */
  private shellStart: ShellStart | null = null;
  /** The JavaScript contexts allowed to call: the main frame's default one, at `origin`. */
  private trusted = new Set<number>();
  private messageListeners: ((data: string) => void)[] = [];
  private messages: string[] = [];
  private readyListeners: (() => void)[] = [];
  private closeListeners: (() => void)[] = [];
  /** Startup attempts' waiters for `$ready`. */
  private readyWaiters: (() => void)[] = [];
  /** Whether the page of this launch said `$ready`. */
  private pageReady = false;
  /** Whether the page of this launch has gone away. */
  private pageClosed = false;
  /** Whether the engine was started and not stopped. */
  private running = false;
  /** The current launch's child, armed to report its exit as the page closing. */
  private launchChild: ChildProcess | null = null;
  /** File names seen in Content-Disposition headers, by response URL. */
  private downloadNames = new Map<string, string>();
  private activeDownloads = new Map<string, DownloadRecord>();

  /**
   * Launch the browser and open the shell in it; resolves once the page's channel is trusted.
   * @param shell
   */
  async start(shell: ShellStart): Promise<ShellPage> {
    this.shellStart = shell;
    this.running = true;
    if (typeof shell.installUrl === "string" && shell.installUrl.length > 0) {
      await this.openIwa(shell.installUrl);
    } else if (typeof shell.url === "string" && shell.url.length > 0) {
      await this.open(shell.url);
    } else {
      throw new Error("the shell was not given a URL to open");
    }
    return this;
  }

  /** Stop the browser and drop what the engine kept for the launch. */
  async stop(): Promise<void> {
    this.running = false;
    await this.stopChromium();
  }

  /** The launch's options, or an error when the engine was not started. */
  private currentShell(): ShellStart {
    const shell = this.shellStart;
    if (shell === null) throw new Error("the engine has not been started");
    return shell;
  }

  /** Drop the launch's connection, frames and per-launch state. */
  detach(): void {
    this.cdp = null;
    this.frames = null;
    this.sessionId = null;
    this.mainFrameId = null;
    this.trusted.clear();
    this.hints = null;
    this.userAgentMetadata = null;
    this.pageReady = false;
    this.messages = [];
    this.deniedContexts.clear();
    this.downloadNames.clear();
    this.activeDownloads.clear();
  }

  /**
   * The Chromium name for one of carlOS's frame permissions.
   * @param permission
   */
  permissionName(permission: Permission): string {
    return CDP_NAMES[permission];
  }

  /**
   * Deny every web permission a site could ask for up front, in one partition or everywhere. In
   * the real window a request otherwise waits for a prompt the app window does not have (the
   * page's permissionrequest never fires there), and the site hangs on "asking"; a prompt of the
   * shell's own later allows one site at a time over the same call.
   * @param partition the browser context id, or none for the default/all
   * @param timeoutMs how long each call may take; 0 waits forever
   */
  async denyWebPermissions(partition?: string, timeoutMs = 0): Promise<void> {
    const cdp = this.cdp;
    if (cdp === null) return;
    const names = [
      "geolocation", "notifications", "microphone", "camera", "midi", "clipboard-read",
      "payment-handler", "idle-detection", "display-capture", "window-management", "background-sync",
      "persistent-storage", "accelerometer", "gyroscope", "magnetometer", "local-fonts",
    ];
    for (const name of names) {
      try {
        const params: Record<string, unknown> = { permission: { name }, setting: "denied" };
        if (partition !== undefined) params["browserContextId"] = partition;
        await cdp.send("Browser.setPermission", params, undefined, timeoutMs);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write("carlos-shell: could not deny " + name + ": " + message + "\n");
      }
    }
  }

  /**
   * Grant the IWA's own origin the camera and microphone in the browser context it lives in.
   * Chromium needs the embedder to hold a media permission before a controlled frame may ask for
   * it; the page still decides each frame's request itself, by answering its permissionrequest.
   * Not only under a test flag: the frames' own origins stay denied context-wide.
   * @param origin the shell page's origin
   */
  async grantMediaPermissions(origin: string): Promise<void> {
    if (!origin.startsWith("isolated-app://")) return;
    const cdp = this.cdp;
    if (cdp === null) return;
    const contexts = new Set<string>();
    try {
      const listed = await cdp.send("Target.getTargets");
      const infos = Array.isArray(listed["targetInfos"]) ? (listed["targetInfos"] as unknown[]) : [];
      for (const entry of infos) {
        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
        const record = entry as Record<string, unknown>;
        const url = record["url"];
        const context = record["browserContextId"];
        if (typeof url === "string" && url.startsWith("isolated-app://") && typeof context === "string") contexts.add(context);
      }
    } catch (error) {
      process.stderr.write("carlos-shell: could not find the shell's browser context: " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
    const known: (string | undefined)[] = contexts.size > 0 ? [...contexts] : [undefined];
    for (const context of known) {
      for (const name of ["camera", "microphone"]) {
        try {
          const params: Record<string, unknown> = { permission: { name }, setting: "granted", origin };
          if (context !== undefined) params["browserContextId"] = context;
          await cdp.send("Browser.setPermission", params);
        } catch (error) {
          process.stderr.write("carlos-shell: could not grant " + name + " to the shell: " + (error instanceof Error ? error.message : String(error)) + "\n");
        }
      }
    }
  }

  /**
   * Set one origin's permission in one browser context.
   * @param origin
   * @param permission carlOS's name
   * @param state
   * @param partition the browser context id, or none for the default one
   */
  async setPermission(origin: string, permission: Permission, state: "granted" | "denied" | "prompt", partition?: string): Promise<void> {
    const cdp = this.cdp;
    if (cdp === null) return;
    const name = CDP_NAMES[permission];
    try {
      const params: Record<string, unknown> = { permission: { name }, setting: state, origin };
      if (partition !== undefined) params["browserContextId"] = partition;
      await cdp.send("Browser.setPermission", params);
    } catch (error) {
      process.stderr.write("carlos-shell: could not set " + name + " for " + origin + ": " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
  }

  /**
   * Forget everything a site stored: cache, cookies, storage, service workers. The uninstall does
   * this before the site can be added again, so it starts clean.
   * @param origin
   */
  async clearOrigin(origin: string): Promise<void> {
    const cdp = this.cdp;
    if (cdp === null) throw new Error("the browser is not attached");
    await cdp.send("Storage.clearDataForOrigin", { origin, storageTypes: "all" });
  }

  /**
   * Clear everything in a controlled frame's own partition: cookies, storage, cache and service
   * workers. A briefly created frame with the same partition lets the page clear it even when the
   * app's window is already gone, which CDP's origin-only clear does not reach.
   * @param partition
   * @param url
   */
  async clearPartition(partition: string, url: string): Promise<void> {
    if (this.cdp === null) throw new Error("the page is not attached");
    const script = `(async () => {
      const partition = ${JSON.stringify(partition)};
      const url = ${JSON.stringify(url)};
      const frame = document.createElement("controlledframe");
      frame.setAttribute("partition", partition);
      frame.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;";
      document.body.appendChild(frame);
      const loaded = new Promise((resolve) => {
        frame.addEventListener("loadstop", resolve, { once: true });
        frame.addEventListener("loadabort", resolve, { once: true });
      });
      if (url.length > 0) frame.setAttribute("src", url);
      await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, 500))]);
      const types = { appcache: true, cache: true, cookies: true, fileSystems: true, indexedDB: true, localStorage: true, webSQL: true };
      try {
        await Promise.race([
          frame.clearData({ since: 0 }, types),
          new Promise((_, reject) => setTimeout(() => reject(new Error("clearData timed out")), 10000)),
        ]);
      } finally {
        frame.remove();
      }
      return true;
    })()`;
    await this.evaluate(script);
  }

  /** @param text */
  async insertText(text: string): Promise<boolean> {
    const cdp = this.cdp;
    const sessionId = this.sessionId;
    if (cdp === null || sessionId === null || text.length === 0) return false;
    await cdp.send("Input.insertText", { text }, sessionId);
    return true;
  }

  /** @param key @param modifiers the CDP bitmask: Alt 1, Ctrl 2, Meta 4, Shift 8 */
  async pressKey(key: string, modifiers: number): Promise<boolean> {
    const cdp = this.cdp;
    const sessionId = this.sessionId;
    const info = keyInfo(key);
    if (cdp === null || sessionId === null || info === null) return false;
    const mods = Math.trunc(modifiers) & 15;
    const isName = Object.prototype.hasOwnProperty.call(KEY_CODES, key);
    const printable = !isName && Array.from(key).length === 1;
    const text = key === "Enter" && mods === 0 ? "\r" : key === "Tab" && mods === 0 ? "\t" : printable && (mods & (1 | 2 | 4)) === 0 ? key : "";
    const down: Record<string, unknown> = {
      type: text.length > 0 ? "keyDown" : "rawKeyDown",
      key: info.key,
      code: info.code,
      windowsVirtualKeyCode: info.keyCode,
      modifiers: mods,
    };
    if (text.length > 0) down["text"] = text;
    await cdp.send("Input.dispatchKeyEvent", down, sessionId);
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: info.key, code: info.code, windowsVirtualKeyCode: info.keyCode, modifiers: mods }, sessionId);
    return true;
  }

  /** The Paste key with Chromium's own paste command, which needs no permission to read the clipboard. */
  async paste(): Promise<boolean> {
    const cdp = this.cdp;
    const sessionId = this.sessionId;
    if (cdp === null || sessionId === null) return false;
    const key = { key: "Paste", code: "Paste" };
    await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...key, commands: ["paste"] }, sessionId);
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...key }, sessionId);
    return true;
  }

  /**
   * What Chromium reports about the GPU, from SystemInfo.getInfo on the browser session (no
   * sessionId). The aux attributes name the actual GL implementation; the device strings are
   * the fallback when ANGLE has no value, and the driver fields when even those are empty.
   */
  async gpu(): Promise<GpuInfo> {
    const cdp = this.cdp;
    if (cdp === null) throw new Error("the browser is not started");
    const info = await cdp.send("SystemInfo.getInfo");
    const text = (value: unknown): string => (typeof value === "string" ? value : "");
    const gpu = recordOf(info["gpu"]);
    const devices = Array.isArray(gpu["devices"]) ? (gpu["devices"] as unknown[]) : [];
    const device = recordOf(devices[0]);
    const deviceVendor = text(device["vendorString"]) || text(device["driverVendor"]);
    const deviceRenderer = text(device["deviceString"]) || text(device["driverVersion"]);
    const aux = recordOf(gpu["auxAttributes"]);
    const features: Record<string, string> = {};
    for (const [key, value] of Object.entries(recordOf(gpu["featureStatus"]))) {
      if (typeof value === "string") features[key] = value;
    }
    // Compositing on the GPU is what "hardware" means here; software and unavailable statuses
    // may still permit WebGL readback, so they do not count.
    const compositing = features["gpu_compositing"] ?? "";
    return {
      renderer: text(aux["glRenderer"]) || deviceRenderer,
      vendor: text(aux["glVendor"]) || deviceVendor,
      hardware: compositing.startsWith("enabled"),
      features,
    };
  }

  /** The engine's memory readings, or null while the browser is not attached. */
  get memoryEngine(): MemoryEngine | null {
    return this.cdp === null ? null : this;
  }

  /** The browser's current process ids, or null when it cannot say. */
  async processIds(timeoutMs = 2000): Promise<number[] | null> {
    const cdp = this.cdp;
    return cdp === null ? null : processIds(cdp, timeoutMs);
  }

  /** A short memory-infra trace of the browser and its current process ids, in plain data. */
  async memoryDump(traceMs = 1500, pidsTimeoutMs = 2000): Promise<MemoryDump> {
    const cdp = this.cdp;
    if (cdp === null) return { trace: [], pids: null };
    return readMemoryDump(cdp, traceMs, pidsTimeoutMs);
  }

  /** The browser's product and user agent. */
  async version(): Promise<{ product: string; userAgent: string }> {
    const cdp = this.cdp;
    if (cdp === null) throw new Error("the browser is not started");
    const info = await cdp.send("Browser.getVersion");
    return {
      product: typeof info["product"] === "string" ? info["product"] : "",
      userAgent: typeof info["userAgent"] === "string" ? info["userAgent"] : "",
    };
  }

  /**
   * Send one message to the page's port.
   * @param data the message as JSON text
   */
  send(data: string): void {
    this.evaluateQuiet("window.__desktopPort && window.__desktopPort(" + data + ")");
  }

  /** @param listener hear the messages the page sends over its port, as JSON text */
  onMessage(listener: (data: string) => void): void {
    this.messageListeners.push(listener);
    if (this.messageListeners.length === 1) {
      const queued = this.messages;
      this.messages = [];
      for (const data of queued) listener(data);
    }
  }

  /** @param listener hear when the page is up (`$ready`) */
  onReady(listener: () => void): void {
    this.readyListeners.push(listener);
    if (this.pageReady) listener();
  }

  /** @param listener hear when the page goes away */
  onClose(listener: () => void): void {
    this.closeListeners.push(listener);
    if (this.pageClosed) listener();
  }

  /** Run one expression in the page and answer its value (a Promise's, once settled), for tests and tools. */
  evaluate(expression: string): Promise<unknown> {
    const cdp = this.cdp;
    const sessionId = this.sessionId;
    if (cdp === null || sessionId === null) return Promise.reject(new Error("the page is not attached"));
    return cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId).then((result) => {
      const inner = result["result"];
      if (typeof inner === "object" && inner !== null && !Array.isArray(inner)) return (inner as Record<string, unknown>)["value"];
      return undefined;
    });
  }

  /** @param expression */
  evaluateQuiet(expression: string): void {
    const cdp = this.cdp;
    const sessionId = this.sessionId;
    if (cdp === null || sessionId === null) return;
    cdp.send("Runtime.evaluate", { expression }, sessionId).then(undefined, () => undefined);
  }

  /** @param sessionId @param id @param ok @param value */
  reply(sessionId: string, id: number, ok: boolean, value: unknown): void {
    if (!this.running) return;
    const cdp = this.cdp;
    if (cdp === null) return;
    const body = ok ? JSON.stringify({ ok: true, value }) : JSON.stringify({ ok: false, error: value });
    const expression = "window.__desktopReply(" + String(id) + ", " + body + ")";
    cdp.send("Runtime.evaluate", { expression }, sessionId).then(undefined, () => undefined);
  }

  /** Hand one message from the page to its listeners, or keep it until one listens. */
  private deliverMessage(data: string): void {
    if (this.messageListeners.length === 0) {
      if (this.messages.length < 256) this.messages.push(data);
      return;
    }
    for (const listener of this.messageListeners.slice()) listener(data);
  }

  /**
   * The browser's side of closing the current launch: its connection closed, the process sent
   * SIGTERM and SIGKILL after five seconds, and the per-launch state dropped.
   */
  async stopChromium(): Promise<void> {
    const cdp = this.cdp;
    const child = this.child;
    this.launchChild = null;
    this.detach();
    if (cdp !== null && !cdp.closed) {
      try {
        await cdp.send("Browser.close", {}, undefined, 2000);
      } catch {
        // The pipe may already be gone; the process is made to exit below.
      }
    }
    if (child === null || child.exitCode !== null) {
      if (child !== null && this.child === child) this.child = null;
      return;
    }
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      child.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
      child.kill("SIGTERM");
    });
    if (this.child === child) this.child = null;
  }

  /** @param launched the child and connection of one launch */
  private adopt(launched: { cdp: Cdp; child: ChildProcess }): void {
    this.cdp = launched.cdp;
    this.child = launched.child;
    this.launchChild = launched.child;
    this.pageClosed = false;
    this.child.on("exit", () => {
      if (this.launchChild !== launched.child) return;
      this.launchChild = null;
      this.pageClosed = true;
      for (const listener of this.closeListeners.slice()) listener();
    });
  }

  /**
   * Make the launch's frames with carlOS's policy registered, follow downloads and hear the
   * page's binding calls.
   * @param shell the launch's options
   */
  private prepareLaunch(shell: ShellStart): void {
    const cdp = this.cdp;
    if (cdp === null) throw new Error("the browser is not attached");
    this.deniedContexts.clear();
    this.downloadNames.clear();
    this.activeDownloads.clear();
    const frames = new ChromiumFrames(cdp, shell.downloadsDir, shell.webmcp !== false);
    if (shell.frameAttached !== undefined) frames.onAttached(shell.frameAttached);
    if (shell.frameRunning !== undefined) frames.onRunning(shell.frameRunning);
    if (shell.frameGone !== undefined) frames.onGone(shell.frameGone);
    this.frames = frames;
    if (shell.downloads !== undefined) this.downloads(shell.downloads);
    cdp.on("Runtime.bindingCalled", (params, sessionId) => {
      if (sessionId === this.sessionId) this.onBinding(params, sessionId);
    });
  }

  /** @param url */
  async open(url: string): Promise<void> {
    const shell = this.currentShell();
    this.origin = new URL(url).origin;
    const launched = launchChromium({
      launcher: shell.launcher,
      chromium: shell.chromium,
      args: ["--remote-debugging-pipe", "--user-data-dir=" + shell.userDataDir, "--no-first-run", "--no-default-browser-check", ...(shell.flags ?? [])],
    });
    this.adopt(launched);
    this.prepareLaunch(shell);
    const targetId = await this.pageTarget(launched.cdp);
    const attached = await launched.cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const sessionId = attached["sessionId"];
    if (typeof sessionId !== "string") throw new Error("could not attach to the page target");
    this.sessionId = sessionId;
    this.mainFrameId = targetId;
    // The binding reaches every frame of the page, an iframe's too: a call counts only from a
    // context Chromium reported as the main frame's default one at our origin. Listen before
    // Runtime.enable, which reports the contexts that already exist.
    launched.cdp.on("Runtime.executionContextCreated", (params, from) => {
      if (from === this.sessionId) this.onContextCreated(params);
    });
    launched.cdp.on("Runtime.executionContextDestroyed", (params, from) => {
      const id = params["executionContextId"];
      if (from === this.sessionId && typeof id === "number") this.trusted.delete(id);
    });
    launched.cdp.on("Runtime.executionContextsCleared", (_params, from) => {
      if (from === this.sessionId) this.trusted.clear();
    });
    await launched.cdp.send("Page.enable", {}, sessionId);
    await launched.cdp.send("Runtime.enable", {}, sessionId);
    await launched.cdp.send("Runtime.addBinding", { name: "__desktopSend" }, sessionId);
    await launched.cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: initScript + "\n" + callShim + "\n" + portShim }, sessionId);
    await launched.cdp.send("Page.navigate", { url }, sessionId);
  }

  /**
   * Install the shell from the dev-mode server, find the isolated-app target Chromium makes,
   * attach the bridge to it at its isolated-app origin, and configure the browser's identity.
   * The origin is the person's site data, so it is kept: the recorded one wins while the profile
   * still holds it, and a failed attempt retries it rather than forgetting it. Only when there is
   * no origin to reuse, or every reuse attempt failed, does a fresh copy get installed; the old
   * origin stays in Preferences untouched. A failed fresh install forgets only the origin this
   * start itself created before the app became whole.
   * @param installUrl
   */
  async openIwa(installUrl: string): Promise<void> {
    const shell = this.currentShell();
    const origins = installedOrigins(shell.userDataDir);
    const recorded = readShellOrigin(shell.stateDir);
    let reuse = chooseShellOrigin(recorded, origins);
    const preserved = new Set<string>(origins.map(canonicalShellOrigin).filter((origin) => origin.length > 0));
    if (recorded.length > 0) preserved.add(recorded);
    let oldOrigin = reuse;
    const launchWithRetries = async (target: string): Promise<void> => {
      for (let attempt = 1; attempt <= STARTUP_ATTEMPTS; attempt += 1) {
        try {
          await this.launchIwa(installUrl, target);
          await this.waitReady(STARTUP_READY_TIMEOUT);
          return;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          process.stderr.write("carlos-shell: startup attempt " + String(attempt) + " of " + String(STARTUP_ATTEMPTS) + " failed: " + message + "\n");
          await this.stopChromium();
          if (target.length > 0) {
            if (attempt < STARTUP_ATTEMPTS) process.stderr.write("carlos-shell: retrying the existing shell origin " + target + "\n");
          } else {
            const created = installedOrigins(shell.userDataDir).filter((origin) => !preserved.has(canonicalShellOrigin(origin)));
            for (const origin of created) forgetOrigin(shell.userDataDir, origin);
            if (created.length > 0) process.stderr.write("carlos-shell: forgot " + String(created.length) + " incomplete shell origin(s) from this start\n");
            if (attempt < STARTUP_ATTEMPTS) process.stderr.write("carlos-shell: starting Chromium again with the install flag\n");
          }
          if (attempt >= STARTUP_ATTEMPTS) throw error;
        }
      }
    };
    const recordSuccess = (target: string): void => {
      const active = canonicalShellOrigin(this.origin) || canonicalShellOrigin(target);
      if (active.length === 0) return;
      writeShellOrigin(shell.stateDir, active);
      if (oldOrigin.length > 0 && oldOrigin !== active && target === "") {
        process.stderr.write("carlos-shell: WARNING: the shell was reinstalled with origin " + active + "; the person's site data is in the old origin " + oldOrigin + " and was not moved or removed\n");
      }
    };
    if (reuse.length > 0) {
      try {
        await launchWithRetries(reuse);
        recordSuccess(reuse);
        return;
      } catch {
        oldOrigin = reuse;
        reuse = "";
        process.stderr.write("carlos-shell: WARNING: the shell could not start with its existing origin " + oldOrigin + "; reinstalling it without removing the old origin\n");
      }
    }
    await launchWithRetries("");
    recordSuccess("");
  }

  /**
   * One Chromium launch of the IWA startup path, which may be retried by `openIwa`.
   * @param installUrl
   * @param reuse an origin the profile already holds, opened without installing another
   */
  async launchIwa(installUrl: string, reuse: string): Promise<void> {
    const shell = this.currentShell();
    useSystemFrame(shell.userDataDir);
    // SkipListAccountsWithoutGaiaCookies: Chromium asks accounts.google.com which Google accounts
    // are signed in, at start and after, even with no Google sign-in anywhere; with it, it asks
    // only once the person has signed in to Google in a site. AimEnabled: Google's AI Mode, whose
    // eligibility Chromium fetches from www.google.com at start. PreconnectToSearch: a connection
    // to the default search engine opened ahead (carlOS's own search setting is what the Browser
    // uses). Measured in a carlOS VM (docs/privacy.md).
    const webmcp = shell.webmcp !== false;
    const merged = mergeFeatures(
      ["IsolatedWebApps", "IsolatedWebAppDevMode", "SkipListAccountsWithoutGaiaCookies", ...(webmcp ? ["WebMCP"] : [])],
      shell.flags ?? [],
      ["AimEnabled", "PreconnectToSearch"],
    );
    const launched = launchChromium({
      launcher: shell.launcher,
      chromium: shell.chromium,
      args: [
        "--remote-debugging-pipe",
        "--user-data-dir=" + shell.userDataDir,
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-networking",
        // Chromium's built-in extensions with a background worker (the Hangouts helper and its
        // kin) serve Google's services, which the image has none of: two processes, ~36 MiB.
        "--disable-component-extensions-with-background-pages",
        // Driven over the pipe, Chromium would tell pages navigator.webdriver is true.
        "--disable-blink-features=AutomationControlled",
        // Chromium's component updater (update.googleapis.com and its downloads): carlOS's packages
        // bring Chromium and what it needs.
        "--disable-component-update",
        // The optimization guide's model list (optimizationguide-pa.googleapis.com/v1:GetModels),
        // which no switch above stops.
        "--disable-optimization-guide-model-downloads-for-benchmarking",
        // What still reaches Google with every switch above: since Chromium 156 the optimization
        // guide's model manifest is fetched through the component updater regardless of
        // --disable-component-update, and clients2.google.com is still contacted (extension and
        // crash-report endpoints, though this Chromium never uploads a report). These hosts serve
        // only Chromium itself, never a page, so Chromium's own resolver answers them not found.
        "--host-resolver-rules=MAP update.googleapis.com ~NOTFOUND, MAP optimizationguide-pa.googleapis.com ~NOTFOUND, MAP clients2.google.com ~NOTFOUND",
        merged.features,
        ...(merged.disabled.length > 0 ? [merged.disabled] : []),
        "--enable-blink-features=ControlledFrame",
        ...(reuse.length > 0 ? [] : ["--install-isolated-web-app-from-url=" + installUrl]),
        ...merged.rest,
      ],
    });
    this.adopt(launched);
    if (webmcp) shell.browserReady?.();
    this.prepareLaunch(shell);
    const version = await startupSend(launched.cdp, "Browser.getVersion");
    this.identity(version);
    launched.cdp.on("Runtime.executionContextCreated", (params, from) => {
      if (from === this.sessionId) this.onContextCreated(params);
    });
    launched.cdp.on("Runtime.executionContextDestroyed", (params, from) => {
      const id = params["executionContextId"];
      if (from === this.sessionId && typeof id === "number") this.trusted.delete(id);
    });
    launched.cdp.on("Runtime.executionContextsCleared", (_params, from) => {
      if (from === this.sessionId) this.trusted.clear();
    });
    // A fresh profile's install opens the shell in a window Chromium then replaces: attaching to
    // that first one fails with its session gone. The shell's window is looked for again in the
    // same Chromium, which costs a moment rather than a whole new launch.
    const gone = new Set<string>();
    let target: { targetId: string; url: string } | null = null;
    for (let tries = 1; target === null; tries += 1) {
      const found = await this.isolatedAppTarget(launched.cdp, shell.userDataDir, reuse, gone);
      try {
        await this.attachShell(launched.cdp, found);
        target = found;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (tries >= 3 || !/session with given id not found|no target with given id|target closed/i.test(message)) throw error;
        gone.add(found.targetId);
        process.stderr.write("carlos-shell: the shell's window closed as it was attached (" + message + "): looking for the new one\n");
      }
    }
    const sessionId = this.sessionId;
    if (sessionId === null) throw new Error("could not attach to the isolated-app target");
    // Pause each new webview target and replace the identity Chromium adds for controlled
    // frames before letting it run. A frame's first navigation can still carry the old hints,
    // so the page opens each tab on about:blank and only then sets the tab's URL.
    const frames = this.frames;
    if (frames === null) throw new Error("could not attach to the isolated-app target");
    await frames.autoAttach(sessionId, STARTUP_CALL_TIMEOUT);
    await this.denyWebPermissions(undefined, STARTUP_CALL_TIMEOUT);
    await this.grantMediaPermissions(this.origin);
    // The first load may have started before the bridge was in; reload with it in place.
    await startupSend(launched.cdp, "Page.reload", {}, sessionId);
    // The shell is the screen: its window goes fullscreen (the compositor grants it; headless
    // has no window to speak of, so a refusal is only logged).
    if (shell.windowed !== true) await this.fullscreen(launched.cdp, target.targetId);
  }

  /**
   * Attach the bridge to the shell's window: its session, its page and runtime, the client hints
   * it reports, the binding and the bridge's script for each new document.
   * @param cdp
   * @param target
   */
  async attachShell(cdp: Cdp, target: { targetId: string; url: string }): Promise<void> {
    this.origin = appOrigin(target.url);
    const attached = await startupSend(cdp, "Target.attachToTarget", { targetId: target.targetId, flatten: true });
    const sessionId = attached["sessionId"];
    if (typeof sessionId !== "string") throw new Error("could not attach to the isolated-app target");
    this.sessionId = sessionId;
    this.mainFrameId = target.targetId;
    await startupSend(cdp, "Page.enable", {}, sessionId);
    const tree = await startupSend(cdp, "Page.getFrameTree", {}, sessionId);
    const frameId = frameTreeId(tree);
    if (frameId !== null) this.mainFrameId = frameId;
    await startupSend(cdp, "Runtime.enable", {}, sessionId);
    // Copy the hints a real top-level page reports, while the shell's page is still the target
    // in front: its hints have no ControlledFrame brand. Frames get the identity at attach and the
    // page may change it per site before navigating.
    this.hints = this.readClientHints(cdp, sessionId).then((metadata) => {
      if (metadata !== null) this.userAgentMetadata = metadata;
      return metadata;
    });
    await startupSend(cdp, "Runtime.addBinding", { name: "__desktopSend" }, sessionId);
    await startupSend(cdp, "Page.addScriptToEvaluateOnNewDocument", { source: initScript + "\n" + callShim + "\n" + portShim }, sessionId);
  }

  /** Wait for the page's `$ready`; a launch whose page never connects counts as failed. */
  async waitReady(ms: number): Promise<void> {
    if (this.pageReady) return;
    await new Promise<void>((resolve, reject) => {
      const done = (): void => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        this.readyWaiters = this.readyWaiters.filter((entry) => entry !== done);
        reject(new Error("the shell page did not connect within " + String(ms) + " ms"));
      }, ms);
      this.readyWaiters.push(done);
    });
  }

  /**
   * The window Chromium opened (with --app, the app window). It may not exist yet when the pipe
   * answers, and creating a target then would open a second, ordinary browser window: so wait
   * for discovery to announce a page (it announces the existing ones too) before creating one.
   * @param cdp
   */
  async pageTarget(cdp: Cdp): Promise<string> {
    const announced = new Promise<string>((resolve) => {
      cdp.on("Target.targetCreated", (params) => {
        const info = params["targetInfo"];
        if (typeof info !== "object" || info === null || Array.isArray(info)) return;
        const record = info as Record<string, unknown>;
        const id = record["targetId"];
        process.stderr.write("carlos-shell: target " + String(record["type"]) + " " + String(record["url"]) + "\n");
        if (record["type"] === "page" && typeof id === "string") resolve(id);
      });
    });
    const waited = new Promise<string>((resolve) => {
      setTimeout(() => resolve(""), 10000);
    });
    await cdp.send("Target.setDiscoverTargets", { discover: true });
    const found = await Promise.race([announced, waited]);
    if (found.length > 0) return found;
    process.stderr.write("carlos-shell: Chromium announced no window; opening one\n");
    const created = await cdp.send("Target.createTarget", { url: "about:blank" });
    const createdId = created["targetId"];
    if (typeof createdId === "string") return createdId;
    throw new Error("Chromium exposed no page target");
  }

  /** @param cdp @param targetId */
  async fullscreen(cdp: Cdp, targetId: string): Promise<void> {
    try {
      const win = await startupSend(cdp, "Browser.getWindowForTarget", { targetId });
      const windowId = win["windowId"];
      if (typeof windowId !== "number") return;
      await startupSend(cdp, "Browser.setWindowBounds", { windowId, bounds: { windowState: "fullscreen" } });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write("carlos-shell: the shell window could not go fullscreen: " + message + "\n");
    }
  }

  /**
   * Find the installed shell: an app (or page) target at an isolated-app URL, announced or
   * listed; in headless it does not open by itself, so the profile's Preferences give the
   * origin and a target is opened at it repeatedly until the install has finished.
   * @param cdp
   * @param userDataDir
   * @param known the origin of an install the profile already holds, opened straight away
   * @param gone windows that closed while the bridge attached, never answered again
   */
  async isolatedAppTarget(cdp: Cdp, userDataDir: string, known = "", gone: ReadonlySet<string> = new Set()): Promise<{ targetId: string; url: string }> {
    const seen: { target: { targetId: string; url: string } | null } = { target: null };
    cdp.on("Target.targetCreated", (params) => {
      const info = params["targetInfo"];
      if (typeof info !== "object" || info === null || Array.isArray(info)) return;
      const record = info as Record<string, unknown>;
      const url = record["url"];
      const targetId = record["targetId"];
      if (typeof url === "string" && url.startsWith("isolated-app://") && typeof targetId === "string" && !gone.has(targetId)) seen.target = { targetId, url };
    });
    await startupSend(cdp, "Target.setDiscoverTargets", { discover: true });
    const prefFile = join(userDataDir, "Default", "Preferences");
    const deadline = Date.now() + 60000;
    let hint = known;
    let lastCreate = 0;
    while (Date.now() < deadline) {
      const listed = await startupSend(cdp, "Target.getTargets");
      const infos = Array.isArray(listed["targetInfos"]) ? (listed["targetInfos"] as unknown[]) : [];
      for (const entry of infos) {
        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
        const record = entry as Record<string, unknown>;
        const url = record["url"];
        const targetId = record["targetId"];
        if (typeof url === "string" && url.startsWith("isolated-app://") && typeof targetId === "string" && !gone.has(targetId)) return { targetId, url };
      }
      if (seen.target !== null) return seen.target;
      if (hint.length === 0) {
        try {
          const text = readFileSync(prefFile, "utf8");
          const match = text.match(/isolated-app:\/\/([a-z2-7]+)/);
          if (match !== null) hint = "isolated-app://" + match[1] + "/";
        } catch {
          hint = "";
        }
      }
      if (hint.length > 0 && Date.now() - lastCreate > 1500) {
        lastCreate = Date.now();
        try {
          // Its own window: a tab would land in whatever ordinary window exists.
          await startupSend(cdp, "Target.createTarget", { url: hint, newWindow: true });
        } catch {
          // The install is not ready yet; the next pass tries again.
        }
      }
      await pause(500);
    }
    throw new Error("Chromium did not install or open the shell IWA");
  }

  /** Remember the browser's own user agent; the hints come from the shell page. */
  identity(version: Record<string, unknown>): void {
    const userAgent = version["userAgent"];
    this.userAgent = typeof userAgent === "string" ? userAgent : "";
  }

  /**
   * Read the shell page's own client hints and build `userAgentMetadata` from exactly them.
   * A failure is logged and answers null: no value is invented.
   * @param cdp
   * @param sessionId
   */
  async readClientHints(cdp: Cdp, sessionId: string): Promise<Record<string, unknown> | null> {
    const expression = `(async () => {
      const data = navigator.userAgentData;
      if (!data) return null;
      const high = await data.getHighEntropyValues(["architecture", "bitness", "fullVersionList", "model", "platformVersion", "uaFullVersion", "wow64"]);
      return {
        brands: data.brands,
        mobile: data.mobile,
        platform: data.platform,
        platformVersion: high.platformVersion,
        architecture: high.architecture,
        bitness: high.bitness,
        model: high.model,
        fullVersionList: high.fullVersionList,
        wow64: high.wow64,
      };
    })()`;
    try {
      const result = await startupSend(cdp, "Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      const inner = result["result"];
      const value = typeof inner === "object" && inner !== null && !Array.isArray(inner) ? (inner as Record<string, unknown>)["value"] : undefined;
      if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("the page returned no client hints");
      const record = value as Record<string, unknown>;
      const brands = record["brands"];
      const fullVersionList = record["fullVersionList"];
      const platform = record["platform"];
      const platformVersion = record["platformVersion"];
      const architecture = record["architecture"];
      const bitness = record["bitness"];
      const model = record["model"];
      const mobile = record["mobile"];
      const wow64 = record["wow64"];
      if (!Array.isArray(brands) || !Array.isArray(fullVersionList) || typeof platform !== "string" || typeof platformVersion !== "string" || typeof architecture !== "string" || typeof bitness !== "string" || typeof model !== "string" || typeof mobile !== "boolean" || typeof wow64 !== "boolean") {
        throw new Error("the page returned incomplete client hints");
      }
      return {
        brands,
        fullVersionList,
        platform,
        platformVersion,
        architecture,
        model,
        mobile,
        bitness,
        wow64,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      process.stderr.write("carlos-shell: client hints unknown: " + reason + "\n");
      return null;
    }
  }

  /** @param params a Runtime.executionContextCreated event's */
  onContextCreated(params: Record<string, unknown>): void {
    const context = params["context"];
    if (typeof context !== "object" || context === null || Array.isArray(context)) return;
    const record = context as Record<string, unknown>;
    const id = record["id"];
    const aux = record["auxData"];
    if (typeof id !== "number" || typeof aux !== "object" || aux === null || Array.isArray(aux)) return;
    const auxData = aux as Record<string, unknown>;
    if (auxData["isDefault"] === true && auxData["frameId"] === this.mainFrameId && record["origin"] === this.origin) this.trusted.add(id);
  }

  /** @param params @param sessionId */
  onBinding(params: Record<string, unknown>, sessionId: string | undefined): void {
    if (params["name"] !== "__desktopSend") return;
    const context = params["executionContextId"];
    if (typeof context !== "number" || !this.trusted.has(context)) {
      process.stderr.write("carlos-shell: refused a bridge call from a context outside the shell page\n");
      return;
    }
    const payload = params["payload"];
    if (typeof payload !== "string") return;
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(payload) as unknown;
    } catch {
      return;
    }
    if (!Array.isArray(parsed) || parsed.length < 3) return;
    const call = parsed as unknown[];
    const id = call[0];
    const method = call[1];
    if (typeof id !== "number" || typeof method !== "string") return;
    const rawArgs = call[2];
    const args = Array.isArray(rawArgs) ? (rawArgs as unknown[]) : [];
    const session = typeof sessionId === "string" ? sessionId : this.sessionId;
    if (session === null) return;
    if (method === "$ready") {
      this.pageReady = true;
      const waiters = this.readyWaiters;
      this.readyWaiters = [];
      for (const waiter of waiters) waiter();
      for (const listener of this.readyListeners.slice()) listener();
      this.reply(session, id, true, null);
      return;
    }
    if (method === "$port") {
      const frame = args.length > 0 ? args[0] : null;
      const data = JSON.stringify(frame);
      this.deliverMessage(data ?? "null");
      return;
    }
    this.reply(session, id, false, "no method " + method + " on the bridge: the page asks on its channel");
  }

  /** Whether a session id belongs to one of the controlled frames. */
  private isControlledSession(sessionId: string): boolean {
    const frames = this.frames;
    if (frames === null) return false;
    for (const frame of frames.all()) if (frame.id === sessionId) return true;
    return false;
  }

  /**
   * Downloads come from controlled frames only: the browser context denies them, and each
   * webview target is allowed its own download path when it attaches (ChromiumFrames). The
   * policy names the file itself, so a server's `../../evil.txt` cannot leave the directory.
   * Browser.downloadProgress reports the temporary path; it is renamed once complete.
   * @param policy
   */
  downloads(policy: DownloadPolicy): void {
    const cdp = this.cdp;
    if (cdp === null) return;
    try {
      mkdirSync(policy.into, { recursive: true });
    } catch (error) {
      process.stderr.write("carlos-shell: could not make the downloads directory: " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
    cdp.send("Browser.setDownloadBehavior", { behavior: "deny", downloadPath: policy.into, eventsEnabled: true }).then(undefined, (error: Error) => {
      process.stderr.write("carlos-shell: downloads could not be configured: " + error.message + "\n");
    });
    cdp.on("Network.responseReceived", (params, sessionId) => {
      if (sessionId === undefined || !this.isControlledSession(sessionId)) return;
      const response = params["response"];
      if (typeof response !== "object" || response === null || Array.isArray(response)) return;
      const record = response as Record<string, unknown>;
      const url = record["url"];
      const headers = record["headers"];
      if (typeof url !== "string" || typeof headers !== "object" || headers === null || Array.isArray(headers)) return;
      let name = "";
      for (const [key, value] of Object.entries(headers as Record<string, unknown>)) {
        if (key.toLowerCase() !== "content-disposition" || typeof value !== "string") continue;
        name = policy.headerName(value);
        break;
      }
      if (name.length === 0) return;
      this.downloadNames.set(url, name);
      if (this.downloadNames.size > 200) {
        const oldest = this.downloadNames.keys().next();
        if (oldest.done !== true) this.downloadNames.delete(oldest.value);
      }
    });
    cdp.on("Browser.downloadWillBegin", (params) => {
      const guid = params["guid"];
      if (typeof guid !== "string" || guid.length === 0) return;
      const url = typeof params["url"] === "string" ? params["url"] : "";
      const suggested = typeof params["suggestedFilename"] === "string" ? params["suggestedFilename"] : "download";
      const named = this.downloadNames.get(url);
      if (named !== undefined) this.downloadNames.delete(url);
      const file = policy.path(named ?? suggested);
      this.activeDownloads.set(guid, { url, file, received: 0, total: 0 });
      policy.on({ id: guid, url, file, state: "started", received: 0, total: 0 });
    });
    cdp.on("Browser.downloadProgress", (params) => {
      const guid = params["guid"];
      if (typeof guid !== "string") return;
      const record = this.activeDownloads.get(guid);
      if (record === undefined) return;
      const received = typeof params["receivedBytes"] === "number" ? params["receivedBytes"] : 0;
      const total = typeof params["totalBytes"] === "number" ? params["totalBytes"] : 0;
      record.received = received;
      record.total = total;
      const state = params["state"];
      if (state === "canceled") {
        policy.release(record.file);
        this.activeDownloads.delete(guid);
        policy.on({ id: guid, url: record.url, file: record.file, state: "failed", received, total });
        return;
      }
      if (state !== "completed") {
        policy.on({ id: guid, url: record.url, file: record.file, state: "progress", received, total });
        return;
      }
      const temporary = typeof params["filePath"] === "string" ? params["filePath"] : record.file;
      let file = record.file;
      try {
        if (resolve(temporary) !== resolve(file)) {
          if (resolve(dirname(temporary)) !== resolve(policy.into)) throw new Error("a download landed outside the downloads directory");
          renameSync(temporary, file);
        }
      } catch (error) {
        policy.release(record.file);
        this.activeDownloads.delete(guid);
        process.stderr.write("carlos-shell: a download could not be saved: " + (error instanceof Error ? error.message : String(error)) + "\n");
        policy.on({ id: guid, url: record.url, file: record.file, state: "failed", received, total });
        return;
      }
      policy.release(record.file);
      this.activeDownloads.delete(guid);
      policy.on({ id: guid, url: record.url, file, state: "done", received, total });
    });
  }
}
