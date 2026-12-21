/**
 * @file ChromiumApp: light's desktop bridge on top of a Chromium driven over the DevTools
 * protocol. It serves the page over loopback with light's asset server, starts Chromium through
 * chromium-launch with --remote-debugging-pipe, attaches to the page target, installs light's
 * init script and a call shim at document start, and then carries `$ready`, `$log`, `$emit` and
 * the registered methods between the page and the backend. The public surface mirrors
 * `DesktopApp` where it applies.
 */
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import { hostname, release, uptime } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import type { ChildProcess } from "node:child_process";
import { whileLocked } from "@carlos/models/while-locked.ts";
import { initScript } from "../light/packages/light/native/desktop/init.js";
import { createAssetServer, type AssetServer } from "../light/packages/light/native/desktop/server.js";
import { Cdp } from "./cdp.ts";
import { launchChromium } from "./chromium.ts";
import { createIwaServer, type IwaServer } from "./iwa.ts";
import type { Camera } from "./camera.ts";
import type { Music } from "./music.ts";
import { readBlocking } from "./settings.ts";
import { formMode, readForm } from "../host/form.ts";
import { readJson, writeJson } from "../host/json-file.ts";
import { NOTIFY_BINDING, notificationShim, siteNotification } from "./notify.ts";
import { accessShim, parseFramePermission, type FramePermission } from "./access.ts";
import { Location } from "./location.ts";
import { BridgePort, portShim } from "./port.ts";
import { WebMcp, readFrameTag } from "./webmcp.ts";
import { defineService, method, type Service } from "../host/service.ts";
import type { FrameIdentities, FrameIdentity, GpuInfo, LocationSourceChoice, LocationStatus, PageScript, SystemInfo } from "../contract.ts";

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

/**
 * Chromium keeps only the last --enable-features and the last --disable-features it is given: the
 * session's own (the phone's overlay scrollbars) join the shell's instead of replacing them. Answers
 * the two merged flags (disabled is "" when there is none) and the rest.
 */
export const mergeFeatures = (
  base: string[],
  flags: string[],
  disabledBase: string[] = [],
): { features: string; disabled: string; rest: string[] } => {
  const features = [...base];
  const disabled = [...disabledBase];
  const rest: string[] = [];
  for (const flag of flags) {
    const list = flag.startsWith("--enable-features=") ? features : flag.startsWith("--disable-features=") ? disabled : null;
    if (list === null) {
      rest.push(flag);
      continue;
    }
    for (const name of flag.slice(flag.indexOf("=") + 1).split(",")) {
      if (name.length > 0 && !list.includes(name)) list.push(name);
    }
  }
  return {
    features: "--enable-features=" + features.join(","),
    disabled: disabled.length > 0 ? "--disable-features=" + disabled.join(",") : "",
    rest,
  };
};

/** The main frame's URL inside a Page.getFrameTree reply, or null. */
const frameTreeUrl = (result: Record<string, unknown>): string | null => {
  const tree = result["frameTree"];
  if (typeof tree !== "object" || tree === null || Array.isArray(tree)) return null;
  const frame = (tree as Record<string, unknown>)["frame"];
  if (typeof frame !== "object" || frame === null || Array.isArray(frame)) return null;
  const url = (frame as Record<string, unknown>)["url"];
  return typeof url === "string" ? url : null;
};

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

