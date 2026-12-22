/**
 * @file ChromiumApp: light's desktop bridge on the engine. It serves the page over loopback with
 * light's asset server, asks the engine to launch Chromium and open the shell, and then keeps
 * carlOS's policy over the page and its frames: the rpc table, the services, the frame's
 * identity and permissions, and the bridge's `$ready`, `$log`, `$emit` and registered methods.
 * The public surface mirrors `DesktopApp` where it applies.
 */
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { hostname, release, uptime } from "node:os";
import { dirname, extname, join } from "node:path";
import type { ChildProcess } from "node:child_process";
import { whileLocked } from "@carlos/models/while-locked.ts";
import { createAssetServer, type AssetServer } from "../light/packages/light/native/desktop/server.js";
import type { Cdp } from "../engine/chromium/cdp.ts";
import { ChromiumEngine } from "../engine/chromium/engine.ts";
import type { DownloadPolicy, Frame, MemoryEngine, ShellPage, ShellStart } from "../engine/engine.ts";
import { fallbackMetadata, mobileIdentity } from "../engine/hints.ts";
import { createLoopbackServer, readLightBundleFile, type LoopbackServer } from "./loopback.ts";
import { APP_PAGE_BINDING, APP_PAGE_SCRIPT_MAX, appPagePayload, appPageReceiveExpression, appPageScript, appPageSource, appPageTag, appPageText } from "./app-page.ts";
import type { Camera } from "./camera.ts";
import type { Music } from "./music.ts";
import { readBlocking } from "./settings.ts";
import { formMode, readForm } from "../host/form.ts";
import { NOTIFY_BINDING, siteNotification } from "./notify.ts";
import { parseFramePermission, type FramePermission } from "./access.ts";
import { Location } from "./location.ts";
import { BridgePort } from "./port.ts";
import { WebMcp } from "./webmcp.ts";
import { defineService, method, type Service } from "../host/service.ts";
import type { AppPage, FrameIdentities, FrameIdentity, FrameLayer, GpuInfo, LocationSourceChoice, LocationStatus, PageScript, SystemInfo } from "../contract.ts";

/** One method the page may call. */
export class Route {
  name: string;
  invoke: (args: unknown[]) => Promise<unknown>;
  declaration: object;

  constructor(name: string, invoke: (args: unknown[]) => Promise<unknown>, declaration: object) {
    this.name = name;
    this.invoke = invoke;
    this.declaration = declaration;
  }
}

/** One listener of an event the page emits. */
export class Listener {
  name: string;
  receive: (value: unknown) => void;
  active: boolean;

  constructor(name: string, receive: (value: unknown) => void) {
    this.name = name;
    this.receive = receive;
    this.active = true;
  }
}

/** @param args @param i */
export const str = (args: unknown[], i: number): string => {
  const value = args[i];
  return typeof value === "string" ? value : "";
};

/** @param args @param i */
export const num = (args: unknown[], i: number): number => {
  const value = args[i];
  return typeof value === "number" ? value : 0;
};

/** @param args @param i */
export const bool = (args: unknown[], i: number): boolean => args[i] === true;

/** @param args @param i */
export const arr = (args: unknown[], i: number): unknown[] => {
  const value = args[i];
  return Array.isArray(value) ? (value as unknown[]) : [];
};

/** @param name */
const argValue = (name: string): string | null => {
  const at = process.argv.indexOf(name);
  return at >= 0 && at + 1 < process.argv.length ? process.argv[at + 1] : null;
};

/** Wait `ms` milliseconds. */
const pause = (ms: number): Promise<void> =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** The file name in a Content-Disposition header, if it names one, still unsanitized. */
const dispositionName = (value: string): string => {
  const extended = /filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i.exec(value);
  if (extended !== null && typeof extended[2] === "string") {
    try {
      return decodeURIComponent(extended[2].trim());
    } catch {
      return extended[2].trim();
    }
  }
  const plain = /filename\s*=\s*(?:"([^"]*)"|'([^']*)'|([^;]*))/i.exec(value);
  if (plain === null) return "";
  const name = plain[1] ?? plain[2] ?? plain[3] ?? "";
  return name.trim();
};

/**
 * Strip path components from a suggested name: a download stays inside the chosen directory even
 * when the server names it `../../evil.txt`. Chromium already replaces separators when it makes a
 * suggestion, but a name taken from a response header has not been through that.
 */
const safeFileName = (value: string): string => {
  const normalized = value.replace(/\\/g, "/");
  const parts = normalized.split("/");
  let name = "";
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const part = parts[i] ?? "";
    if (part.length > 0) {
      name = part;
      break;
    }
  }
  if (name === "." || name === "..") return "";
  return name.replace(/[\u0000-\u001f\u007f]/g, "").trim();
};