/** The call side the page sees at document start; replies come back as `__desktopReply`. */
export const callShim = `(() => {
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

/**
 * One script for `Page.addScriptToEvaluateOnNewDocument`: a page scriptlet runs in the page's main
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

/** One download the backend is tracking, keyed by DevTools' guid. */
interface DownloadRecord {
  url: string;
  file: string;
  received: number;
  total: number;
}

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
  /** The IWA server's port; 0 picks one (tests). The image fixes one: see createIwaServer. */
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
}

/**
 * Client hints for Chrome on Linux made from a user agent string ("... Chrome/157.0.0.0 ..."), for
 * when the real ones cannot be read: Chromium's plain brands, never the ControlledFrame one.
 * @param userAgent
 */
/** What the backend prints in a controlled frame once it has given the frame its identity. */
export const FRAME_READY = "__carlos_frame_ready__";

export const fallbackMetadata = (userAgent: string): Record<string, unknown> => {
  const match = /Chrome\/([0-9]+)\.([0-9.]+)/.exec(userAgent);
  const major = match !== null ? match[1] : "0";
  const full = match !== null ? match[1] + "." + match[2] : "0.0.0.0";
  const arm = /aarch64|arm/i.test(userAgent);
  return {
    brands: [{ brand: "Chromium", version: major }, { brand: "Not_A Brand", version: "24" }],
    fullVersionList: [{ brand: "Chromium", version: full }, { brand: "Not_A Brand", version: "24.0.0.0" }],
    platform: "Linux",
    platformVersion: "",
    architecture: arm ? "arm" : "x86",
    bitness: "64",
    model: "",
    mobile: false,
    wow64: false,
  };
};

/**
 * The mobile Chrome identity a phone's frames present: Android Chrome's reduced user agent and
 * client hints, with the browser's own Chrome version. Sites that serve a desktop layout to Linux
 * Chrome (YouTube is one) then serve their phone layout, which fits a phone's width.
 * @param userAgent the browser's own user agent
 */
export const mobileIdentity = (userAgent: string): { userAgent: string; metadata: Record<string, unknown> } => {
  const match = /Chrome\/([0-9]+)\.([0-9.]+)/.exec(userAgent);
  const major = match !== null ? match[1] : "0";
  const full = match !== null ? match[1] + "." + match[2] : "0.0.0.0";
  return {
    userAgent: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + full + " Mobile Safari/537.36",
    metadata: {
      brands: [{ brand: "Chromium", version: major }, { brand: "Not_A Brand", version: "24" }],
      fullVersionList: [{ brand: "Chromium", version: full }, { brand: "Not_A Brand", version: "24.0.0.0" }],
      platform: "Android",
      platformVersion: "15.0.0",
      architecture: "arm",
      bitness: "64",
      model: "K",
      mobile: true,
      wow64: false,
    },
  };
};

/** The Windows virtual key code of every KeyName the shell's keyboard presses. */
const KEY_CODES: Readonly<Record<string, number>> = {
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  Escape: 27,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Insert: 45,
  Delete: 46,
  F1: 112,
  F2: 113,
  F3: 114,
  F4: 115,
  F5: 116,
  F6: 117,
  F7: 118,
  F8: 119,
  F9: 120,
  F10: 121,
  F11: 122,
  F12: 123,
};

/** The US layout code and Windows virtual key code of a printable character with one. */
const CHAR_KEYS: Readonly<Record<string, [string, number]>> = {
  " ": ["Space", 32],
  "`": ["Backquote", 192],
  "~": ["Backquote", 192],
  "-": ["Minus", 189],
  "_": ["Minus", 189],
  "=": ["Equal", 187],
  "+": ["Equal", 187],
  "[": ["BracketLeft", 219],
  "{": ["BracketLeft", 219],
  "]": ["BracketRight", 221],
  "}": ["BracketRight", 221],
  "\\": ["Backslash", 220],
  "|": ["Backslash", 220],
  ";": ["Semicolon", 186],
  ":": ["Semicolon", 186],
  "'": ["Quote", 222],
  "\"": ["Quote", 222],
  ",": ["Comma", 188],
  "<": ["Comma", 188],
  ".": ["Period", 190],
  ">": ["Period", 190],
  "/": ["Slash", 191],
  "?": ["Slash", 191],
  "!": ["Digit1", 49],
  "@": ["Digit2", 50],
  "#": ["Digit3", 51],
  "$": ["Digit4", 52],
  "%": ["Digit5", 53],
  "^": ["Digit6", 54],
  "&": ["Digit7", 55],
  "*": ["Digit8", 56],
  "(": ["Digit9", 57],
  ")": ["Digit0", 48],
};

/** One key as CDP's Input.dispatchKeyEvent takes it. */
interface KeyInfo {
  key: string;
  code: string;
  keyCode: number;
}

/** A KeyName or a single printable character as its CDP key, code and Windows virtual key code; null otherwise. */
const keyInfo = (key: string): KeyInfo | null => {
  if (Object.prototype.hasOwnProperty.call(KEY_CODES, key)) return { key, code: key, keyCode: KEY_CODES[key] ?? 0 };
  const chars = Array.from(key);
  if (chars.length !== 1) return null;
  const ch = chars[0] ?? "";
  if (ch.length === 0 || /[\u0000-\u001f\u007f]/.test(ch)) return null;
  if (/^[a-zA-Z]$/.test(ch)) return { key, code: "Key" + ch.toUpperCase(), keyCode: ch.toUpperCase().charCodeAt(0) };
  if (/^[0-9]$/.test(ch)) return { key, code: "Digit" + ch, keyCode: ch.charCodeAt(0) };
  const mapped = CHAR_KEYS[ch];
  if (mapped !== undefined) return { key, code: mapped[0], keyCode: mapped[1] };
  return { key, code: "", keyCode: 0 };
};

/** `isolated-app://<base32>` as the canonical `isolated-app://<base32>/` origin, or "" for anything else. */
export const canonicalShellOrigin = (value: string): string => {
  const trimmed = value.trim();
  if (!/^isolated-app:\/\/[a-z2-7]+\/?$/.test(trimmed)) return "";
  return trimmed.endsWith("/") ? trimmed : trimmed + "/";
};

/** The shell origin recorded under the state folder, or "" when there is none or it is not an IWA origin. */
export const readShellOrigin = (stateDir: string): string => {
  const stored = readJson(join(stateDir, "shell-origin"));
  if (stored === null || typeof stored !== "object" || Array.isArray(stored)) return "";
  const value = (stored as Record<string, unknown>)["origin"];
  return typeof value === "string" ? canonicalShellOrigin(value) : "";
};

/** Record the shell origin under the state folder, atomically, once its page has connected. */
export const writeShellOrigin = (stateDir: string, origin: string): void => {
  const canonical = canonicalShellOrigin(origin);
  if (canonical.length === 0) return;
  try {
    writeJson(join(stateDir, "shell-origin"), { origin: canonical });
  } catch (error) {
    process.stderr.write("carlos-shell: could not record the shell's origin: " + String(error) + "\n");
  }
};

/**
 * Which shell origin to reuse at startup. The recorded origin wins whenever the profile still
 * holds it; without a usable record the first origin the profile holds is reused (and recorded
 * once it starts). An empty answer means install a fresh copy.
 * @param recorded the origin in carlOS's state folder
 * @param origins the isolated-app origins in the profile's Preferences
 */
export const chooseShellOrigin = (recorded: string, origins: string[]): string => {
  const candidates: string[] = [];
  for (const origin of origins) {
    const canonical = canonicalShellOrigin(origin);
    if (canonical.length > 0 && !candidates.includes(canonical)) candidates.push(canonical);
  }
  const known = canonicalShellOrigin(recorded);
  if (known.length > 0 && candidates.includes(known)) return known;
  return candidates[0] ?? "";
};

/** The shell IWA origins a profile's Preferences record, each once, in the order they appear. */
const installedOrigins = (userDataDir: string): string[] => {
  let text = "";
  try {
    text = readFileSync(join(userDataDir, "Default", "Preferences"), "utf8");
  } catch {
    return [];
  }
  const found: string[] = [];
  for (const match of text.matchAll(/isolated-app:\/\/([a-z2-7]+)/g)) {
    const origin = "isolated-app://" + match[1] + "/";
    if (!found.includes(origin)) found.push(origin);
  }
  return found;
};

/**
 * Forget a failed install's origin in a profile's Preferences, so the next launch does not reuse
 * an app that was never finished and installs a clean one instead.
 * @param userDataDir
 * @param origin
 */
const forgetOrigin = (userDataDir: string, origin: string): void => {
  const file = join(userDataDir, "Default", "Preferences");
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8")) as unknown;
  } catch {
    return;
  }
  const scrub = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(scrub);
    if (value === null || typeof value !== "object") return value;
    const kept: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith(origin)) continue;
      kept[key] = scrub(item);
    }
    return kept;
  };
  try {
    writeFileSync(file, JSON.stringify(scrub(parsed)));
  } catch (error) {
    process.stderr.write("carlos-shell: could not forget a failed shell install: " + String(error) + "\n");
  }
};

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

/**
 * The profile preferences carlOS sets before each launch: no Chromium title bar, and the last
 * session restored. Chromium draws its own title bar ("carlOS - os shell") on an app window that
 * is not fullscreen; with "use the system title bar and borders" on, it asks the compositor to
 * decorate instead, and the phone's sway draws none, so no bar shows whether or not fullscreen
 * holds. session.restore_on_startup = 1 is "continue where you left off": Chromium keeps session
 * cookies (no expiry) across a restart when that is set. The shell's launch passes
 * --no-startup-window, so StartupBrowserCreator opens no restored window or tab over it; the
 * preference stays in carlOS's profile, unlike a managed policy that would apply to every
 * Chromium launch on the machine. Set before each launch, as Chromium reads Preferences at start.
 */