/** A page title made safe for a PDF's file name, at most 80 characters. */
const pdfBaseName = (title: string): string => {
  const cleaned = String(title ?? "")
    .replace(/[\u0000-\u001f\u007f\/\\:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const limited = Array.from(cleaned).slice(0, 80).join("").trim();
  return limited.length > 0 ? limited : "page";
};

/** How many bytes of a list one `blocklist` or `filters` answer carries at most. */
export const BLOCKLIST_PIECE = 256 * 1024;
export const FILTERS_PIECE = 256 * 1024;

/**
 * A list file at `path` from byte `from`, up to the last line's end within `size` bytes, as text;
 * "" at its end or when it can't be read. The page asks piece by piece and parses the whole
 * (lib/browser.js `parseBlocklist`, lib/filters.js `parseFilters`), so the backend never holds the
 * list: as one string per host the image's 80,000 names took some 31 MiB of its heap, and as one
 * answer of the whole 2.4 MB text some 20 MiB, which scriptc's allocator does not give back.
 */
const readListPiece = (path: string, from: number, size: number, label: string): string => {
  if (path.length === 0) return "";
  let fd = -1;
  try {
    fd = openSync(path, "r");
    const buffer = Buffer.alloc(size);
    const read = readSync(fd, buffer, 0, size, from);
    let end = read;
    if (read === size) {
      const newline = buffer.lastIndexOf(10, read - 1);
      if (newline >= 0) end = newline + 1;
    }
    return buffer.subarray(0, end).toString("utf8");
  } catch (error) {
    process.stderr.write("carlos-shell: could not read the " + label + ": " + (error instanceof Error ? error.message : String(error)) + "\n");
    return "";
  } finally {
    if (fd >= 0) closeSync(fd);
  }
};

export const readBlocklistPiece = (path: string, from: number): string => readListPiece(path, from, BLOCKLIST_PIECE, "blocklist");

/** A piece of the image's filter list (EasyList/uBO-style subset), read like the blocklist. */
export const readFiltersPiece = (path: string, from: number): string => readListPiece(path, from, FILTERS_PIECE, "filters");

/** The most scripts the page may give the frames, and the most bytes each may carry. */
const PAGE_SCRIPTS_MAX = 128;
const PAGE_SCRIPT_CODE_MAX = 256 * 1024;

/** The most main-world layers the page may give the frames, and the most bytes each may carry. */
const FRAME_LAYERS_MAX = 32;
const FRAME_LAYER_CODE_MAX = 256 * 1024;

/** How long a frame that attaches before the page sent its layers waits for them before running. */
const FRAME_LAYERS_WAIT_MS = 10000;

/**
 * One script the engine adds before each new document: a page scriptlet runs in the page's main
 * world before its own scripts only on the hosts whose filter rule named it. The code is placed
 * directly in the wrapper, never through eval, so a site's CSP does not stop it.
 * @param scripts
 */
export const pageScriptsSource = (scripts: readonly PageScript[]): string => {
  if (scripts.length === 0) return "";
  const blocks: string[] = [];
  for (const script of scripts) {
    const domains = script.domains.length > 0 ? script.domains : ["*"];
    const tests = domains.map((domain) => domain === "*" ? "true" : "(host === " + JSON.stringify(domain) + " || host.endsWith(" + JSON.stringify("." + domain) + "))");
    blocks.push("  if (" + tests.join(" || ") + ") {\n    try {\n" + script.code + "\n    } catch (error) {}\n  }");
  }
  return "(() => {\n  const host = (location.hostname || \"\").toLowerCase();\n" + blocks.join("\n") + "\n})();";
};

export interface ChromiumAppOptions {
  web?: string;
  light?: string;
  launcher: string;
  chromium: string;
  userDataDir: string;
  flags?: string[];
  /** Where controlled frames' downloads land; defaults to `<userDataDir>/../downloads`. */
  downloads?: string;
  /** The person's home, where saved PDFs go under Documents; defaults to `--home` or the image's home. */
  home?: string;
  /** A hosts-format list of ad and tracker hosts; without one nothing is blocked. */
  blocklist?: string;
  /** An EasyList/uBO-style filter list: network, cosmetic and scriptlet rules; without one none. */
  filters?: string;
  /** Where blocking on or off is kept; the blocklist is empty while it is off. */
  settings?: string;
  /** carlOS's state folder, where the shell's origin is recorded; defaults to the profile's parent. */
  stateDir?: string;
  /** Install the shell as an Isolated Web App and trust its isolated-app origin. */
  iwa?: boolean;
  /** The IWA server's port; 0 picks one (tests). The image fixes one: see createLoopbackServer. */
  iwaPort?: number;
  /** Leave the window as the compositor places it: the phone's sway lays it out itself (platforms/phone/session.sh), and a fullscreen request makes Chromium show its "press to exit full screen" notice. */
  windowed?: boolean;
  /** Whether sites get a phone's mobile Chrome identity; default: whether the machine is a phone (host/form.ts). */
  mobile?: boolean;
  /** The camera the Camera app's page watches through the IWA server; none: no camera. */
  camera?: Camera;
  /** The music whose tracks the page streams from the IWA server; none: no music. */
  music?: Music;
  /** Gather the controlled frames' WebMCP tools (the `WebMCP` feature); on unless false, for measuring what the flag costs. */
  webmcp?: boolean;
  /** An installed app's companion page record, or null when it has none. */
  pageOf?: (app: string) => AppPage | null;
}

/** One app's companion page frame: the frame, the installed script's id and the entry's origin. */
interface AppPageFrame {
  frame: Frame;
  scriptId: string;
  origin: string;
}

/** What the backend prints in a controlled frame once it has given the frame its identity. */
export const FRAME_READY = "__carlos_frame_ready__";

export class ChromiumApp {
  webDir: string;
  lightDir: string;
  launcher: string;
  chromium: string;
  userDataDir: string;
  downloadsDir: string;
  homeDir: string;
  flags: string[];
  iwa: boolean;
  iwaPort: number;
  camera: Camera | undefined;
  music: Music | undefined;
  windowed: boolean;
  iwaServer: LoopbackServer | null;
  /** Whether sites get a phone's mobile Chrome identity. */
  mobile: boolean;
  routes: Map<string, Route>;
  listeners: Listener[];
  onConnect: (() => void) | null;
  onClose: (() => void) | null;
  onLog: ((level: string, text: string) => void) | null;
  /** Startup attempts waiting for the page's `$ready`. */
  readyWaiters: (() => void)[];
  /** The page's rpc channel over the bridge: the backend serves its models on it. */
  port: BridgePort;
  running: boolean;
  ready: boolean;
  notified: boolean;
  server: AssetServer | null;
  /** The engine's mechanism behind carlOS's policy. */
  engine: ChromiumEngine;
  /** The shell's page in the engine: its origin, channel and identity source. */
  page: ShellPage;
  /** The shell's loopback server (the present web directory), where the Camera page lives. */
  serverOrigin: string;
  /** The frame permissions the page set, by origin and name; kept for contexts yet to come. */
  framePermissions: Map<string, FramePermission>;
  /** The fallback identity was announced once. */
  fallbackLogged: boolean;
  /** Whether Chromium is launched with the WebMCP feature and the frames' tools are gathered. */
  webmcpEnabled: boolean;
  /** The tools the controlled frames' pages register, and their calls. */
  webmcp: WebMcp;
  /** The modem's GPS, fed to controlled frames while any of them uses location. */
  location: Location;
  /** Names already handed out but not yet on disk, so two downloads never pick the same file. */
  downloadReserved: Set<string>;
  /** The hosts-format blocklist the page blocks from; "" for none. */
  blocklistPath: string;
  /** The filter list the page reads for network, cosmetic and scriptlet rules; "" for none. */
  filtersPath: string;
  /** Main-world scriptlets the page asked for, by page host; installed into each frame before its first document. */
  pageScripts: PageScript[];
  /** Main-world layers the page asked for, in delivery order; installed into each frame before its first document. */
  frameLayers: FrameLayer[];
  /** Whether the page has sent its layers; frames attaching before then wait for them. */
  private frameLayersSent: boolean;
  /** The frames waiting for the page's layers to arrive. */
  private frameLayersWaiters: (() => void)[];
  /** Each frame's script identifiers of the page's layers, so an update replaces them. */
  private frameLayerIds: Map<string, string[]>;
  /** The hosts of the pinned sites whose notifications are caught; set by the page at startup. */
  notifyHosts: string[];
  /** The settings file that says whether blocking is on. */
  settingsPath: string;
  /** carlOS's state folder, where the shell's chosen origin is recorded. */
  stateDir: string;
  /** Whether sites' ads and trackers are blocked; the backend hands in the person's setting. */
  blocking: () => boolean;
  /** An installed app's companion page record, or null when it has none. */
  pageOf: (app: string) => AppPage | null;
  /** Each app's companion page frame, script id and entry origin. */
  appPageFrames: Map<string, AppPageFrame>;
  /** The ordered delivery queue of each companion page frame's messages. */
  appPageQueue: Map<string, Promise<void>>;

  constructor(options: ChromiumAppOptions) {
    this.engine = new ChromiumEngine();
    this.page = this.engine;
    this.webDir = options.web ?? argValue("--web") ?? join(dirname(process.execPath), "web");
    this.lightDir = options.light ?? argValue("--light") ?? join(dirname(process.execPath), "..", "light", "packages", "light");
    this.launcher = options.launcher;
    this.chromium = options.chromium;
    this.userDataDir = options.userDataDir;
    this.downloadsDir = options.downloads ?? join(dirname(this.userDataDir), "downloads");
    this.homeDir = options.home ?? argValue("--home") ?? "/var/lib/carlos/home";
    this.flags = options.flags ?? [];
    this.iwa = options.iwa === true;
    this.iwaPort = options.iwaPort ?? 0;
    this.camera = options.camera;
    this.music = options.music;
    this.windowed = options.windowed === true;
    this.mobile = options.mobile ?? (formMode(readForm((path) => {
      try {
        return readFileSync(path, "utf8");
      } catch {
        return "";
      }
    })) === "phone");
    this.iwaServer = null;
    this.routes = new Map();
    this.listeners = [];
    this.onConnect = null;
    this.onClose = null;
    this.onLog = null;
    this.handle("$log", whileLocked((args: unknown[]): Promise<unknown> => {
      const level = typeof args[0] === "string" ? args[0] : "info";
      const text = typeof args[1] === "string" ? args[1] : "";
      const onLog = this.onLog;
      if (onLog !== null) onLog(level, text);
      else process.stderr.write("[page " + level + "] " + text + "\n");
      return Promise.resolve(null);
    }));
    this.readyWaiters = [];
    this.port = new BridgePort((data) => this.toPort(data));
    this.port.addEventListener("message", (event) => this.fromPage(event.data));
    this.running = false;
    this.ready = false;
    this.notified = false;
    this.server = null;
    this.serverOrigin = "";
    this.framePermissions = new Map();
    this.fallbackLogged = false;
    this.webmcpEnabled = options.webmcp !== false;
    this.webmcp = new WebMcp({ emit: (event) => this.emit("webmcp", event) });
    this.location = new Location({
      log: (text) => process.stderr.write("carlos-shell: " + text + "\n"),
      frames: { all: () => (this.frames === null ? [] : Array.from(this.frames.all())) },
    });
    this.downloadReserved = new Set();
    this.blocklistPath = options.blocklist ?? "";
    this.filtersPath = options.filters ?? "";
    this.pageScripts = [];
    this.frameLayers = [];
    this.frameLayersSent = false;
    this.frameLayersWaiters = [];
    this.frameLayerIds = new Map();
    this.notifyHosts = [];
    this.settingsPath = options.settings ?? argValue("--settings") ?? "/var/lib/carlos/settings.json";
    this.stateDir = options.stateDir ?? dirname(this.userDataDir);
    this.blocking = () => readBlocking(this.settingsPath);
    this.pageOf = options.pageOf ?? (() => null);
    this.appPageFrames = new Map();
    this.appPageQueue = new Map();
    this.page.onMessage((data) => {
      let frame: unknown = null;
      try {
        frame = JSON.parse(data) as unknown;
      } catch {
        return;
      }
      this.port.deliver(frame);
    });
    this.page.onClose(() => this.close());
    this.page.onReady(() => {
      this.ready = true;
      const waiters = this.readyWaiters;
      this.readyWaiters = [];
      for (const waiter of waiters) waiter();
      const onConnect = this.onConnect;
      if (onConnect !== null) onConnect();
    });
  }

  /** The browser's DevTools connection of the current launch. */
  get cdp(): Cdp | null {
    return this.engine.cdp;
  }

  set cdp(value: Cdp | null) {
    this.engine.cdp = value;
  }

  /** The controlled frames of the current launch. */
  get frames(): ChromiumEngine["frames"] {
    return this.engine.frames;
  }

  set frames(value: ChromiumEngine["frames"]) {
    this.engine.frames = value;
  }

  /** Browser contexts whose site permissions were denied already. */
  get deniedContexts(): Set<string> {
    return this.engine.deniedContexts;
  }

  /** The browser process of the current launch. */
  get child(): ChildProcess | null {
    return this.engine.child;
  }

  /** The page's session on the engine. */
  get sessionId(): string | null {
    return this.engine.sessionId;
  }

  /** The shell page's origin. */
  get origin(): string {
    return this.engine.origin;
  }

  /** The engine's memory readings, or null while Chromium is not attached. */
  get memoryEngine(): MemoryEngine | null {
    return this.engine.memoryEngine;
  }

  /** @param name @param invoke @param declaration what the route's lock mark is read from */
  handle(name: string, invoke: (args: unknown[]) => Promise<unknown>, declaration: object = invoke): void {
    this.routes.set(name, new Route(name, invoke, declaration));
  }

  /** The route's declaration, or undefined for an unknown route. */
  declarationOf(name: string): object | undefined {
    return this.routes.get(name)?.declaration;
  }

  /** @param name @param receive */
  on(name: string, receive: (value: unknown) => void): () => void {
    const listener = new Listener(name, receive);
    const kept: Listener[] = [];
    for (const entry of this.listeners) if (entry.active) kept.push(entry);
    kept.push(listener);
    this.listeners = kept;
    return () => {
      listener.active = false;
    };
  }

  /** @param name @param value */
  /** An event to the page, relayed on its channel (the page's `backend().on(name)` hears it). */
  emit(name: string, value: unknown): void {
    if (!this.ready || !this.running) return;
    this.port.postMessage({ kind: "event", event: name, value });
  }

  /** An event the page relayed (its `backend().emit(name, value)`), to the listeners of its name. */
  private fromPage(frame: unknown): void {
    if (typeof frame !== "object" || frame === null) return;
    const carried = frame as Record<string, unknown>;
    if (carried["kind"] !== "event" || typeof carried["event"] !== "string") return;
    const name = carried["event"];
    const value = carried["value"];
    for (const listener of this.listeners.slice()) if (listener.active && listener.name === name) listener.receive(value);
  }

  /**
   * The contract's methods as requests on the page's channel, beside the models: each handled
   * method, its arguments the request's payload, and the page's log.
   */
  callTable(): Record<string, (payload: unknown) => Promise<unknown>> {
    const table: Record<string, (payload: unknown) => Promise<unknown>> = {};
    for (const route of this.routes.values()) {
      const invoke = route.invoke;
      table[route.name] = (payload: unknown): Promise<unknown> => invoke(Array.isArray(payload) ? payload : []);
    }
    return table;
  }

  /** Serve the page, start Chromium, install the bridge and navigate. */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.notified = false;
    if (this.iwa) {
      this.iwaServer = createLoopbackServer(
        this.webDir,
        this.lightDir,
        this.iwaPort,
        (server) => {
          if (!this.running) return;
          this.serverOrigin = new URL(server.url()).origin;
          this.launchShell(server.url());
        },
        this.camera,
        this.music,
        undefined,
        this.port.gate,
      );
      return;
    }
    this.server = createAssetServer(this.webDir, this.lightDir, (server) => {
      if (this.running) {
        const url = server.url("index.html");
        this.serverOrigin = new URL(url).origin;
        this.launchShell(url);
      }
    });
  }

  /** Open the shell through the engine and report a failure as the app closing. */
  private launchShell(link: string): void {
    this.engine.start(this.shellStart(link)).then(undefined, (error: Error) => {
      process.stderr.write("carlos-shell: " + error.message + "\n");
      this.close();
    });
  }

  /** What the engine is given for one launch: where to open the shell and carlOS's policy on its frames and downloads. */
  private shellStart(link: string): ShellStart {
    const shell: ShellStart = {
      userDataDir: this.userDataDir,
      stateDir: this.stateDir,
      downloadsDir: this.downloadsDir,
      launcher: this.launcher,
      chromium: this.chromium,
      flags: this.flags,
      windowed: this.windowed,
      webmcp: this.webmcpEnabled,
      frameAttached: (frame) => this.configureFrame(frame),
      frameRunning: async (frame) => {
        if (this.webmcpEnabled) await this.webmcp.attach(frame);
        await frame.evaluate("console.debug(" + JSON.stringify(FRAME_READY) + ")");
      },
      frameGone: (frame) => {
        this.frameLayerIds.delete(frame.id);
        this.webmcp.detach(frame);
        this.forgetAppPageFrame(frame);
      },
      downloads: this.downloadsPolicy(),
    };
    if (this.iwa) shell.installUrl = link;
    else shell.url = link;
    return shell;
  }

  /** Close the browser and stop the asset server. */
  quit(): void {
    if (!this.running) return;
    this.engine.stop().catch(() => undefined);
    this.close();
  }

  /** Stop serving, report the close once and mark the app stopped. */
  close(): void {
    if (!this.running && this.notified) return;
    this.running = false;
    this.ready = false;
    if (!this.notified) {
      this.notified = true;
      const onClose = this.onClose;
      if (onClose !== null) onClose();
    }
    const server = this.server;
    this.server = null;
    if (server !== null) server.close();
    const iwaServer = this.iwaServer;
    this.iwaServer = null;
    if (iwaServer !== null) iwaServer.close();
    this.appPageFrames.clear();
    this.appPageQueue.clear();
  }

  /** Wait for the page's `$ready`; a launch whose page never connects counts as failed. */
  async waitReady(ms: number): Promise<void> {
    if (this.ready) return;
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

  /** The controlled frame sessions: the only ones allowed to download (see downloadsPolicy). */
  get webviewSessions(): Set<string> {
    const sessions = new Set<string>();
    const frames = this.frames;
    if (frames !== null) for (const frame of frames.all()) sessions.add(frame.id);
    return sessions;
  }

  /**
   * A controlled frame is held paused: arrange its browser context's permissions, the page's
   * main-world layers, its page scriptlets and its identity before it runs.
   * @param frame
   */
  private async configureFrame(frame: Frame): Promise<void> {
    this.location.attach(frame);
    await this.awaitFrameLayers();
    const cdp = this.cdp;
    const context = frame.partition;
    // The frames live in the app's own browser context, where the startup denials (made
    // without a context: the default one) do not reach: once per context seen.
    if (cdp !== null && context !== null && !this.deniedContexts.has(context)) {
      this.deniedContexts.add(context);
      await this.engine.denyWebPermissions(context);
      // The context-wide denial must not take back the shell's own media grant, which the
      // frames' media requests need (grantMediaPermissions).
      await this.engine.grantMediaPermissions(this.origin);
      for (const entry of this.framePermissions.values()) await this.engine.setPermission(entry.origin, entry.name, entry.setting, context);
    }
    // The pinned sites' pages keep their own notifications: a binding the page's notification
    // layer calls, installed before the first document runs.
    try {
      await frame.binding(NOTIFY_BINDING, (payload) => this.onSiteBinding(frame, payload));
    } catch (error) {
      process.stderr.write("carlos-shell: a frame's notifications could not be caught: " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
    // The page's main-world layers (the notification and access shims) run before the site's own
    // scripts read or call anything.
    try {
      await this.installFrameLayers(frame);
    } catch (error) {
      process.stderr.write("carlos-shell: a frame's permissions could not be watched: " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
    // The page's filter scriptlets (YouTube's ad prune and the like) run in the main world at
    // document start, before the site's own scripts read the player response.
    try {
      await this.installPageScript(frame);
    } catch (error) {
      process.stderr.write("carlos-shell: a frame's page scripts could not be installed: " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
    const identity = await this.identityOf(this.mobile ? "mobile" : "desktop");
    await frame.setIdentity({ userAgent: identity.userAgent, hints: identity.metadata });
  }

  /** Wait for the page's layers; a frame that starts without them goes on after the bound. */
  private async awaitFrameLayers(): Promise<void> {
    if (this.frameLayersSent) return;
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = (): void => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.frameLayersWaiters = this.frameLayersWaiters.filter((waiter) => waiter !== finish);
        resolve();
      };
      const timer = setTimeout(() => {
        process.stderr.write("carlos-shell: a frame started before the page sent its layers\n");
        finish();
      }, FRAME_LAYERS_WAIT_MS);
      this.frameLayersWaiters.push(finish);
    });
  }

  /** Install the page's layers into one frame, replacing the previous scripts if any. */
  private async installFrameLayers(frame: Frame): Promise<void> {
    const previous = this.frameLayerIds.get(frame.id);
    if (previous !== undefined) {
      this.frameLayerIds.delete(frame.id);
      for (const identifier of previous) {
        try {
          await frame.removePageScript(identifier);
        } catch {
          // The session may have gone; a new one starts with no script.
        }
      }
    }
    const identifiers: string[] = [];
    for (const layer of this.frameLayers) {
      const identifier = await frame.addPageScript(layer.code);
      if (identifier.length > 0) identifiers.push(identifier);
    }
    if (identifiers.length > 0) this.frameLayerIds.set(frame.id, identifiers);
  }

  /** Run one expression in the page and answer its value (a Promise's, once settled), for tests and tools. */
  evaluate(expression: string): Promise<unknown> {
    return this.engine.evaluate(expression);
  }

  /**
   * A frame started (`true`) or stopped (`false`) using location. The GPS comes on with the first
   * use and goes off a little after the last; framed positions are fed over CDP meanwhile.
   * @param on
   */
  async locationInUse(on: boolean): Promise<void> {
    if (on) await this.location.start();
    else this.location.stop();
  }

  /**
   * One position from the modem's GPS for a caller that is not a frame, or null when none comes
   * within `timeoutMs`.
   * @param timeoutMs
   */
  locateOnce(timeoutMs: number): Promise<{ latitude: number; longitude: number } | null> {
    return this.location.locateOnce(timeoutMs);
  }

  /**
   * The system's Location switch: off stops the GPS at once and clears frames' positions; on
   * resumes while users or holds are counted.
   * @param on
   */
  setLocation(on: boolean): Promise<void> {
    return this.location.setEnabled(on);
  }

  /**
   * Choose where position comes from: the modem's GPS or a fixed place the person set.
   * @param input
   */
  setLocationSource(input: LocationSourceChoice): Promise<void> {
    return this.location.setLocationSource(input);
  }

  /** The Location switch, its source mode, whether a GPS source exists and whether the GPS is powered now. */
  locationStatus(): LocationStatus {
    return this.location.status();
  }

  /**
   * Set a frame origin's permission in every browser context controlled frames live in, and keep it
   * for contexts that appear later. The page decides; this only arranges the engine's answer. An
   * invalid origin, permission or setting is refused with an error.
   * @param origin a bare http(s) origin
   * @param permission carlOS's "location", "clipboard-read" or "notifications"
   * @param setting "granted" or "denied"
   */
  async framePermission(origin: string, permission: string, setting: string): Promise<void> {
    const parsed = parseFramePermission(origin, permission, setting);
    if (parsed === null) throw new Error("framePermission: invalid origin, permission or setting");
    this.framePermissions.set(parsed.origin + " " + parsed.name, parsed);
    process.stderr.write("carlos-shell: permission " + parsed.origin + " " + this.engine.permissionName(parsed.name) + " " + parsed.setting + "\n");
    if (this.cdp === null) return;
    for (const context of this.deniedContexts) await this.engine.setPermission(parsed.origin, parsed.name, parsed.setting, context);
  }

  /**
   * Forget everything a site stored: cache, cookies, storage, service workers. The uninstall does
   * this before the site can be added again, so it starts clean.
   */
  clearSiteData(origin: string): Promise<void> {
    return this.engine.clearOrigin(origin);
  }

  /**
   * Clear everything in a controlled frame's own partition: cookies, storage, cache and service
   * workers. A briefly created frame with the same partition lets the page clear it even when the
   * app's window is already gone, which CDP's origin-only clear does not reach.
   * @param partition
   * @param url
   */
  clearPartition(partition: string, url: string): Promise<void> {
    return this.engine.clearPartition(partition, url);
  }

  /** The identity for one mode: the browser's own Chrome on desktop, Android Chrome on a phone. */
  private async identityOf(mode: "mobile" | "desktop"): Promise<FrameIdentity> {
    if (mode === "mobile") return mobileIdentity(this.page.userAgent);
    return { userAgent: this.page.userAgent, metadata: await this.awaitHints() };
  }

  /** The identities a controlled frame can present, and the machine's default. */
  async frameIdentities(): Promise<FrameIdentities> {
    return {
      default: this.mobile ? "mobile" : "desktop",
      desktop: await this.identityOf("desktop"),
      mobile: await this.identityOf("mobile"),
    };
  }

  /**
   * Set one framed page's identity before the shell navigates it, by the shell's marker on its
   * frame document. A site or installed app can ask for desktop Chrome on a phone (WhatsApp Web)
   * while the rest of the machine keeps the mobile identity.
   */
  async setFrameAgent(tag: string, mode: string): Promise<boolean> {
    const cdp = this.cdp;
    const frames = this.frames;
    if (cdp === null || frames === null || tag.length === 0 || (mode !== "mobile" && mode !== "desktop")) return false;
    const frame = await frames.frameByTag(tag);
    if (frame === null) return false;
    try {
      const identity = await this.identityOf(mode);
      await frame.setIdentity({ userAgent: identity.userAgent, hints: identity.metadata });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Install a Light app's companion page script into the tagged frame while it is still on
   * about:blank, listening for its messages and remembering the frame for the app; false when
   * anything is missing.
   */
  async openAppPage(tag: string, app: string): Promise<boolean> {
    try {
      const cleanTag = appPageTag(tag);
      if (cleanTag === null || app.length === 0) return false;
      if (this.cdp === null || this.frames === null) return false;
      const page = this.pageOf(app);
      if (page === null) return false;
      let origin = "";
      try {
        origin = new URL(page.entry).origin;
      } catch {
        return false;
      }
      if (origin.length === 0 || origin === "null") return false;
      const script = appPageScript(readLightBundleFile(app, page.script, APP_PAGE_SCRIPT_MAX));
      if (script === null) return false;
      const frames = this.frames;
      const frame = await frames.frameByTag(cleanTag);
      if (frame === null) return false;
      const former = this.appPageFrames.get(app);
      if (former !== undefined) {
        this.appPageFrames.delete(app);
        let present = false;
        for (const current of frames.all()) {
          if (current.id === former.frame.id) {
            present = true;
            break;
          }
        }
        if (present && former.scriptId.length > 0) {
          try {
            await former.frame.removePageScript(former.scriptId);
          } catch {
            // The session may have gone; a new one starts with no script.
          }
        }
      }
      await frame.binding(APP_PAGE_BINDING, (payload) => this.onAppPageBinding(app, frame, origin, payload));
      const scriptId = await frame.addPageScript(appPageSource(origin, script));
      await frame.keepAwake();
      this.appPageFrames.set(app, { frame, scriptId, origin });
      return true;
    } catch {
      return false;
    }
  }

  /** Deliver a message to an app's companion page frame, false when there is none, its script is not there yet, or the message is too big. */
  async sendAppPage(app: string, text: string): Promise<boolean> {
    const entry = this.appPageFrames.get(app);
    if (entry === undefined) return false;
    const message = appPageText(text);
    if (message === null) return false;
    try {
      return (await entry.frame.evaluate(appPageReceiveExpression(message))) === true;
    } catch {
      return false;
    }
  }

  /** Hear one message from a companion page frame, queued per frame so a slow URL read keeps its order. */
  private onAppPageBinding(app: string, frame: Frame, origin: string, payload: string): void {
    const text = appPagePayload(payload);
    if (text === null) return;
    const previous = this.appPageQueue.get(frame.id) ?? Promise.resolve();
    const task = previous.then(
      () => this.deliverAppPage(app, frame, origin, text),
      () => undefined,
    ).catch(() => undefined);
    this.appPageQueue.set(frame.id, task);
    void task.then(() => {
      if (this.appPageQueue.get(frame.id) === task) this.appPageQueue.delete(frame.id);
    });
  }

  /** Emit a companion page's message only from the frame remembered for the app and on its entry's origin. */
  private async deliverAppPage(app: string, frame: Frame, origin: string, text: string): Promise<void> {
    const entry = this.appPageFrames.get(app);
    if (entry === undefined || entry.frame.id !== frame.id) return;
    const url = await frame.url();
    if (url === null) return;
    let current = "";
    try {
      current = new URL(url).origin;
    } catch {
      return;
    }
    if (current !== origin) return;
    const still = this.appPageFrames.get(app);
    if (still === undefined || still.frame.id !== frame.id) return;
    this.emit("appPage", { app, text });
  }

  /** Forget any companion page frame that went away. */
  private forgetAppPageFrame(frame: Frame): void {
    for (const [app, entry] of this.appPageFrames) {
      if (entry.frame.id === frame.id) this.appPageFrames.delete(app);
    }
    this.appPageQueue.delete(frame.id);
  }

  /** @param text */
  insertText(text: string): Promise<boolean> {
    return this.engine.insertText(text);
  }

  /** @param key @param modifiers the CDP bitmask: Alt 1, Ctrl 2, Meta 4, Shift 8 */
  pressKey(key: string, modifiers: number): Promise<boolean> {
    return this.engine.pressKey(key, modifiers);
  }

  /**
   * Print the page of the controlled frame carrying `tag` to a PDF in Documents.
   * @param tag the shell's marker on the frame's document
   * @param title the page's title, used for the file name
   */
  async printPage(tag: string, title: string): Promise<string> {
    const cdp = this.cdp;
    const frames = this.frames;
    if (cdp === null || frames === null) throw new Error("the browser is not started");
    let frame: Frame | null = null;
    for (const candidate of frames.all()) {
      if ((await candidate.tag()) === tag) {
        frame = candidate;
        break;
      }
    }
    if (frame === null) throw new Error("no frame has that tag");
    const bytes = await frame.print();
    const dir = join(this.homeDir, "Documents");
    mkdirSync(dir, { recursive: true });
    const base = pdfBaseName(title);
    let file = join(dir, base + ".pdf");
    let suffix = 2;
    while (existsSync(file)) {
      file = join(dir, base + " (" + String(suffix) + ").pdf");
      suffix += 1;
    }
    writeFileSync(file, bytes);
    return file;
  }

  /** What the engine reports about the GPU. */
  gpuInfo(): Promise<GpuInfo> {
    return this.engine.gpu();
  }

  /** Wait for the shell page's hints, at most five seconds; null if they are still unknown. */
  /**
   * The identity a controlled frame gets before it may run: the shell page's own client hints, or,
   * when they have not come within 20 s, a plain one made from the user agent. Never none: a frame
   * let run without an override sends Chromium's ControlledFrame brand to every site it loads.
   */
  async awaitHints(): Promise<Record<string, unknown>> {
    const hints = this.page.hints;
    if (hints !== null && this.page.userAgentMetadata === null) {
      const metadata = await Promise.race([hints, pause(20000).then(() => null)]);
      if (metadata !== null) return metadata;
    }
    if (this.page.userAgentMetadata !== null) return this.page.userAgentMetadata;
    if (!this.fallbackLogged) {
      this.fallbackLogged = true;
      process.stderr.write("carlos-shell: the shell page's client hints are late; frames get an identity made from the user agent\n");
    }
    return fallbackMetadata(this.page.userAgent);
  }

  /** A file in the downloads directory that no other download has claimed yet. */
  downloadPath(name: string): string {
    const safe = safeFileName(name);
    const chosen = safe.length > 0 ? safe : "download";
    const extension = extname(chosen);
    const stem = extension.length > 0 ? chosen.slice(0, chosen.length - extension.length) : chosen;
    let candidate = join(this.downloadsDir, chosen);
    let suffix = 1;
    while (existsSync(candidate) || this.downloadReserved.has(candidate)) {
      candidate = join(this.downloadsDir, stem + " (" + String(suffix) + ")" + extension);
      suffix += 1;
    }
    this.downloadReserved.add(candidate);
    return candidate;
  }

  /**
   * Downloads come from controlled frames only: the browser context denies them, and each
   * webview target is allowed its own download path when it attaches (ChromiumFrames). The
   * backend then names the file itself, so a server's `../../evil.txt` cannot leave the
   * directory. Browser.downloadProgress reports the temporary path; it is renamed once complete.
   */
  downloadsPolicy(): DownloadPolicy {
    return {
      into: this.downloadsDir,
      headerName: (value) => safeFileName(dispositionName(value)),
      path: (suggested) => this.downloadPath(suggested),
      release: (file) => {
        this.downloadReserved.delete(file);
      },
      on: (event) => this.emit("download", event),
    };
  }

  /** Keep the pinned sites' hosts; frames attached from now on get them in their notification layer. */
  setNotifyHosts(hosts: unknown[]): void {
    const next: string[] = [];
    for (const host of hosts) {
      if (typeof host !== "string" || host.length === 0) continue;
      const lower = host.toLowerCase();
      if (!next.includes(lower)) next.push(lower);
    }
    this.notifyHosts = next;
    const frames = this.frames;
    if (frames === null) return;
    // A frame that attached before the page named its sites still gets the binding; the page
    // sends the layers again after this call.
    for (const frame of frames.all()) {
      void frame.binding(NOTIFY_BINDING, (payload) => this.onSiteBinding(frame, payload)).catch(() => undefined);
    }
  }

  /** Install the page's scriptlets into one frame, replacing the previous script if any. */
  private async installPageScript(frame: Frame): Promise<void> {
    const frames = this.frames;
    const previous = frames?.pageScriptIds.get(frame.id);
    if (previous !== undefined) {
      frames?.pageScriptIds.delete(frame.id);
      try {
        await frame.removePageScript(previous);
      } catch {
        // The session may have gone; a new one starts with no script.
      }
    }
    const source = pageScriptsSource(this.pageScripts);
    if (source.length === 0) return;
    const identifier = await frame.addPageScript(source);
    if (identifier.length > 0) frames?.pageScriptIds.set(frame.id, identifier);
  }

  /** Keep the page's scriptlets; frames attached from now on get them before their first document. */
  setPageScripts(raw: unknown): void {
    const list: PageScript[] = [];
    if (Array.isArray(raw)) {
      for (const entry of raw) {
        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
        const record = entry as Record<string, unknown>;
        const domains: string[] = [];
        if (Array.isArray(record["domains"])) {
          for (const value of record["domains"]) {
            if (typeof value !== "string" || value.length === 0) continue;
            const domain = value.toLowerCase().trim();
            if (domain.length === 0 || domain.length > 253) continue;
            if (!domains.includes(domain)) domains.push(domain);
          }
        }
        const code = typeof record["code"] === "string" ? record["code"] : "";
        if (code.length === 0 || code.length > PAGE_SCRIPT_CODE_MAX) continue;
        if (list.length >= PAGE_SCRIPTS_MAX) break;
        list.push({ domains, code });
      }
    }
    this.pageScripts = list;
    const frames = this.frames;
    if (frames === null) return;
    for (const frame of frames.all()) {
      void this.installPageScript(frame).then(() => {
        const source = pageScriptsSource(this.pageScripts);
        if (source.length === 0) return;
        return frame.evaluate(source);
      }).catch(() => undefined);
    }
  }

  /** Keep the page's main-world layers; frames attached from now on get them before their first document. */
  setFrameLayers(raw: unknown): void {
    const list: FrameLayer[] = [];
    if (Array.isArray(raw)) {
      for (const entry of raw) {
        if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
        const record = entry as Record<string, unknown>;
        const name = typeof record["name"] === "string" ? record["name"] : "";
        const code = typeof record["code"] === "string" ? record["code"] : "";
        if (!/^[a-z0-9-]{1,64}$/.test(name)) continue;
        if (code.length === 0 || code.length > FRAME_LAYER_CODE_MAX) continue;
        if (list.length >= FRAME_LAYERS_MAX) break;
        list.push({ name, code });
      }
    }
    this.frameLayers = list;
    this.frameLayersSent = true;
    const waiters = this.frameLayersWaiters;
    this.frameLayersWaiters = [];
    for (const waiter of waiters) waiter();
    const frames = this.frames;
    if (frames === null) return;
    for (const frame of frames.all()) {
      void this.updateFrameLayers(frame).catch(() => undefined);
    }
  }

  /** Replace an existing frame's layer scripts and run each layer's code once in it. */
  private async updateFrameLayers(frame: Frame): Promise<void> {
    await this.installFrameLayers(frame);
    for (const layer of this.frameLayers) {
      try {
        await frame.evaluate(layer.code);
      } catch {
        // The session may have gone.
      }
    }
  }

  /**
   * A controlled frame's notification: the origin comes from the frame's URL, never the payload,
   * and a frame whose host the page did not name is ignored.
   * @param frame the frame whose binding fired
   * @param payload the binding's payload
   */
  onSiteBinding(frame: Frame, payload: string): void {
    void frame.url().then((url) => {
      if (url === null) return;
      const event = siteNotification(this.notifyHosts, url, payload, Date.now());
      if (event === null) return;
      let app = "";
      for (const [id, entry] of this.appPageFrames) if (entry.frame.id === frame.id) app = id;
      this.emit("siteNotification", { ...event, app });
    }).catch(() => undefined);
  }

  /** A frame of the page's rpc channel, to the page; dropped while Chromium is not running or the page has no channel yet (rpc answers only what it was asked, and a late page asks again). */
  toPort(data: unknown): void {
    if (!this.running) return;
    const json = JSON.stringify(data) ?? "null";
    this.page.send(json);
  }
}

export const shellService = (app: ChromiumApp): Service =>
  defineService({
    name: "shell",
    methods: [
      method("blocklist", ["number"], (args) => {
        const from = Math.max(0, Math.floor(args.num(0)));
        return Promise.resolve(app.blocking() ? readBlocklistPiece(app.blocklistPath, from) : "");
      }),
      method("filters", ["number"], (args) => {
        const from = Math.max(0, Math.floor(args.num(0)));
        return Promise.resolve(app.blocking() ? readFiltersPiece(app.filtersPath, from) : "");
      }),
      method("setPageScripts", ["value"], (args) => {
        app.setPageScripts(args.value(0));
        return Promise.resolve(true);
      }),
      method("setFrameLayers", ["value"], (args) => {
        app.setFrameLayers(args.value(0));
        return Promise.resolve(true);
      }),
      method("frameIdentities", [], () => app.frameIdentities()),
      method("setFrameAgent", ["string", "string"], (args) => app.setFrameAgent(args.str(0), args.str(1))),
      method("openAppPage", ["string", "string"], (args) => app.openAppPage(args.str(0), args.str(1))),
      method("sendAppPage", ["string", "string"], (args) => app.sendAppPage(args.str(0), args.str(1))),
      method("locationInUse", ["boolean"], (args) => app.locationInUse(args.bool(0))),
      method("locateOnce", ["number"], (args) => app.locateOnce(args.num(0))),
      method("setLocation", ["boolean"], (args) => app.setLocation(args.bool(0))),
      method("setLocationSource", ["value"], (args) => app.setLocationSource(args.value(0) as LocationSourceChoice)),
      method("locationStatus", [], () => app.locationStatus()),
      method("cameraUrl", [], () => {
        const camera = app.camera;
        return Promise.resolve(camera !== undefined && app.iwaServer !== null && app.serverOrigin.length > 0 ? app.serverOrigin + "/camera/?k=" + camera.token : "");
      }),
      method("musicStream", ["string"], (args) => {
        const music = app.music;
        const id = args.str(0);
        return Promise.resolve(music !== undefined && app.iwaServer !== null && app.serverOrigin.length > 0 ? music.url(id, app.serverOrigin) : "");
      }),
      method("setNotifyHosts", ["strings"], (args) => {
        app.setNotifyHosts(args.strings(0));
        return Promise.resolve(true);
      }),
      method("insertText", ["string"], (args) => app.insertText(args.str(0))),
      method("pressKey", ["string", "number"], (args) => app.pressKey(args.str(0), args.num(1))),
      method("printPage", ["string", "string"], (args) => app.printPage(args.str(0), args.str(1))),
      method("gpuInfo", [], () => app.gpuInfo()),
      method("systemInfo", [], () => {
        const info: SystemInfo = { hostname: hostname(), uptime: uptime(), kernel: release() };
        const value: unknown = info;
        return Promise.resolve(value);
      }),
    ],
    events: ["open", "download", "siteNotification", "appPage", "screen", "powerHold", "volumeKey", "screenshot", "screenshotPrepare", "screenFading", "shortcut", "tick"],
  });