export const useSystemFrame = (userDataDir: string): void => {
  const dir = join(userDataDir, "Default");
  const file = join(dir, "Preferences");
  let prefs: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) prefs = parsed as Record<string, unknown>;
  } catch {
    // No profile yet, or one Chromium will rewrite: start from nothing but these preferences.
  }
  const browser = prefs["browser"] !== null && typeof prefs["browser"] === "object" && !Array.isArray(prefs["browser"]) ? (prefs["browser"] as Record<string, unknown>) : {};
  const session = prefs["session"] !== null && typeof prefs["session"] === "object" && !Array.isArray(prefs["session"]) ? (prefs["session"] as Record<string, unknown>) : {};
  const frameChanged = browser["custom_chrome_frame"] !== false;
  const sessionChanged = session["restore_on_startup"] !== 1;
  if (!frameChanged && !sessionChanged) return;
  if (frameChanged) browser["custom_chrome_frame"] = false;
  if (sessionChanged) session["restore_on_startup"] = 1;
  prefs["browser"] = browser;
  prefs["session"] = session;
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(prefs));
  } catch (error) {
    process.stderr.write("carlos-shell: could not set the shell's preferences: " + String(error) + "\n");
  }
};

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
  iwaServer: IwaServer | null;
  /** Whether sites get a phone's mobile Chrome identity. */
  mobile: boolean;
  /** The browser's own user agent and the shell page's client hints, without the ControlledFrame brand. */
  userAgent: string;
  userAgentMetadata: Record<string, unknown> | null;
  /** The shell page's client hints, once read; a frame attached meanwhile waits on it. */
  hints: Promise<void> | null;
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
  cdp: Cdp | null;
  child: ChildProcess | null;
  sessionId: string | null;
  /** The asset server's origin: the only one whose page may call the backend. */
  origin: string;
  /** The shell's loopback server (the present web directory), where the Camera page lives. */
  serverOrigin: string;
  /** The page's main frame; its id is the target's. */
  mainFrameId: string | null;
  /** The JavaScript contexts allowed to call: the main frame's default one, at `origin`. */
  trusted: Set<number>;
  /** Browser contexts whose site permissions were denied already. */
  deniedContexts: Set<string>;
  /** The frame permissions the page set, by origin and Chromium name; kept for contexts yet to come. */
  framePermissions: Map<string, FramePermission>;
  /** The fallback identity was announced once. */
  fallbackLogged: boolean;
  /** Controlled frame targets: the only ones allowed to download (see watchDownloads). */
  webviewSessions: Set<string>;
  /** Whether Chromium is launched with the WebMCP feature and the frames' tools are gathered. */
  webmcpEnabled: boolean;
  /** The tools the controlled frames' pages register, and their calls. */
  webmcp: WebMcp;
  /** The modem's GPS, fed to controlled frames while any of them uses location. */
  location: Location;
  /** File names seen in Content-Disposition headers, by response URL. */
  downloadNames: Map<string, string>;
  downloads: Map<string, DownloadRecord>;
  /** Names already handed out but not yet on disk, so two downloads never pick the same file. */
  downloadReserved: Set<string>;
  /** The hosts-format blocklist the page blocks from; "" for none. */
  blocklistPath: string;
  /** The filter list the page reads for network, cosmetic and scriptlet rules; "" for none. */
  filtersPath: string;
  /** Main-world scriptlets the page asked for, by page host; installed into each frame before its first document. */
  pageScripts: PageScript[];
  /** The script identifier installed in each frame session, so an update replaces it. */
  pageScriptIds: Map<string, string>;
  /** A shell frame marker to the webview session carrying it, so the page can set that frame's identity. */
  frameSessions: Map<string, string>;
  /** The hosts of the pinned sites whose notifications are caught; set by the page at startup. */
  notifyHosts: string[];
  /** The settings file that says whether blocking is on. */
  settingsPath: string;
  /** carlOS's state folder, where the shell's chosen origin is recorded. */
  stateDir: string;
  /** Whether sites' ads and trackers are blocked; the backend hands in the person's setting. */
  blocking: () => boolean;

  constructor(options: ChromiumAppOptions) {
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
    this.userAgent = "";
    this.userAgentMetadata = null;
    this.hints = null;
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
    this.cdp = null;
    this.child = null;
    this.sessionId = null;
    this.origin = "";
    this.serverOrigin = "";
    this.mainFrameId = null;
    this.trusted = new Set();
    this.deniedContexts = new Set();
    this.framePermissions = new Map();
    this.fallbackLogged = false;
    this.webviewSessions = new Set();
    this.webmcpEnabled = options.webmcp !== false;
    this.webmcp = new WebMcp({ emit: (event) => this.emit("webmcp", event) });
    this.location = new Location({
      log: (text) => process.stderr.write("carlos-shell: " + text + "\n"),
      frames: {
        sessions: () => this.webviewSessions,
        send: (sessionId, method, params) => {
          const cdp = this.cdp;
          if (cdp === null) return;
          cdp.send(method, params, sessionId).catch((error: Error) => {
            process.stderr.write("carlos-shell: a frame's position could not be set: " + error.message + "\n");
          });
        },
      },
    });
    this.downloadNames = new Map();
    this.downloads = new Map();
    this.downloadReserved = new Set();
    this.blocklistPath = options.blocklist ?? "";
    this.filtersPath = options.filters ?? "";
    this.pageScripts = [];
    this.pageScriptIds = new Map();
    this.frameSessions = new Map();
    this.notifyHosts = [];
    this.settingsPath = options.settings ?? argValue("--settings") ?? "/var/lib/carlos/settings.json";
    this.stateDir = options.stateDir ?? dirname(this.userDataDir);
    this.blocking = () => readBlocking(this.settingsPath);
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
      this.iwaServer = createIwaServer(
        this.webDir,
        this.lightDir,
        this.iwaPort,
        (server) => {
          if (!this.running) return;
          this.serverOrigin = new URL(server.url()).origin;
          this.openIwa(server.url()).then(undefined, (error: Error) => {
            process.stderr.write("carlos-shell: " + error.message + "\n");
            this.close();
          });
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
        this.origin = new URL(url).origin;
        this.serverOrigin = this.origin;
        this.open(url).then(undefined, (error: Error) => {
          process.stderr.write("carlos-shell: " + error.message + "\n");
          this.close();
        });
      }
    });
  }

  /** Close the browser and stop the asset server. */
  quit(): void {
    if (!this.running) return;
    const cdp = this.cdp;
    if (cdp !== null && !cdp.closed) cdp.send("Browser.close").then(undefined, () => undefined);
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

  /** Close a startup attempt's Chromium and forget its per-launch state before another tries. */
  async stopChromium(): Promise<void> {
    const cdp = this.cdp;
    const child = this.child;
    this.cdp = null;
    this.child = null;
    this.sessionId = null;
    this.mainFrameId = null;
    this.ready = false;
    this.trusted.clear();
    this.webviewSessions.clear();
    this.pageScriptIds.clear();
    this.frameSessions.clear();
    this.deniedContexts.clear();
    this.hints = null;
    this.userAgentMetadata = null;
    if (cdp !== null && !cdp.closed) {
      try {
        await cdp.send("Browser.close", {}, undefined, 2000);
      } catch {
        // The pipe may already be gone; the process is made to exit below.
      }
    }
    if (child === null || child.exitCode !== null) return;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      child.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
      child.kill("SIGTERM");
    });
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

  /** @param url */
  async open(url: string): Promise<void> {
    const launched = launchChromium({
      launcher: this.launcher,
      chromium: this.chromium,
      args: ["--remote-debugging-pipe", "--user-data-dir=" + this.userDataDir, "--no-first-run", "--no-default-browser-check", ...this.flags],
    });
    this.cdp = launched.cdp;
    this.child = launched.child;
    this.child.on("exit", () => {
      if (this.child === launched.child) this.close();
    });
    this.watchDownloads(launched.cdp);
    this.cdp.on("Runtime.bindingCalled", (params, sessionId) => {
      if (sessionId === this.sessionId) this.onBinding(params, sessionId);
      else if (typeof sessionId === "string") this.onSiteBinding(params, sessionId);
    });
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
    const origins = installedOrigins(this.userDataDir);
    const recorded = readShellOrigin(this.stateDir);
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
            const created = installedOrigins(this.userDataDir).filter((origin) => !preserved.has(canonicalShellOrigin(origin)));
            for (const origin of created) forgetOrigin(this.userDataDir, origin);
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
      writeShellOrigin(this.stateDir, active);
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
    useSystemFrame(this.userDataDir);
    // SkipListAccountsWithoutGaiaCookies: Chromium asks accounts.google.com which Google accounts
    // are signed in, at start and after, even with no Google sign-in anywhere; with it, it asks
    // only once the person has signed in to Google in a site. AimEnabled: Google's AI Mode, whose
    // eligibility Chromium fetches from www.google.com at start. PreconnectToSearch: a connection
    // to the default search engine opened ahead (carlOS's own search setting is what the Browser
    // uses). Measured in a carlOS VM (docs/privacy.md).
    const merged = mergeFeatures(
      ["IsolatedWebApps", "IsolatedWebAppDevMode", "SkipListAccountsWithoutGaiaCookies", ...(this.webmcpEnabled ? ["WebMCP"] : [])],
      this.flags,
      ["AimEnabled", "PreconnectToSearch"],
    );
    const launched = launchChromium({
      launcher: this.launcher,
      chromium: this.chromium,
      args: [
        "--remote-debugging-pipe",
        "--user-data-dir=" + this.userDataDir,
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
    this.cdp = launched.cdp;
    this.child = launched.child;
    if (this.webmcpEnabled) this.webmcp.bind(launched.cdp);
    this.child.on("exit", () => {
      if (this.child === launched.child) this.close();
    });
    this.watchDownloads(launched.cdp);
    this.cdp.on("Runtime.bindingCalled", (params, sessionId) => {
      if (sessionId === this.sessionId) this.onBinding(params, sessionId);
      else if (typeof sessionId === "string") this.onSiteBinding(params, sessionId);
    });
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
      const found = await this.isolatedAppTarget(launched.cdp, this.userDataDir, reuse, gone);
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
    await this.autoAttach(launched.cdp);
    await this.denyPermissions(launched.cdp, undefined, STARTUP_CALL_TIMEOUT);
    await this.grantMediaPermissions(launched.cdp);
    // The first load may have started before the bridge was in; reload with it in place.
    await startupSend(launched.cdp, "Page.reload", {}, sessionId);
    // The shell is the screen: its window goes fullscreen (the compositor grants it; headless
    // has no window to speak of, so a refusal is only logged).
    if (!this.windowed) await this.fullscreen(launched.cdp, target.targetId);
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
    });
    await startupSend(cdp, "Runtime.addBinding", { name: "__desktopSend" }, sessionId);
    await startupSend(cdp, "Page.addScriptToEvaluateOnNewDocument", { source: initScript + "\n" + callShim + "\n" + portShim }, sessionId);
  }

  /**
   * Every permission a site could ask for is denied up front, for every origin: in the real
   * window a request otherwise waits for a prompt the app window does not have (the page's
   * permissionrequest never fires there), and the site hangs on "asking". A prompt of the
   * shell's own will later allow one site at a time over the same call.
   * @param cdp
   * @param browserContextId
   * @param timeoutMs how long each call may take; 0 waits forever
   */
  async denyPermissions(cdp: Cdp, browserContextId?: string, timeoutMs = 0): Promise<void> {
    const names = [
      "geolocation", "notifications", "microphone", "camera", "midi", "clipboard-read",
      "payment-handler", "idle-detection", "display-capture", "window-management", "background-sync",
      "persistent-storage", "accelerometer", "gyroscope", "magnetometer", "local-fonts",
    ];
    for (const name of names) {
      try {
        const params: Record<string, unknown> = { permission: { name }, setting: "denied" };
        if (browserContextId !== undefined) params["browserContextId"] = browserContextId;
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
   * @param cdp
   */
  async grantMediaPermissions(cdp: Cdp): Promise<void> {
    const origin = this.origin;
    if (!origin.startsWith("isolated-app://")) return;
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
   * for contexts that appear later. The page decides; this only arranges Chromium's answer. An
   * invalid origin, permission or setting is refused with an error.
   * @param origin a bare http(s) origin
   * @param permission carlOS's "location", "clipboard-read" or "notifications"
   * @param setting "granted" or "denied"
   */
  async framePermission(origin: string, permission: string, setting: string): Promise<void> {
    const parsed = parseFramePermission(origin, permission, setting);
    if (parsed === null) throw new Error("framePermission: invalid origin, permission or setting");
    this.framePermissions.set(parsed.origin + " " + parsed.name, parsed);
    process.stderr.write("carlos-shell: permission " + parsed.origin + " " + parsed.name + " " + parsed.setting + "\n");
    const cdp = this.cdp;
    if (cdp === null) return;
    for (const context of this.deniedContexts) await this.applyFramePermission(cdp, context, parsed);
  }

  /**
   * Apply one kept frame permission in one browser context.
   * @param cdp
   * @param browserContextId
   * @param entry
   */
  async applyFramePermission(cdp: Cdp, browserContextId: string, entry: FramePermission): Promise<void> {
    try {
      await cdp.send("Browser.setPermission", {
        permission: { name: entry.name },
        setting: entry.setting,
        origin: entry.origin,
        browserContextId,
      });
    } catch (error) {
      process.stderr.write("carlos-shell: could not set " + entry.name + " for " + entry.origin + ": " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
  }

  /**
   * Apply every kept frame permission in a context that just appeared.
   * @param cdp
   * @param browserContextId
   */
  async applyFramePermissions(cdp: Cdp, browserContextId: string): Promise<void> {
    for (const entry of this.framePermissions.values()) await this.applyFramePermission(cdp, browserContextId, entry);
  }

  /**
   * Forget everything a site stored: cache, cookies, storage, service workers. The uninstall does
   * this before the site can be added again, so it starts clean.
   */
  async clearSiteData(origin: string): Promise<void> {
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

  /** The identity for one mode: the browser's own Chrome on desktop, Android Chrome on a phone. */
  private async identityOf(mode: "mobile" | "desktop"): Promise<FrameIdentity> {
    if (mode === "mobile") return mobileIdentity(this.userAgent);
    return { userAgent: this.userAgent, metadata: await this.awaitHints() };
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
    if (cdp === null || tag.length === 0 || (mode !== "mobile" && mode !== "desktop")) return false;
    let session = this.frameSessions.get(tag);
    if (session === undefined || !this.webviewSessions.has(session)) {
      session = undefined;
      for (const id of this.webviewSessions) {
        if ((await readFrameTag(cdp, id)) === tag) {
          session = id;
          break;
        }
      }
      if (session === undefined) return false;
      this.frameSessions.set(tag, session);
    }
    try {
      const identity = await this.identityOf(mode);
      await cdp.send("Emulation.setUserAgentOverride", { userAgent: identity.userAgent, userAgentMetadata: identity.metadata }, session);
      return true;
    } catch {
      return false;
    }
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

  /**
   * Print the page of the controlled frame carrying `tag` to a PDF in Documents.
   * @param tag the shell's marker on the frame's document
   * @param title the page's title, used for the file name
   */
  async printPage(tag: string, title: string): Promise<string> {
    const cdp = this.cdp;
    if (cdp === null) throw new Error("the browser is not started");
    let session: string | null = null;
    for (const id of this.webviewSessions) {
      if ((await readFrameTag(cdp, id)) === tag) {
        session = id;
        break;
      }
    }
    if (session === null) throw new Error("no frame has that tag");
    const printed = await cdp.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true }, session);
    const data = printed["data"];
    if (typeof data !== "string" || data.length === 0) throw new Error("the page could not be printed");
    const dir = join(this.homeDir, "Documents");
    mkdirSync(dir, { recursive: true });
    const base = pdfBaseName(title);
    let file = join(dir, base + ".pdf");
    let suffix = 2;
    while (existsSync(file)) {
      file = join(dir, base + " (" + String(suffix) + ").pdf");
      suffix += 1;
    }
    writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }

  /**
   * What Chromium reports about the GPU, from SystemInfo.getInfo on the browser session (no
   * sessionId). The aux attributes name the actual GL implementation; the device strings are
   * the fallback when ANGLE has no value, and the driver fields when even those are empty.
   */
  async gpuInfo(): Promise<GpuInfo> {
    const cdp = this.cdp;
    if (cdp === null) throw new Error("the browser is not started");
    const info = await cdp.send("SystemInfo.getInfo");
    const recordOf = (value: unknown): Record<string, unknown> =>
      typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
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

  /** Wait for the shell page's hints, at most five seconds; null if they are still unknown. */
  /**
   * The identity a controlled frame gets before it may run: the shell page's own client hints, or,
   * when they have not come within 20 s, a plain one made from the user agent. Never none: a frame
   * let run without an override sends Chromium's ControlledFrame brand to every site it loads.
   */
  async awaitHints(): Promise<Record<string, unknown>> {
    const hints = this.hints;
    if (hints !== null && this.userAgentMetadata === null) await Promise.race([hints, pause(20000)]);
    if (this.userAgentMetadata !== null) return this.userAgentMetadata;
    if (!this.fallbackLogged) {
      this.fallbackLogged = true;
      process.stderr.write("carlos-shell: the shell page's client hints are late; frames get an identity made from the user agent\n");
    }
    return fallbackMetadata(this.userAgent);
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
   * webview target is allowed its own download path when it attaches (configureAttached). The
   * backend then names the file itself, so a server's `../../evil.txt` cannot leave the
   * directory. Browser.downloadProgress reports the temporary path; it is renamed once complete.
   */
  watchDownloads(cdp: Cdp): void {
    try {
      mkdirSync(this.downloadsDir, { recursive: true });
    } catch (error) {
      process.stderr.write("carlos-shell: could not make the downloads directory: " + (error instanceof Error ? error.message : String(error)) + "\n");
    }
    cdp.send("Browser.setDownloadBehavior", { behavior: "deny", downloadPath: this.downloadsDir, eventsEnabled: true }).then(undefined, (error: Error) => {
      process.stderr.write("carlos-shell: downloads could not be configured: " + error.message + "\n");
    });
    cdp.on("Network.responseReceived", (params, sessionId) => {
      if (sessionId === undefined || !this.webviewSessions.has(sessionId)) return;
      const response = params["response"];
      if (typeof response !== "object" || response === null || Array.isArray(response)) return;
      const record = response as Record<string, unknown>;
      const url = record["url"];
      const headers = record["headers"];
      if (typeof url !== "string" || typeof headers !== "object" || headers === null || Array.isArray(headers)) return;
      let name = "";
      for (const [key, value] of Object.entries(headers as Record<string, unknown>)) {
        if (key.toLowerCase() !== "content-disposition" || typeof value !== "string") continue;
        name = safeFileName(dispositionName(value));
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
      const file = this.downloadPath(named ?? suggested);
      this.downloads.set(guid, { url, file, received: 0, total: 0 });
      this.emit("download", { id: guid, url, file, state: "started", received: 0, total: 0 });
    });
    cdp.on("Browser.downloadProgress", (params) => {
      const guid = params["guid"];
      if (typeof guid !== "string") return;
      const record = this.downloads.get(guid);
      if (record === undefined) return;
      const received = typeof params["receivedBytes"] === "number" ? params["receivedBytes"] : 0;
      const total = typeof params["totalBytes"] === "number" ? params["totalBytes"] : 0;
      record.received = received;
      record.total = total;
      const state = params["state"];
      if (state === "canceled") {
        this.downloadReserved.delete(record.file);
        this.downloads.delete(guid);
        this.emit("download", { id: guid, url: record.url, file: record.file, state: "failed", received, total });
        return;
      }
      if (state !== "completed") {
        this.emit("download", { id: guid, url: record.url, file: record.file, state: "progress", received, total });
        return;
      }
      const temporary = typeof params["filePath"] === "string" ? params["filePath"] : record.file;
      let file = record.file;
      try {
        if (resolve(temporary) !== resolve(file)) {
          if (resolve(dirname(temporary)) !== resolve(this.downloadsDir)) throw new Error("a download landed outside the downloads directory");
          renameSync(temporary, file);
        }
      } catch (error) {
        this.downloadReserved.delete(record.file);
        this.downloads.delete(guid);
        process.stderr.write("carlos-shell: a download could not be saved: " + (error instanceof Error ? error.message : String(error)) + "\n");
        this.emit("download", { id: guid, url: record.url, file: record.file, state: "failed", received, total });
        return;
      }
      this.downloadReserved.delete(record.file);
      this.downloads.delete(guid);
      this.emit("download", { id: guid, url: record.url, file, state: "done", received, total });
    });
  }

  /** @param cdp */
  async autoAttach(cdp: Cdp): Promise<void> {
    cdp.on("Target.attachedToTarget", (params, from) => {
      if (from === this.sessionId || from === undefined) this.configureAttached(cdp, params);
    });
    cdp.on("Target.detachedFromTarget", (params) => {
      const id = params["sessionId"];
      if (typeof id !== "string") return;
      this.webviewSessions.delete(id);
      this.pageScriptIds.delete(id);
      for (const [tag, session] of this.frameSessions) if (session === id) this.frameSessions.delete(tag);
      this.webmcp.detach(id);
    });
    await startupSend(cdp, "Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  }

  /** @param cdp @param params */
  configureAttached(cdp: Cdp, params: Record<string, unknown>): void {
    const id = params["sessionId"];
    if (typeof id !== "string") return;
    const info = params["targetInfo"];
    const type = typeof info === "object" && info !== null && !Array.isArray(info) ? (info as Record<string, unknown>)["type"] : undefined;
    const controlled = type === "webview" || type === "other";
    const context = typeof info === "object" && info !== null && !Array.isArray(info) ? (info as Record<string, unknown>)["browserContextId"] : undefined;
    const work = async (): Promise<void> => {
      if (controlled) {
        this.webviewSessions.add(id);
        this.location.attach(id);
        // The frames live in the app's own browser context, where the startup denials (made
        // without a context: the default one) do not reach: once per context seen.
        if (typeof context === "string" && !this.deniedContexts.has(context)) {
          this.deniedContexts.add(context);
          await this.denyPermissions(cdp, context);
          // The context-wide denial must not take back the shell's own media grant, which the
          // frames' media requests need (grantMediaPermissions).
          await this.grantMediaPermissions(cdp);
          await this.applyFramePermissions(cdp, context);
        }
        try {
          await cdp.send("Network.enable", {}, id);
        } catch (error) {
          process.stderr.write("carlos-shell: could not read a frame's response headers: " + (error instanceof Error ? error.message : String(error)) + "\n");
        }
        try {
          await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: this.downloadsDir }, id);
        } catch (error) {
          process.stderr.write("carlos-shell: a frame's downloads could not be allowed: " + (error instanceof Error ? error.message : String(error)) + "\n");
        }
        // The pinned sites' pages keep their own notifications: a binding and a shim that replaces
        // Notification in the page's main world, installed before the first document runs.
        try {
          await cdp.send("Page.enable", {}, id);
          await cdp.send("Runtime.enable", {}, id);
          await cdp.send("Runtime.addBinding", { name: NOTIFY_BINDING }, id);
          await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: notificationShim(this.notifyHosts) }, id);
        } catch (error) {
          process.stderr.write("carlos-shell: a frame's notifications could not be caught: " + (error instanceof Error ? error.message : String(error)) + "\n");
        }
        // The access shim asks the shell before the site's own scripts call for a web permission.
        try {
          await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: accessShim() }, id);
        } catch (error) {
          process.stderr.write("carlos-shell: a frame's permissions could not be watched: " + (error instanceof Error ? error.message : String(error)) + "\n");
        }
        // The page's filter scriptlets (YouTube's ad prune and the like) run in the main world at
        // document start, before the site's own scripts read the player response.
        try {
          await this.installPageScript(cdp, id);
        } catch (error) {
          process.stderr.write("carlos-shell: a frame's page scripts could not be installed: " + (error instanceof Error ? error.message : String(error)) + "\n");
        }
      }
      try {
        const identity = await this.identityOf(this.mobile ? "mobile" : "desktop");
        if (controlled) {
          await cdp.send("Emulation.setUserAgentOverride", { userAgent: identity.userAgent, userAgentMetadata: identity.metadata }, id);
        }
      } finally {
        await cdp.send("Runtime.runIfWaitingForDebugger", {}, id);
      }
      // The frame is running: gather the WebMCP tools its page registers from here on.
      if (controlled && this.webmcpEnabled) await this.webmcp.attach(id);
      // Tell the page this frame has its identity: it holds a tab's first address until then. A
      // frame's blank start page loads without its renderer, so the page cannot tell by loading.
      if (controlled) await cdp.send("Runtime.evaluate", { expression: "console.debug(" + JSON.stringify(FRAME_READY) + ")" }, id);
    };
    work().catch((error: Error) => {
      process.stderr.write("carlos-shell: a controlled frame could not be configured: " + error.message + "\n");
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

  /** Keep the pinned sites' hosts; frames attached from now on get them in their shim. */
  setNotifyHosts(hosts: unknown[]): void {
    const next: string[] = [];
    for (const host of hosts) {
      if (typeof host !== "string" || host.length === 0) continue;
      const lower = host.toLowerCase();
      if (!next.includes(lower)) next.push(lower);
    }
    this.notifyHosts = next;
    const cdp = this.cdp;
    if (cdp === null) return;
    // A frame that attached before the page named its sites still gets the shim; its future
    // documents keep the one installed at attach time, which is why the page calls this first.
    for (const id of this.webviewSessions) {
      cdp.send("Runtime.addBinding", { name: NOTIFY_BINDING }, id).catch(() => undefined);
      cdp.send("Runtime.evaluate", { expression: notificationShim(next) }, id).catch(() => undefined);
    }
  }

  /** Install the page's scriptlets into one frame session, replacing the previous script if any. */
  private async installPageScript(cdp: Cdp, id: string): Promise<void> {
    const previous = this.pageScriptIds.get(id);
    if (previous !== undefined) {
      this.pageScriptIds.delete(id);
      try {
        await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: previous }, id);
      } catch {
        // The session may have gone; a new one starts with no script.
      }
    }
    const source = pageScriptsSource(this.pageScripts);
    if (source.length === 0) return;
    const result = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source }, id);
    const identifier = result["identifier"];
    if (typeof identifier === "string") this.pageScriptIds.set(id, identifier);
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
    const cdp = this.cdp;
    if (cdp === null) return;
    for (const id of this.webviewSessions) {
      void this.installPageScript(cdp, id).then(() => {
        const source = pageScriptsSource(this.pageScripts);
        if (source.length === 0) return;
        return cdp.send("Runtime.evaluate", { expression: source }, id);
      }).catch(() => undefined);
    }
  }

  /**
   * A controlled frame's notification: the origin comes from the frame's URL, never the payload,
   * and a frame whose host the page did not name is ignored.
   * @param params a Runtime.bindingCalled event's
   * @param sessionId the frame's session
   */
  onSiteBinding(params: Record<string, unknown>, sessionId: string): void {
    if (params["name"] !== NOTIFY_BINDING || !this.webviewSessions.has(sessionId)) return;
    const cdp = this.cdp;
    if (cdp === null) return;
    const payload = params["payload"];
    cdp.send("Page.getFrameTree", {}, sessionId).then((tree) => {
      const url = frameTreeUrl(tree);
      if (url === null) return;
      const event = siteNotification(this.notifyHosts, url, payload, Date.now());
      if (event !== null) this.emit("siteNotification", event);
    }).catch(() => undefined);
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
      this.ready = true;
      const waiters = this.readyWaiters;
      this.readyWaiters = [];
      for (const waiter of waiters) waiter();
      const onConnect = this.onConnect;
      if (onConnect !== null) onConnect();
      this.reply(session, id, true, null);
      return;
    }
    if (method === "$port") {
      this.port.deliver(args.length > 0 ? args[0] : null);
      return;
    }
    this.reply(session, id, false, "no method " + method + " on the bridge: the page asks on its channel");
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

  /** A frame of the page's rpc channel, to the page; dropped while Chromium is not running or the page has no channel yet (rpc answers only what it was asked, and a late page asks again). */
  toPort(data: unknown): void {
    if (!this.running) return;
    const json = JSON.stringify(data) ?? "null";
    this.evaluateQuiet("window.__desktopPort && window.__desktopPort(" + json + ")");
  }

  /** @param expression */
  evaluateQuiet(expression: string): void {
    const cdp = this.cdp;
    const sessionId = this.sessionId;
    if (cdp === null || sessionId === null) return;
    cdp.send("Runtime.evaluate", { expression }, sessionId).then(undefined, () => undefined);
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
      method("frameIdentities", [], () => app.frameIdentities()),
      method("setFrameAgent", ["string", "string"], (args) => app.setFrameAgent(args.str(0), args.str(1))),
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
    events: ["open", "download", "siteNotification", "screen", "powerHold", "volumeKey", "screenshot", "screenshotPrepare", "screenFading", "shortcut", "tick"],
  });
