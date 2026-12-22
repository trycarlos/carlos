/**
 * @file The Store's backend: the public catalogue of web apps, the apps this machine installed,
 * and what "Add a site" learns from a page. The catalogue is kept in ~/.cache while the installed
 * list lives in ~/.local/share, each written atomically. Every outside reach (the fetch, the
 * clock, the site-data cleaner) is a field, so tests run it against fakes.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { get as httpsGet } from "node:https";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { onChange } from "@lightstart/light/model";
import installedModel from "@carlos/models/installed.ts";
import { recordOf } from "../host/check.ts";
import { fetchNamed, nameAnswers } from "../host/fetch.ts";
import { readJson, writeJson } from "../host/json-file.ts";
import { defineService, method, asyncMethod, type Service } from "../host/service.ts";
import { sha256, verifySignature } from "./signature.ts";
import type {
  AdapterCode,
  App,
  AppAction,
  AppAdapter,
  AppPage,
  AppIcon,
  AppTest,
  AppWindow,
  Catalogue,
  CatalogueDefault,
  Game,
  GamePreview,
  Installed,
  HomeChoice,
  HomeLook,
  HomeOption,
  KeyboardLayoutFile,
  KeyboardLook,
  LockLook,
} from "../contract.ts";

export const CATALOGUE_URL = "https://raw.githubusercontent.com/trycarlos/carlos/main/apps/catalogue.json";
/** Where a phone keeps carlOS's package key, which signs the catalogue. */
export const PUBLIC_KEY_PATH = "/etc/apk/keys/carlos-packages.rsa.pub";
const HOUR = 60 * 60 * 1000;
const PAGE_LIMIT = 2 * 1024 * 1024;
const MANIFEST_LIMIT = 256 * 1024;
/** A Light bundle's limits: files.json and every file fetched from it. */
const FILE_LIMIT = 5 * 1024 * 1024;
const TOTAL_LIMIT = 30 * 1024 * 1024;
const FILE_COUNT_LIMIT = 500;
const ID = /^[a-z0-9-]{1,40}$/;
const LOCK_ID = /^[a-z0-9-]{1,40}$/;
const COLOR = /^#[0-9a-f]{6}$/;
const KINDS = new Set(["shell", "site", "pwa", "light", "lockscreen", "home", "keyboard"]);
const SOURCES = new Set(["shell", "catalogue", "site", "made", "developer"]);
/** The app API levels: the highest this backend serves and the catalogue's floor, copied from `system/shell/src/lib/host-api.js` (`API_LEVEL`, `API_FLOOR`). */
const API_LEVEL = 10;
const API_FLOOR = 1;
const HASH = /^[a-f0-9]{64}$/;
const USE = /^[a-z]+(-[a-z]+)*(:[a-z*-]+)?$/;
/**
 * The permissions a fresh install may start with: only the install-kind ones. The page's table,
 * system/shell/src/lib/permissions.js, is what names the kinds; this is the backend's copy for the
 * defaults it installs.
 */
const INSTALL_GRANTS = ["notifications", "system:battery", "system:network", "bluetooth", "page"];
/** Fetch a text body over HTTPS, following redirects and refusing anything longer than `limit` bytes. */
export type FetchText = (url: string, limit: number) => Promise<string>;

/** Fetch a binary body over HTTPS, refusing a non-HTTPS URL and anything longer than `limit` bytes. */
export type FetchBytes = (url: string, limit: number) => Promise<Buffer>;

export interface StoreOptions {
  /** The directory the installed list (`installed.json`) lives in. */
  dir: string;
  /** A read-only folder of system packages, each `<id>/<version>/`, `<id>/current` and `<id>/app.json`. */
  systemDir?: string;
  /** The catalogue cache file; defaults to ~/.cache/carlos/catalogue.json. */
  cache?: string;
  fetchText?: FetchText;
  fetchBytes?: FetchBytes;
  /** The loopback server's port, for appOrigin; 8471 by default. */
  port?: number;
  /** carlOS's package public key, which the catalogue's signature is checked against. */
  publicKey?: string;
  /** Accept a catalogue with no .sig beside it (only while the first signed one is being published). */
  allowUnsigned?: boolean;
  clock?: () => number;
  emitInstalled?: (apps: Installed[]) => void;
  /** Clear a site's stored data; failures are logged, not thrown. */
  clearSiteData?: (origin: string) => Promise<void>;
  /** Clear a controlled frame's own partition, loading url in it briefly; failures are logged, not thrown. */
  clearPartition?: (partition: string, url: string) => Promise<void>;
  /** The app was removed from this machine, so its own state goes with it; failures are logged, not thrown. */
  onUninstall?: (id: string) => void | Promise<void>;
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Write text atomically: a temp file beside it, then a rename; the same pattern as writeJson. */
const writeText = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  const temp =
    path + ".tmp-" + String(process.pid) + "-" + String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8);
  try {
    writeFileSync(temp, text);
    renameSync(temp, path);
  } catch (error) {
    try {
      unlinkSync(temp);
    } catch {
      // The temporary file may never have been made.
    }
    throw error;
  }
};

const readText = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

// textOf and stringsOf read one value, not a record and key as host/check.ts do: kept local.
const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

const stringsOf = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  const list: string[] = [];
  for (const item of value) if (typeof item === "string") list.push(item);
  return list;
};

const finiteOf = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const positiveIntOf = (value: unknown): number | null => {
  const number = finiteOf(value);
  return number !== null && Number.isInteger(number) && number > 0 && number <= 10000 ? number : null;
};

const isHttps = (value: string): boolean => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

/** An http: or https: address: a developer's bundle may be served from their laptop on the LAN. */
const isWeb = (value: string): boolean => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
};

/** A hash as the catalogue and files.json carry it: 64 lowercase hex digits, or "" when there is none. */
const hashOf = (value: unknown): string => {
  const text = textOf(value).trim().toLowerCase();
  return HASH.test(text) ? text : "";
};

/** "" or a relative path without a leading "/", a "\\", a ".." segment or a NUL; null otherwise. */
const relativeOf = (value: unknown): string | null => {
  const text = textOf(value);
  if (text.length === 0) return "";
  if (text.length > 200) return null;
  if (text.includes("\0")) return null;
  if (text.startsWith("/") || text.includes("\\")) return null;
  if (text.split("/").includes("..")) return null;
  return text;
};

/** A path inside a Light bundle's folder: relative, "/"-separated, no "." or ".." segment. */
const bundlePathOf = (value: unknown): string | null => {
  const text = textOf(value);
  if (text.length === 0 || text.length > 200) return null;
  if (text.includes("\0") || text.includes("\\") || text.startsWith("/")) return null;
  for (const part of text.split("/")) {
    if (part.length === 0 || part === "." || part === "..") return null;
  }
  return text;
};

interface BundleFile {
  path: string;
  size: number;
  sha256: string;
}

/**
 * A bundle's files.json, checked against the record's version and the caps; null when invalid.
 * `requireHashes` is true for the catalogue (every file carries the sha256 the signed catalogue
 * bound) and false for a developer's own bundle (a hash, when given, is still checked).
 */
const bundleFilesOf = (value: unknown, version: string, requireHashes: boolean): BundleFile[] | null => {
  const item = recordOf(value);
  if (item === null) return null;
  if (textOf(item["version"]) !== version) return null;
  const raw = item["files"];
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > FILE_COUNT_LIMIT) return null;
  const files: BundleFile[] = [];
  let total = 0;
  let index = false;
  for (const entry of raw as unknown[]) {
    const file = recordOf(entry);
    if (file === null) return null;
    const path = bundlePathOf(file["path"]);
    if (path === null) return null;
    const size = finiteOf(file["size"]);
    if (size === null || !Number.isInteger(size) || size < 0 || size > FILE_LIMIT) return null;
    const digest = textOf(file["sha256"]).trim().toLowerCase();
    if (digest.length > 0 && !HASH.test(digest)) return null;
    if (requireHashes && digest.length === 0) return null;
    total += size;
    if (total > TOTAL_LIMIT) return null;
    if (path === "index.html") index = true;
    files.push({ path, size, sha256: digest });
  }
  return index ? files : null;
};

const httpsOrEmpty = (value: unknown): string => {
  const text = textOf(value);
  return text.length === 0 || isHttps(text) ? text : "";
};

const colorOf = (value: unknown): string => {
  const text = textOf(value).trim().toLowerCase();
  return COLOR.test(text) ? text : "";
};

const categoriesOf = (value: unknown): string[] => {
  const list: string[] = [];
  if (!Array.isArray(value)) return list;
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    list.push(entry.slice(0, 40));
    if (list.length === 10) break;
  }
  return list;
};

const layoutsOf = (value: unknown): ("phone" | "desktop")[] => {
  if (!Array.isArray(value)) return ["phone", "desktop"];
  const list: ("phone" | "desktop")[] = [];
  for (const entry of value) {
    if ((entry === "phone" || entry === "desktop") && !list.includes(entry)) list.push(entry);
  }
  return list;
};

const needsOf = (value: unknown): App["needs"] => {
  if (!Array.isArray(value)) return undefined;
  const list: NonNullable<App["needs"]> = [];
  for (const entry of value) {
    if (entry !== "camera" && entry !== "modem" && entry !== "touch" && entry !== "keyboard") continue;
    if (!list.includes(entry)) list.push(entry);
  }
  return list;
};

const usesOf = (value: unknown): string[] => {
  const list: string[] = [];
  if (!Array.isArray(value)) return list;
  for (const entry of value) {
    if (typeof entry !== "string" || !USE.test(entry)) continue;
    list.push(entry);
    if (list.length === 20) break;
  }
  return list;
};

const windowOf = (value: unknown): AppWindow | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const width = positiveIntOf(item["width"]);
  const height = positiveIntOf(item["height"]);
  if (width === null || height === null) return null;
  const window: AppWindow = { width, height, bare: item["bare"] === true };
  const minWidth = positiveIntOf(item["minWidth"]);
  if (minWidth !== null) window.minWidth = minWidth;
  const minHeight = positiveIntOf(item["minHeight"]);
  if (minHeight !== null) window.minHeight = minHeight;
  if (typeof item["resizable"] === "boolean") window.resizable = item["resizable"];
  return window;
};

const adapterOf = (value: unknown): AppAdapter | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const runAt =
    item["runAt"] === "document-start" || item["runAt"] === "document-idle"
      ? item["runAt"]
      : "document-idle";
  return {
    css: relativeOf(item["css"]) ?? "",
    js: relativeOf(item["js"]) ?? "",
    runAt,
  };
};

const ACTION_NAME = /^[A-Za-z0-9_.-]{1,128}$/;
const ACTIONS_MAX = 20;
const GAME_PLAYERS = new Set(["1", "2", "2-4", "online", "daily"]);
const GAME_CONTROLS = new Set(["touch", "keyboard", "controller"]);

/** A game's block when the record names one: its players, controls, offline play and replays; null when it is not one. */
const gameOf = (value: unknown): Game | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const players = textOf(item["players"]);
  if (!GAME_PLAYERS.has(players)) return null;
  const controls: string[] = [];
  for (const entry of Array.isArray(item["controls"]) ? item["controls"] : []) {
    if (typeof entry !== "string" || !GAME_CONTROLS.has(entry) || controls.includes(entry)) continue;
    controls.push(entry);
  }
  if (typeof item["offline"] !== "boolean") return null;
  const raw = recordOf(item["preview"]);
  let preview: GamePreview | undefined;
  if (raw !== null) {
    const replays: string[] = [];
    for (const entry of Array.isArray(raw["replays"]) ? raw["replays"] : []) {
      const path = bundlePathOf(entry);
      if (path === null || replays.includes(path)) continue;
      replays.push(path);
      if (replays.length === 20) break;
    }
    preview = { replays };
  }
  const fair = textOf(item["fair"]);
  return {
    players: players as Game["players"],
    controls: controls as Game["controls"],
    offline: item["offline"],
    ...(fair === "winnable" || fair === "no-guess" ? { fair } : {}),
    ...(preview === undefined ? {} : { preview }),
  };
};

/** An app's actions block when the record names one: names and one-line descriptions; null when it is not valid. */
const actionsOf = (value: unknown): AppAction[] | null => {
  if (!Array.isArray(value) || value.length > ACTIONS_MAX) return null;
  const actions: AppAction[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    const item = recordOf(entry);
    if (item === null) return null;
    const name = textOf(item["name"]);
    const description = textOf(item["description"]);
    if (!ACTION_NAME.test(name) || seen.has(name)) return null;
    if (description.trim().length === 0 || description.length > 200) return null;
    seen.add(name);
    actions.push({ name, description });
  }
  return actions;
};

const PAGE_ENTRY_MAX = 300;
const PAGE_HOST_MAX = 253;
const PAGE_HOSTS_MAX = 20;
const PAGE_HOST = /^(\*\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;
const PAGE_OPENS_MAX = 200;
const PAGE_OPENS_CHARS = /^[A-Za-z0-9/_.~-]*$/;

/** Whether a companion page's opens template is a path with "{tag}" once. */
const pageOpensValid = (opens: string): boolean => {
  if (opens.length < 1 || opens.length > PAGE_OPENS_MAX) return false;
  if (!opens.startsWith("/") || opens.startsWith("//")) return false;
  const at = opens.indexOf("{tag}");
  if (at < 0 || opens.indexOf("{tag}", at + 5) >= 0) return false;
  if (opens.includes("..")) return false;
  return PAGE_OPENS_CHARS.test(opens.slice(0, at) + opens.slice(at + 5));
};

/** Whether a host name matches one of a companion page's allowed hosts ("example.com" or "*.example.com"). */
const pageHostAllowed = (hosts: string[], hostname: string): boolean => {
  const host = hostname.toLowerCase();
  for (const allowed of hosts) {
    if (allowed.startsWith("*.")) {
      const suffix = allowed.slice(1);
      if (host.length > suffix.length && host.endsWith(suffix)) return true;
    } else if (host === allowed) {
      return true;
    }
  }
  return false;
};

/** A Light app's companion page when the record names one: its https entry, bundle script and allowed hosts; null when it is not valid. */
const pageOf = (value: unknown, kind: App["kind"]): AppPage | null => {
  if (kind !== "light") return null;
  const item = recordOf(value);
  if (item === null) return null;
  const entry = textOf(item["entry"]);
  if (entry.length === 0 || entry.length > PAGE_ENTRY_MAX || !isHttps(entry)) return null;
  const script = bundlePathOf(item["script"]);
  if (script === null || !script.endsWith(".js")) return null;
  const rawHosts = item["hosts"];
  if (!Array.isArray(rawHosts) || rawHosts.length < 1 || rawHosts.length > PAGE_HOSTS_MAX) return null;
  const hosts: string[] = [];
  for (const raw of rawHosts as unknown[]) {
    if (typeof raw !== "string" || raw.length === 0 || raw.length > PAGE_HOST_MAX || !PAGE_HOST.test(raw)) return null;
    hosts.push(raw);
  }
  let hostname = "";
  try {
    hostname = new URL(entry).hostname;
  } catch {
    return null;
  }
  if (!pageHostAllowed(hosts, hostname)) return null;
  if (item["opens"] === undefined) return { entry, script, hosts };
  const rawOpens = item["opens"];
  if (typeof rawOpens !== "string" || !pageOpensValid(rawOpens)) return null;
  return { entry, script, hosts, opens: rawOpens };
};

/** The system theme a look suggests: an id, or "" for none (a look draws in whichever is chosen). */
const suggestedOf = (value: unknown): string => {
  const id = textOf(value);
  return LOCK_ID.test(id) ? id : "";
};

/** A lockscreen record's look: the theme it suggests, and its mark and preview (a bad path is ""). */
const lockOf = (value: unknown, kind: App["kind"]): LockLook | null => {
  if (kind !== "lockscreen") return null;
  const item = recordOf(value);
  if (item === null) return null;
  return {
    theme: suggestedOf(item["theme"]),
    mark: relativeOf(item["mark"]) ?? "",
    preview: relativeOf(item["preview"]) ?? "",
  };
};

/** A keyboard record's own field: the keyboard contract's version it speaks (1 and up), how it is drawn (its layout file, or its own page in a frame) and its preview. */
const keyboardOf = (value: unknown, kind: App["kind"]): KeyboardLook | null => {
  if (kind !== "keyboard") return null;
  const item = recordOf(value);
  if (item === null) return null;
  const api = typeof item["api"] === "number" && Number.isInteger(item["api"]) && item["api"] >= 1 ? item["api"] : 0;
  if (api === 0) return null;
  const mode = item["mode"] === "frame" ? "frame" : "layout";
  const layout = mode === "layout" ? bundlePathOf(item["layout"] ?? "layout.json") : "";
  if (layout === null) return null;
  return { api, mode, layout, preview: relativeOf(item["preview"]) ?? "" };
};

/** The most a keyboard's layout file and each of its word lists may weigh. */
const LAYOUT_LIMIT = 64 * 1024;
const WORDS_LIMIT = 2 * 1024 * 1024;

const choiceOf = (value: unknown): HomeChoice | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const id = textOf(item["id"]);
  const name = textOf(item["name"]).trim();
  if (!LOCK_ID.test(id) || name.length === 0 || name.length > 40) return null;
  return { id, name };
};

/** One of a home's settings; a bad choice is left out, fewer than two refuse the option, a bad default names the first. */
const homeOptionOf = (value: unknown): HomeOption | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const id = textOf(item["id"]);
  const name = textOf(item["name"]).trim();
  if (!LOCK_ID.test(id) || name.length === 0 || name.length > 40) return null;
  const choices: HomeChoice[] = [];
  for (const entry of Array.isArray(item["choices"]) ? item["choices"] : []) {
    const choice = choiceOf(entry);
    if (choice !== null && !choices.some((known) => known.id === choice.id)) choices.push(choice);
    if (choices.length === 8) break;
  }
  if (choices.length < 2) return null;
  const chosen = textOf(item["default"]);
  return { id, name, choices, default: choices.some((choice) => choice.id === chosen) ? chosen : choices[0]!.id };
};

/** A home record's look: the theme it suggests, its own settings (bad ones left out, at most 8) and its preview. */
const homeOf = (value: unknown, kind: App["kind"]): HomeLook | null => {
  if (kind !== "home") return null;
  const item = recordOf(value);
  if (item === null) return null;
  const options: HomeOption[] = [];
  for (const entry of Array.isArray(item["options"]) ? item["options"] : []) {
    const option = homeOptionOf(entry);
    if (option !== null && !options.some((known) => known.id === option.id)) options.push(option);
    if (options.length === 8) break;
  }
  return {
    theme: suggestedOf(item["theme"]),
    options,
    preview: relativeOf(item["preview"]) ?? "",
  };
};

/** Whether a kind is a bundle served on its own origin: a Light app, a lock screen, a home, a keyboard. */
const bundled = (kind: App["kind"]): boolean => kind === "light" || kind === "lockscreen" || kind === "home" || kind === "keyboard";

const defaultsOf = (value: unknown): CatalogueDefault[] => {
  const list: CatalogueDefault[] = [];
  if (!Array.isArray(value)) return list;
  for (const entry of value) {
    const item = recordOf(entry);
    if (item === null) continue;
    const id = textOf(item["id"]);
    if (!ID.test(id) || typeof item["start"] !== "boolean") continue;
    list.push({ id, start: item["start"] });
  }
  return list;
};

const iconOf = (value: unknown): AppIcon => {
  const item = recordOf(value);
  if (item === null) return { name: "", url: "", file: "", text: "", ink: false };
  return {
    name: textOf(item["name"]),
    url: httpsOrEmpty(item["url"]),
    file: relativeOf(item["file"]) ?? "",
    text: textOf(item["text"]),
    ink: item["ink"] === true,
  };
};

const testedOf = (value: unknown): AppTest[] => {
  const list: AppTest[] = [];
  if (!Array.isArray(value)) return list;
  for (const entry of value) {
    const item = recordOf(entry);
    if (item === null) continue;
    list.push({
      date: textOf(item["date"]),
      device: textOf(item["device"]),
      os: textOf(item["os"]),
    });
    if (list.length === 10) break;
  }
  return list;
};

const sourceOf = (value: unknown): App["source"] => {
  const text = textOf(value);
  return SOURCES.has(text) ? (text as App["source"]) : "catalogue";
};

const entryOf = (kind: App["kind"], value: unknown, source: App["source"]): string | null => {
  const text = textOf(value);
  if (kind === "shell") return text.length === 0 ? "" : null;
  if (kind === "site" || kind === "pwa") return isHttps(text) ? text : null;
  if (bundled(kind)) {
    // A developer's bundle is served from an http(s) folder of its own; a catalogue one is relative.
    if (source === "developer") return isWeb(text) ? text : null;
    if (isHttps(text)) return null;
    const path = relativeOf(value);
    return path !== null && path.length > 0 ? path : null;
  }
  if (isHttps(text)) return text;
  const path = relativeOf(value);
  return path !== null && path.length > 0 ? path : null;
};

/** One app record, from the catalogue or from installed.json; a bad id, kind, name or entry is refused. */
const appOf = (value: unknown): App | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const id = textOf(item["id"]);
  if (!ID.test(id)) return null;
  const kind = textOf(item["kind"]);
  if (!KINDS.has(kind)) return null;
  const name = textOf(item["name"]).trim();
  if (name.length === 0 || name.length > 60) return null;
  const source = sourceOf(item["source"]);
  const entry = entryOf(kind as App["kind"], item["entry"], source);
  if (entry === null) return null;
  const lock = lockOf(item["lock"], kind as App["kind"]);
  if (kind === "lockscreen" && lock === null) return null;
  const home = homeOf(item["home"], kind as App["kind"]);
  if (kind === "home" && home === null) return null;
  const keyboard = keyboardOf(item["keyboard"], kind as App["kind"]);
  if (kind === "keyboard" && keyboard === null) return null;
  const game = gameOf(item["game"]);
  const actions = actionsOf(item["actions"]);
  const page = pageOf(item["page"], kind as App["kind"]);
  const version = textOf(item["version"]).slice(0, 40);
  if ((kind === "lockscreen" || kind === "home" || kind === "keyboard") && version.length === 0) return null;
  const api = bundled(kind as App["kind"]) ? Math.max(API_FLOOR, positiveIntOf(item["api"]) ?? 1) : undefined;
  const needs = needsOf(item["needs"]);
  const system = item["system"] === true && (source === "catalogue" || source === "shell");
  const folder = textOf(item["folder"]);
  return {
    id,
    kind: kind as App["kind"],
    name,
    description: textOf(item["description"]).slice(0, 300),
    icon: iconOf(item["icon"]),
    color: colorOf(item["color"]),
    categories: categoriesOf(item["categories"]),
    ...(game === null ? {} : { game }),
    ...(actions === null ? {} : { actions }),
    ...(page === null ? {} : { page }),
    layouts: layoutsOf(item["layouts"]),
    entry,
    window: windowOf(item["window"]),
    adapter: adapterOf(item["adapter"]),
    uses: usesOf(item["uses"]),
    ...(needs === undefined ? {} : { needs }),
    version,
    ...(api === undefined ? {} : { api }),
    ...(system ? { system: true } : {}),
    ...(ID.test(folder) ? { folder } : {}),
    filesHash: hashOf(item["filesHash"]),
    lock,
    home,
    ...(keyboard === null ? {} : { keyboard }),
    source,
    tested: testedOf(item["tested"]),
  };
};

/** `values` filtered to the app's `uses`, without repeats, sorted. */
const sortedUses = (values: string[], uses: string[]): string[] =>
  [...new Set(values.filter((value) => uses.includes(value)))].sort();

/**
 * An app's allowed and refused permissions as kept: filtered to `uses`, sorted, no repeats, and
 * never in both (an id in both is kept only in `refused`). The notifications switch decides
 * whether `granted` holds "notifications".
 */
const keptOf = (granted: unknown, refused: unknown, uses: string[], notifications: boolean): { granted: string[]; refused: string[] } => {
  const denied = sortedUses(stringsOf(refused), uses);
  const allowed = new Set(sortedUses(stringsOf(granted), uses).filter((id) => !denied.includes(id)));
  if (uses.includes("notifications")) {
    if (notifications) allowed.add("notifications");
    else allowed.delete("notifications");
  }
  return {
    granted: [...allowed].sort(),
    refused: denied.filter((id) => !allowed.has(id)),
  };
};

/** The permissions of `uses` a fresh install starts with: only the install-kind ones. */
const installGrantsOf = (uses: string[]): string[] =>
  uses.filter((use) => INSTALL_GRANTS.includes(use));

/** What carlOS's own app may do: every use it declares, since it is the system's. */
const systemGrantsOf = (uses: string[]): string[] => sortedUses(uses, uses);

/** How many library hashes an app keeps; the oldest are dropped first. */
const MAX_MEDIA = 2000;

/** An app's shared library hashes, each a 24-hex hash, without repeats, the oldest dropped past 2,000. */
const mediaOf = (value: unknown, fallback: string[]): string[] => {
  const list = value === undefined ? fallback : stringsOf(value);
  const hashes: string[] = [];
  for (const hash of list) {
    if (!/^[0-9a-f]{24}$/.test(hash) || hashes.includes(hash)) continue;
    hashes.push(hash);
  }
  return hashes.slice(Math.max(0, hashes.length - MAX_MEDIA));
};

/** Why this build of carlOS cannot install the app, or "" when it can: it must serve the level the app names. */
const servedRefusal = (app: App): string => {
  const level = app.api ?? 1;
  return level > API_LEVEL ? app.name + " needs api " + String(level) + ", but this carlOS serves api " + String(API_LEVEL) : "";
};

/** The numeric parts of a version such as "1.0.1", in order. */
const versionParts = (value: string): number[] =>
  value
    .split(/[^0-9]+/)
    .filter((part) => part.length > 0)
    .map((part) => Number(part));

/** Compare two versions ("1.0.1") part by part: a positive number when `a` is newer than `b`, 0 when they are the same. */
export const compareVersions = (a: string, b: string): number => {
  const left = versionParts(a);
  const right = versionParts(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
};

/** One installed app as the store may keep it; anything invalid is refused. */
const installedOf = (value: unknown, fallbackAddedAt: number): Installed | null => {
  const item = recordOf(value);
  if (item === null) return null;
  const app = appOf(item);
  if (app === null) return null;
  const addedAt = finiteOf(item["addedAt"]) ?? fallbackAddedAt;
  const notifications = item["notifications"] === true && app.uses.includes("notifications");
  const kept = keptOf(item["granted"], item["refused"], app.uses, notifications);
  return {
    ...app,
    granted: kept.granted,
    refused: kept.refused,
    media: mediaOf(item["media"], []),
    start: item["start"] === true,
    notifications,
    addedAt,
    updatedAt: finiteOf(item["updatedAt"]) ?? addedAt,
  };
};

const copyLock = (lock: LockLook | null): LockLook | null => (lock === null ? null : { ...lock });

const copyHome = (home: HomeLook | null): HomeLook | null =>
  home === null ? null : { ...home, options: home.options.map((option) => ({ ...option, choices: option.choices.map((choice) => ({ ...choice })) })) };

const copyApp = (app: App): App => ({
  ...app,
  icon: { ...app.icon },
  categories: [...app.categories],
  ...(app.game === undefined ? {} : { game: { ...app.game, controls: [...app.game.controls], ...(app.game.preview === undefined ? {} : { preview: { replays: [...app.game.preview.replays] } }) } }),
  ...(app.actions === undefined ? {} : { actions: app.actions.map((action) => ({ ...action })) }),
  ...(app.page === undefined ? {} : { page: { ...app.page, hosts: [...app.page.hosts] } }),
  layouts: [...app.layouts],
  window: app.window === null ? null : { ...app.window },
  adapter: app.adapter === null ? null : { ...app.adapter },
  uses: [...app.uses],
  ...(app.needs === undefined ? {} : { needs: [...app.needs] }),
  lock: copyLock(app.lock),
  home: copyHome(app.home),
  tested: app.tested.map((entry) => ({ ...entry })),
});

const copyCatalogue = (catalogue: Catalogue): Catalogue => ({
  base: catalogue.base,
  apps: catalogue.apps.map(copyApp),
  defaults: catalogue.defaults.map((entry) => ({ ...entry })),
  fetchedAt: catalogue.fetchedAt,
  offline: catalogue.offline,
});

/** An installed app as the model's row: every field of its record, as JSON keeps it. */
const rowOf = (app: Installed): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(JSON.stringify(app));
  return recordOf(parsed) ?? {};
};

const copyApps = (apps: Installed[]): Installed[] =>
  apps.map((app) => ({
    ...app,
    icon: { ...app.icon },
    categories: [...app.categories],
    ...(app.game === undefined ? {} : { game: { ...app.game, controls: [...app.game.controls], ...(app.game.preview === undefined ? {} : { preview: { replays: [...app.game.preview.replays] } }) } }),
    ...(app.actions === undefined ? {} : { actions: app.actions.map((action) => ({ ...action })) }),
    ...(app.page === undefined ? {} : { page: { ...app.page, hosts: [...app.page.hosts] } }),
    layouts: [...app.layouts],
    window: app.window === null ? null : { ...app.window },
    adapter: app.adapter === null ? null : { ...app.adapter },
    uses: [...app.uses],
    ...(app.needs === undefined ? {} : { needs: [...app.needs] }),
    lock: copyLock(app.lock),
    home: copyHome(app.home),
    tested: app.tested.map((entry) => ({ ...entry })),
    granted: [...app.granted],
    refused: [...app.refused],
    media: [...(app.media ?? [])],
  }));

/** Every `<link>` and `<meta>` tag's attributes, lowercased names. */
const tagAttributes = (tag: string): Map<string, string> => {
  const attributes = new Map<string, string>();
  const pattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  for (const match of tag.matchAll(pattern)) {
    const name = (match[1] ?? "").toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (name.length > 0 && !attributes.has(name)) attributes.set(name, value);
  }
  return attributes;
};

const tags = (html: string, name: string): string[] => {
  const found: string[] = [];
  const pattern = new RegExp("<" + name + "\\b[^>]*>", "gi");
  for (const match of html.matchAll(pattern)) found.push(match[0]);
  return found;
};

const relOf = (attributes: Map<string, string>): string[] =>
  (attributes.get("rel") ?? "").toLowerCase().split(/\s+/).filter((token) => token.length > 0);

const decodeEntities = (text: string): string =>
  text
    .replace(/&#(\d+);/g, (_all, digits: string) => String.fromCodePoint(Number(digits)))
    .replace(/&#x([0-9a-f]+);/gi, (_all, digits: string) => String.fromCodePoint(parseInt(digits, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

const titleOf = (html: string): string => {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match === null ? "" : decodeEntities((match[1] ?? "").trim()).trim();
};

/** A href made absolute against the page; "" unless it stays HTTPS. */
const absoluteHttps = (base: string, href: string): string => {
  if (href.length === 0) return "";
  try {
    const url = new URL(href, base);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

/** "#rgb", "#rgba", "#rrggbb" and "#rrggbbaa" as "#rrggbb"; anything else "". */
const normaliseColor = (value: string): string => {
  const text = value.trim().toLowerCase();
  const match = /^#([0-9a-f]{3,8})$/.exec(text);
  if (match === null) return "";
  const digits = match[1] ?? "";
  if (digits.length === 3 || digits.length === 4) {
    return "#" + digits[0] + digits[0] + digits[1] + digits[1] + digits[2] + digits[2];
  }
  if (digits.length === 6 || digits.length === 8) return "#" + digits.slice(0, 6);
  return "";
};

const sizeOf = (sizes: string): number | null => {
  let best: number | null = null;
  for (const token of sizes.toLowerCase().split(/\s+/)) {
    const match = /^(\d+)x(\d+)$/.exec(token);
    if (match === null) continue;
    const width = Number(match[1]);
    const height = Number(match[2]);
    const size = Math.max(width, height);
    if (best === null || size > best) best = size;
  }
  return best;
};

/** The manifest icon whose size is closest to 192 px, made absolute; "" when there is none. */
const manifestIcon = (manifest: Record<string, unknown>, base: string): string => {
  const icons = Array.isArray(manifest["icons"]) ? manifest["icons"] : [];
  let chosen = "";
  let closest = Number.POSITIVE_INFINITY;
  for (const entry of icons) {
    const icon = recordOf(entry);
    if (icon === null) continue;
    const src = textOf(icon["src"]);
    const url = absoluteHttps(base, src);
    if (url.length === 0) continue;
    const size = sizeOf(textOf(icon["sizes"]));
    if (size === null) {
      if (chosen.length === 0) chosen = url;
      continue;
    }
    const distance = Math.abs(size - 192);
    if (distance < closest) {
      closest = distance;
      chosen = url;
    }
  }
  return chosen;
};

const linkHref = (html: string, matchRel: (rel: string[]) => boolean): string => {
  for (const tag of tags(html, "link")) {
    const attributes = tagAttributes(tag);
    if (matchRel(relOf(attributes))) {
      const href = attributes.get("href") ?? "";
      if (href.length > 0) return href;
    }
  }
  return "";
};

const defaultFetchText: FetchText = async (url, limit) => {
  await nameAnswers(url);
  return getText(url, limit);
};

const getText: FetchText = (url, limit) =>
  new Promise((resolve, reject) => {
    const request = (target: string, redirects: number): void => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const fail = (error: unknown): void => {
        if (settled) return;
        settled = true;
        reject(error);
      };
      const succeed = (body: string): void => {
        if (settled) return;
        settled = true;
        resolve(body);
      };
      let req: ReturnType<typeof httpsGet>;
      try {
        req = httpsGet(target, { headers: { "user-agent": "carlos-shell" } }, (response) => {
          const status = response.statusCode ?? 0;
          const location = response.headers.location;
          if (status >= 300 && status < 400 && typeof location === "string" && redirects < 5) {
            if (timer !== null) clearTimeout(timer);
            response.resume();
            const next = absoluteHttps(target, location);
            if (next.length === 0) {
              fail(new Error("the redirect left HTTPS"));
              return;
            }
            settled = true;
            request(next, redirects + 1);
            return;
          }
          if (status < 200 || status >= 300) {
            if (timer !== null) clearTimeout(timer);
            response.resume();
            fail(new Error("HTTP " + String(status)));
            return;
          }
          const chunks: Buffer[] = [];
          let size = 0;
          response.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > limit) {
              if (timer !== null) clearTimeout(timer);
              req.destroy(new Error("the answer is larger than " + String(limit) + " bytes"));
              return;
            }
            chunks.push(chunk);
          });
          response.on("end", () => {
            if (timer !== null) clearTimeout(timer);
            succeed(Buffer.concat(chunks).toString("utf8"));
          });
          response.on("error", (error: Error) => {
            if (timer !== null) clearTimeout(timer);
            fail(error);
          });
        });
      } catch (error) {
        fail(error);
        return;
      }
      timer = setTimeout(() => {
        req.destroy(new Error("the request timed out"));
      }, 10000);
      req.on("error", (error: Error) => {
        if (timer !== null) clearTimeout(timer);
        fail(error);
      });
    };
    request(url, 0);
  });

const defaultFetchBytes: FetchBytes = async (url, limit) => {
  if (!isHttps(url)) throw new Error(url + " is not an HTTPS address");
  const response = await fetchNamed(url, { headers: { "user-agent": "carlos-shell" } });
  if (!response.ok) throw new Error("HTTP " + String(response.status));
  const body = await response.arrayBuffer();
  if (body.byteLength > limit) {
    throw new Error("the answer is larger than " + String(limit) + " bytes");
  }
  return Buffer.from(body);
};

export class Store {
  dir: string;
  systemDir: string;
  cacheFile: string;
  fetchText: FetchText;
  fetchBytes: FetchBytes;
  publicKey: string;
  allowUnsigned: boolean;
  port: number;
  clock: () => number;
  private emitInstalled: ((apps: Installed[]) => void) | null;
  private clearSiteData: ((origin: string) => Promise<void>) | null;
  private clearPartition: ((partition: string, url: string) => Promise<void>) | null;
  private onUninstall: ((id: string) => void | Promise<void>) | null;
  private apps: Installed[];
  private systemApps: App[];
  private cached: Catalogue | null;
  private stopWatching: (() => void) | null = null;

  constructor(options: StoreOptions) {
    this.dir = options.dir;
    this.systemDir = options.systemDir ?? "";
    this.cacheFile = options.cache ?? join(homedir(), ".cache", "carlos", "catalogue.json");
    this.fetchText = options.fetchText ?? defaultFetchText;
    this.fetchBytes = options.fetchBytes ?? defaultFetchBytes;
    this.publicKey = options.publicKey ?? PUBLIC_KEY_PATH;
    this.allowUnsigned = options.allowUnsigned === true;
    this.port = options.port ?? 8471;
    this.clock = options.clock ?? (() => Date.now());
    this.emitInstalled = options.emitInstalled ?? null;
    this.clearSiteData = options.clearSiteData ?? null;
    this.clearPartition = options.clearPartition ?? null;
    this.onUninstall = options.onUninstall ?? null;
    this.apps = [];
    this.systemApps = this.loadSystem();
    this.cached = this.loadCatalogue();
  }

  private installedFile(): string {
    return join(this.dir, "installed.json");
  }

  /** The read-only system packages, each `<id>/app.json`, made as if installed from the shell. */
  private loadSystem(): App[] {
    if (this.systemDir.length === 0) return [];
    let names: string[];
    try {
      names = readdirSync(this.systemDir);
    } catch {
      return [];
    }
    const apps: App[] = [];
    for (const name of names) {
      let folder = false;
      try {
        folder = statSync(join(this.systemDir, name)).isDirectory();
      } catch {
        folder = false;
      }
      if (!folder) continue;
      const raw = recordOf(readJson(join(this.systemDir, name, "app.json")));
      if (raw === null) continue;
      raw["source"] = "shell";
      const app = appOf(raw);
      if (app === null || !bundled(app.kind)) continue;
      apps.push(app);
    }
    return apps;
  }

  private systemApp(id: string): App | undefined {
    return this.systemApps.find((entry) => entry.id === id);
  }

  /**
   * Carry an installed system `photos` row (before the app was renamed Gallery) into `gallery`:
   * the person's tile, notifications, shared media and addedAt move over and the old row goes.
   */
  private async migratePhotos(): Promise<void> {
    const row = await installedModel.get("photos");
    if (row === null) return;
    const stale = installedOf(row, 0);
    if (stale === null || stale.system !== true || stale.source !== "shell") return;
    const kept = {
      start: stale.start,
      notifications: stale.notifications,
      media: [...(stale.media ?? [])],
      addedAt: stale.addedAt,
    };
    const target = await installedModel.get("gallery");
    if (target !== null) {
      await installedModel.edit("gallery", kept);
    } else {
      const app = this.systemApp("gallery");
      if (app !== undefined && app.kind === "light") {
        const notifications = app.uses.includes("notifications") && kept.notifications;
        const grants = keptOf(systemGrantsOf(app.uses), [], app.uses, notifications);
        const installed: Installed = {
          ...app,
          granted: grants.granted,
          refused: grants.refused,
          media: kept.media,
          start: kept.start,
          notifications: grants.granted.includes("notifications"),
          addedAt: kept.addedAt,
          updatedAt: this.clock(),
        };
        await installedModel.add(rowOf(installed));
      } else {
        await installedModel.add(rowOf({ ...stale, id: "gallery", version: "", ...kept }));
      }
    }
    await installedModel.remove("photos");
  }

  /**
   * Give every system Light app the installed row the page reads: carlOS's own, every use it
   * declares granted, a tile on Start, and refreshed when the package's version changes while the
   * person's tile and notifications choices stay.
   */
  private async syncSystem(): Promise<void> {
    const now = this.clock();
    for (const app of this.systemApps) {
      if (app.kind !== "light") continue;
      const row = await installedModel.get(app.id);
      const existing = row === null ? null : installedOf(row, 0);
      if (existing !== null && existing.version === app.version && existing.source === "shell" && existing.system === true) continue;
      const notifications = app.uses.includes("notifications") && (existing === null || existing.notifications);
      const kept = keptOf(systemGrantsOf(app.uses), [], app.uses, notifications);
      const installed: Installed = {
        ...app,
        granted: kept.granted,
        refused: [],
        media: existing === null ? [] : [...(existing.media ?? [])],
        start: existing === null ? true : existing.start,
        notifications: kept.granted.includes("notifications"),
        addedAt: existing === null ? now : existing.addedAt,
        updatedAt: now,
      };
      if (existing === null) await installedModel.add(rowOf(installed));
      else await installedModel.edit(app.id, rowOf(installed));
    }
  }

  /**
   * Bring the old `installed.json` into the `installed` model once (when it holds no app yet; the
   * file is kept as `installed.json.bak`), read the rows, and read them again whenever the model
   * changes, so the shell's own checks (a Light app's origin, the lock and home looks) answer at once.
   */
  async open(): Promise<void> {
    if (existsSync(this.installedFile())) {
      if ((await installedModel.count()) === 0) {
        const value = readJson(this.installedFile());
        const list: unknown[] = Array.isArray(value) ? value : [];
        for (const entry of list) {
          const app = installedOf(entry, 0);
          if (app !== null && !(await installedModel.exists({ id: app.id }))) await installedModel.add(rowOf(app));
        }
      }
      try {
        renameSync(this.installedFile(), this.installedFile() + ".bak");
      } catch {
        // Left where it is: the model holds its rows, so the next start only tries again.
      }
    }
    await this.migratePhotos();
    await this.syncSystem();
    await this.reload();
    if (this.stopWatching === null) this.stopWatching = onChange("installed", undefined, () => void this.reload());
  }

  private async reload(): Promise<void> {
    const apps: Installed[] = [];
    for (const row of await installedModel.getAll({ order: [{ field: "addedAt", direction: "asc" }] })) {
      const app = installedOf(row, 0);
      if (app !== null) apps.push(app);
    }
    this.apps = apps;
  }

  private loadCatalogue(): Catalogue | null {
    const value = readJson(this.cacheFile);
    const item = recordOf(value);
    if (item === null) return null;
    const fetchedAt = finiteOf(item["fetchedAt"]);
    const raw = Array.isArray(item["apps"]) ? item["apps"] : [];
    if (fetchedAt === null) return null;
    const apps: App[] = [];
    for (const entry of raw) {
      const app = appOf(entry);
      if (app !== null) apps.push(app);
    }
    return {
      base: textOf(item["base"]),
      apps,
      defaults: defaultsOf(item["defaults"]),
      fetchedAt,
      offline: false,
    };
  }

  private saveCatalogue(catalogue: Catalogue): void {
    try {
      writeJson(this.cacheFile, {
        base: catalogue.base,
        apps: catalogue.apps,
        defaults: catalogue.defaults,
        fetchedAt: catalogue.fetchedAt,
      });
    } catch (error) {
      process.stderr.write("carlos-shell: could not save the catalogue: " + messageOf(error) + "\n");
    }
  }

  /**
   * Check the catalogue's detached signature against carlOS's package key. A missing .sig is
   * refused unless `allowUnsigned`; an invalid one is always refused.
   */
  private async checkCatalogue(text: string): Promise<void> {
    let signature = "";
    try {
      signature = await this.fetchText(CATALOGUE_URL + ".sig", MANIFEST_LIMIT);
    } catch {
      if (this.allowUnsigned) return;
      throw new Error("the catalogue is not signed (no .sig beside it)");
    }
    const publicKey = readText(this.publicKey);
    if (publicKey.length === 0) throw new Error("no public key at " + this.publicKey);
    if (!verifySignature(text, signature, publicKey)) {
      throw new Error("the catalogue signature did not verify");
    }
  }

  private async fetchCatalogue(): Promise<Catalogue> {
    const text = await this.fetchText(CATALOGUE_URL, PAGE_LIMIT);
    await this.checkCatalogue(text);
    let value: unknown = null;
    try {
      value = JSON.parse(text) as unknown;
    } catch {
      throw new Error("the catalogue was not JSON");
    }
    const item = recordOf(value);
    if (item === null || !Array.isArray(item["apps"])) throw new Error("the catalogue had no app list");
    const apps: App[] = [];
    for (const entry of item["apps"]) {
      const app = appOf(entry);
      if (app !== null) apps.push(app);
    }
    return {
      base: textOf(item["base"]),
      apps,
      defaults: defaultsOf(item["defaults"]),
      fetchedAt: this.clock(),
      offline: false,
    };
  }

  /** The catalogue, from the hour's cache or the network; the last good copy when that fails. */
  async catalogue(refresh: boolean): Promise<Catalogue> {
    const cached = this.cached;
    if (!refresh && cached !== null && this.clock() - cached.fetchedAt < HOUR) return copyCatalogue(cached);
    try {
      const fresh = await this.fetchCatalogue();
      this.cached = fresh;
      this.saveCatalogue(fresh);
      return copyCatalogue(fresh);
    } catch (error) {
      process.stderr.write("carlos-shell: the catalogue could not be checked: " + messageOf(error) + "\n");
      if (cached !== null) return copyCatalogue({ ...cached, offline: true });
      return { base: "", apps: [], defaults: [], fetchedAt: 0, offline: true };
    }
  }

  /**
   * Install the catalogue's default apps, once per machine: nothing when the installed list already
   * exists. An offline first start with no catalogue writes nothing, so the next start tries again.
   */
  async installDefaults(): Promise<void> {
    if (existsSync(this.installedFile()) || existsSync(this.installedFile() + ".bak")) return;
    if (this.apps.some((app) => this.systemApp(app.id)?.kind !== "light")) return;
    const catalogue = await this.catalogue(false);
    if (catalogue.defaults.length === 0) {
      process.stderr.write("carlos-shell: the default apps wait for a catalogue that lists them\n");
      return;
    }
    for (const entry of catalogue.defaults) {
      const app = catalogue.apps.find((candidate) => candidate.id === entry.id);
      if (app === undefined) continue;
      try {
        await this.installApp(app, {
          granted: installGrantsOf(app.uses),
          refused: [],
          start: entry.start,
          notifications: app.uses.includes("notifications"),
        });
      } catch (error) {
        process.stderr.write("carlos-shell: default app " + app.id + " not installed: " + messageOf(error) + "\n");
      }
    }
  }

  list(): Installed[] {
    return copyApps(this.apps);
  }

  private announce(): Installed[] {
    const apps = this.list();
    if (this.emitInstalled !== null) this.emitInstalled(apps);
    return apps;
  }

  /** The adapter files' text, fetched from the catalogue; a failure names the app and why. */
  private async fetchAdapter(app: App, base: string): Promise<{ css: string; js: string }> {
    const adapter = app.adapter;
    if (adapter === null) return { css: "", js: "" };
    const folder = base + app.id + "/";
    const read = async (path: string): Promise<string> => {
      if (path.length === 0) return "";
      const url = folder + path;
      if (!isHttps(url)) {
        throw new Error("could not fetch " + app.name + "'s phone layout: " + url + " is not an HTTPS address");
      }
      try {
        return await this.fetchText(url, MANIFEST_LIMIT);
      } catch (error) {
        throw new Error("could not fetch " + app.name + "'s phone layout: " + messageOf(error));
      }
    };
    const css = await read(adapter.css);
    const js = await read(adapter.js);
    return { css, js };
  }

  /** Fetch and validate a Light bundle's files.json from its catalogue folder. */
  /** Read a bundle's files.json and its own SHA-256, from the catalogue or a developer's folder. */
  private async bundleFiles(
    root: string,
    version: string,
    requireHashes: boolean,
    fetch: FetchBytes = this.fetchBytes,
  ): Promise<{ files: BundleFile[]; hash: string }> {
    const body = await fetch(root + "files.json", MANIFEST_LIMIT);
    let value: unknown = null;
    try {
      value = JSON.parse(body.toString("utf8")) as unknown;
    } catch {
      throw new Error("files.json is not JSON");
    }
    const files = bundleFilesOf(value, version, requireHashes);
    if (files === null) throw new Error("files.json is invalid");
    return { files, hash: sha256(body) };
  }

  /** Keep the current version and the one before it; remove any older version's folder. */
  private keepTwoVersions(appRoot: string, current: string, previous: string): void {
    let names: string[];
    try {
      names = readdirSync(appRoot);
    } catch {
      return;
    }
    for (const name of names) {
      if (name === current || (previous.length > 0 && name === previous)) continue;
      const path = join(appRoot, name);
      let folder = false;
      try {
        folder = statSync(path).isDirectory();
      } catch {
        folder = false;
      }
      if (!folder) continue;
      try {
        rmSync(path, { recursive: true, force: true });
      } catch {
        // An old version left behind is harmless.
      }
    }
  }

  /** Every file's body, checked against files.json's size and (when given) sha256. */
  private async fetchBundleFiles(
    name: string,
    root: string,
    files: BundleFile[],
    fetch: FetchBytes,
  ): Promise<Buffer[]> {
    const bodies: Buffer[] = [];
    for (const file of files) {
      let body: Buffer;
      try {
        body = await fetch(root + file.path, FILE_LIMIT);
      } catch (error) {
        throw new Error("could not fetch " + name + ": " + messageOf(error));
      }
      if (body.length !== file.size) throw new Error("could not fetch " + name + ": " + file.path + " is not the size files.json lists");
      if (file.sha256.length > 0 && sha256(body) !== file.sha256) {
        throw new Error("could not fetch " + name + ": " + file.path + " does not match its sha256");
      }
      bodies.push(body);
    }
    return bodies;
  }

  /** Write a checked bundle under apps/<id>/<version>/ and only then move current to it. */
  private writeBundle(app: App, files: BundleFile[], bodies: Buffer[]): void {
    const appRoot = join(this.dir, "apps", app.id);
    const previous = readText(join(appRoot, "current")).trim();
    const versionDir = join(appRoot, app.version);
    rmSync(versionDir, { recursive: true, force: true });
    for (let i = 0; i < files.length; i++) {
      const target = join(versionDir, files[i]!.path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, bodies[i]!);
    }
    writeText(join(appRoot, "current"), app.version);
    this.keepTwoVersions(appRoot, app.version, previous);
  }

  /**
   * Fetch every file of a Light bundle, check it against the signed catalogue (files.json's hash,
   * then each file's size and sha256), then write it under apps/<id>/<version>/ and only then
   * move current to the new version. A failure throws before anything on disk changes.
   */
  private async installLight(app: App): Promise<void> {
    let base = this.cached?.base ?? "";
    if (this.cached === null) {
      const fetched = await this.catalogue(false);
      base = fetched.base;
    }
    const listed = this.cached?.apps.find((entry) => entry.id === app.id && entry.version === app.version);
    const expected = listed?.filesHash ?? "";
    if (expected.length === 0) throw new Error("could not fetch " + app.name + ": the catalogue does not list its files");

    const folder = base + app.id + "/" + app.entry;
    const root = folder.endsWith("/") ? folder : folder + "/";

    let bundle: { files: BundleFile[]; hash: string };
    try {
      bundle = await this.bundleFiles(root, app.version, true);
    } catch (error) {
      throw new Error("could not fetch " + app.name + ": " + messageOf(error));
    }
    if (bundle.hash !== expected) throw new Error("could not fetch " + app.name + ": files.json does not match the catalogue");

    const bodies = await this.fetchBundleFiles(app.name, root, bundle.files, this.fetchBytes);
    this.writeBundle(app, bundle.files, bodies);
  }

  /** Fetch from a developer's own http(s) address on the LAN (not only HTTPS). */
  private async fetchDeveloper(url: string, limit: number): Promise<Buffer> {
    if (!isWeb(url)) throw new Error(url + " is not an http(s) address");
    const response = await fetchNamed(url, { headers: { "user-agent": "carlos-shell" } });
    if (!response.ok) throw new Error("HTTP " + String(response.status));
    const body = Buffer.from(await response.arrayBuffer());
    if (body.length > limit) throw new Error("the answer is larger than " + String(limit) + " bytes");
    return body;
  }

  /**
   * Install or reinstall a developer's bundle from a folder holding app.json and files.json. It is
   * the person's own, so it is not signed; it is marked "developer" and its uses are kept like any
   * app's. Nothing is written until every file is fetched and checked.
   */
  async installDeveloper(address: string): Promise<Installed[]> {
    let url = address.trim();
    if (!isWeb(url)) throw new Error("a developer install needs an http(s) address");
    if (!url.endsWith("/")) url += "/";
    const listing = await this.fetchDeveloper(url + "app.json", MANIFEST_LIMIT);
    let value: unknown = null;
    try {
      value = JSON.parse(listing.toString("utf8")) as unknown;
    } catch {
      throw new Error("app.json is not JSON");
    }
    const raw = recordOf(value);
    if (raw === null) throw new Error("app.json is not an app record");
    const app = appOf({ ...raw, source: "developer", entry: url });
    if (app === null || !bundled(app.kind)) throw new Error("app.json is not a Light app or another bundle");
    if (bundlePathOf(app.version) === null) throw new Error("app.json has no version");
    const newer = servedRefusal(app);
    if (newer.length > 0) throw new Error(newer);
    if (this.systemApp(app.id) !== undefined) throw new Error(app.name + " is part of the system");

    let bundle: { files: BundleFile[]; hash: string };
    try {
      bundle = await this.bundleFiles(url, app.version, false, (target, limit) => this.fetchDeveloper(target, limit));
    } catch (error) {
      throw new Error("could not fetch " + app.name + ": " + messageOf(error));
    }
    const bodies = await this.fetchBundleFiles(app.name, url, bundle.files, (target, limit) => this.fetchDeveloper(target, limit));
    this.writeBundle(app, bundle.files, bodies);

    const existing = this.apps.find((entry) => entry.id === app.id);
    const now = this.clock();
    const installed: Installed = {
      ...app,
      granted: installGrantsOf(app.uses),
      refused: [],
      media: existing !== undefined ? [...(existing.media ?? [])] : [],
      start: false,
      notifications: app.uses.includes("notifications"),
      addedAt: existing !== undefined ? existing.addedAt : now,
      updatedAt: now,
    };
    if (existing !== undefined) await installedModel.edit(installed.id, rowOf(installed));
    else await installedModel.add(rowOf(installed));
    await this.reload();
    return this.announce();
  }

  /** Add an app or replace the one with its id; an invalid app, or a shell app, is refused unchanged. */
  async installApp(input: unknown, choice: unknown): Promise<Installed[]> {
    const app = appOf(input);
    if (app === null || app.kind === "shell") return this.list();
    const newer = servedRefusal(app);
    if (newer.length > 0) throw new Error(newer);
    if (this.systemApp(app.id) !== undefined) return this.list();
    if (bundled(app.kind)) {
      if (app.source !== "catalogue" || bundlePathOf(app.version) === null) return this.list();
      await this.installLight(app);
    }

    let adapter: { css: string; js: string } | null = null;
    if (app.adapter !== null && app.source === "catalogue") {
      let base = this.cached?.base ?? "";
      if (this.cached === null) {
        const fetched = await this.catalogue(false);
        base = fetched.base;
      }
      adapter = await this.fetchAdapter(app, base);
    }

    const existing = this.apps.find((entry) => entry.id === app.id);
    const chosen = recordOf(choice);
    const notifications = app.uses.includes("notifications") && chosen?.["notifications"] === true;
    const refused = chosen !== null && "refused" in chosen ? chosen["refused"] : [];
    const kept = keptOf(chosen?.["granted"], refused, app.uses, notifications);
    const now = this.clock();
    const installed: Installed = {
      ...app,
      granted: kept.granted,
      refused: kept.refused,
      media: existing !== undefined ? [...(existing.media ?? [])] : [],
      start: chosen?.["start"] === true,
      notifications,
      addedAt: existing !== undefined ? existing.addedAt : now,
      updatedAt: now,
    };
    if (adapter !== null) {
      const folder = join(this.dir, "apps", app.id);
      writeText(join(folder, "adapter.css"), adapter.css);
      writeText(join(folder, "adapter.js"), adapter.js);
    }
    if (existing !== undefined) await installedModel.edit(installed.id, rowOf(installed));
    else await installedModel.add(rowOf(installed));
    await this.reload();
    return this.announce();
  }

  /**
   * Install the catalogue's newer version of an installed app, keeping the person's grants, tile
   * and notifications. A newer use the person has not answered yet stays asked rather than granted.
   * A system app and a developer's app are not updated from the catalogue; a bundle is checked and
   * written like an install, so a failure keeps the old version. A site's adapter is fetched again.
   */
  async upgradeApp(id: string): Promise<Installed[]> {
    const existing = this.apps.find((entry) => entry.id === id);
    if (existing === undefined) return this.list();
    const system = this.systemApp(id);
    if (system !== undefined) throw new Error(system.name + " is part of the system");
    if (existing.source === "developer") {
      throw new Error(existing.name + " was installed from an address and is not updated from the catalogue");
    }
    const catalogue = await this.catalogue(false);
    const listed = catalogue.apps.find((entry) => entry.id === id);
    if (listed === undefined) return this.list();
    if (compareVersions(listed.version, existing.version) <= 0) return this.list();
    const newer = servedRefusal(listed);
    if (newer.length > 0) throw new Error(newer);
    if (bundled(listed.kind) && listed.source === "catalogue") {
      if (bundlePathOf(listed.version) === null) return this.list();
      await this.installLight(listed);
    }

    let adapter: { css: string; js: string } | null = null;
    if (listed.adapter !== null && listed.source === "catalogue") {
      adapter = await this.fetchAdapter(listed, catalogue.base);
    }

    const notifications = listed.uses.includes("notifications") && existing.notifications;
    const kept = keptOf(existing.granted, existing.refused, listed.uses, notifications);
    const installed: Installed = {
      ...listed,
      granted: kept.granted,
      refused: kept.refused,
      media: [...(existing.media ?? [])],
      start: existing.start,
      notifications,
      addedAt: existing.addedAt,
      updatedAt: this.clock(),
    };
    if (adapter !== null) {
      const folder = join(this.dir, "apps", listed.id);
      writeText(join(folder, "adapter.css"), adapter.css);
      writeText(join(folder, "adapter.js"), adapter.js);
    }
    await installedModel.edit(id, rowOf(installed));
    await this.reload();
    return this.announce();
  }

  /** The installed app's phone layout, for the page to inject into its frame. */
  appAdapter(id: string): AdapterCode {
    const app = this.apps.find((entry) => entry.id === id);
    if (app === undefined || app.adapter === null) {
      return { css: "", js: "", runAt: "document-idle" };
    }
    const folder = join(this.dir, "apps", id);
    return {
      css: readText(join(folder, "adapter.css")),
      js: readText(join(folder, "adapter.js")),
      runAt: app.adapter.runAt,
    };
  }

  /** Whether a bundle folder has a current version on disk. */
  private hasCurrent(root: string): boolean {
    const version = readText(join(root, "current")).trim();
    if (bundlePathOf(version) === null) return false;
    try {
      return statSync(join(root, version)).isDirectory();
    } catch {
      return false;
    }
  }

  /** The installed Light app's companion page record, or null when it has none. */
  appPage(id: string): AppPage | null {
    const installed = this.apps.find((entry) => entry.id === id);
    const app = installed ?? this.systemApp(id);
    if (app === undefined || app.kind !== "light" || app.page === undefined) return null;
    const page: AppPage = { entry: app.page.entry, script: app.page.script, hosts: [...app.page.hosts] };
    if (app.page.opens !== undefined) page.opens = app.page.opens;
    return page;
  }

  /** Whether an installed or system bundle (a Light app, a lock screen, a home) has a current version on disk. */
  isLightApp(id: string): boolean {
    if (this.systemApp(id) !== undefined) return this.hasCurrent(join(this.systemDir, id));
    const app = this.apps.find((entry) => entry.id === id);
    return app !== undefined && bundled(app.kind) && this.hasCurrent(join(this.dir, "apps", id));
  }

  /** Where an installed Light app is served, for the page to open in its frame; "" when it is not one. */
  appOrigin(id: string): string {
    if (!this.isLightApp(id)) return "";
    return "http://" + id + ".apps.localhost:" + String(this.port) + "/";
  }

  /** Every lockscreen package this machine has: the system's first, then the person's, each once. */
  lockLooks(): App[] {
    return this.looksOf("lockscreen");
  }

  /** Every home package this machine has: the system's first, then the person's, each once. */
  homeLooks(): App[] {
    return this.looksOf("home");
  }

  /** Every keyboard package this machine has: the system's first, then the person's, each once. */
  keyboardLooks(): App[] {
    return this.looksOf("keyboard");
  }

  /** A layout keyboard's layout file and its word lists (at most two, named in it), from its bundle's current version; null when it is not one or they cannot be read. */
  keyboardLayout(id: string): KeyboardLayoutFile | null {
    const installed = this.apps.find((entry) => entry.id === id);
    const app = installed ?? this.systemApp(id);
    if (app === undefined || app.kind !== "keyboard" || app.keyboard?.mode !== "layout") return null;
    const root = installed !== undefined ? join(this.dir, "apps", id) : join(this.systemDir, id);
    const version = bundlePathOf(readText(join(root, "current")).trim());
    if (version === null) return null;
    const folder = join(root, version);
    const read = (path: string, limit: number): string | null => {
      try {
        return statSync(join(folder, path)).size <= limit ? readFileSync(join(folder, path), "utf8") : null;
      } catch {
        return null;
      }
    };
    const text = read(app.keyboard.layout, LAYOUT_LIMIT);
    if (text === null) return null;
    let layout: unknown;
    try {
      layout = JSON.parse(text);
    } catch {
      return null;
    }
    const named = recordOf(layout)?.["words"];
    const words: string[] = [];
    for (const entry of Array.isArray(named) ? named.slice(0, 2) : []) {
      const path = bundlePathOf(entry);
      const list = path === null ? null : read(path, WORDS_LIMIT);
      if (list !== null) words.push(list);
    }
    return { layout, words };
  }

  private looksOf(kind: "lockscreen" | "home" | "keyboard"): App[] {
    const looks: App[] = [];
    const seen = new Set<string>();
    for (const app of [...this.systemApps, ...this.apps]) {
      if (app.kind !== kind || seen.has(app.id)) continue;
      seen.add(app.id);
      looks.push(copyApp(app));
    }
    return looks;
  }

  /** Change what an installed app was allowed and refused, its tile and its notifications. */
  async updateInstalled(id: string, choice: unknown): Promise<Installed[]> {
    const existing = this.apps.find((entry) => entry.id === id);
    if (existing === undefined) return this.list();
    const chosen = recordOf(choice);
    const notifications = existing.uses.includes("notifications") && chosen?.["notifications"] === true;
    const refused = chosen !== null && "refused" in chosen ? chosen["refused"] : existing.refused;
    const kept = keptOf(chosen?.["granted"], refused, existing.uses, notifications);
    const media = mediaOf(chosen !== null ? chosen["media"] : undefined, existing.media ?? []);
    const updated: Installed = {
      ...existing,
      granted: kept.granted,
      refused: kept.refused,
      media,
      start: chosen?.["start"] === true,
      notifications,
      updatedAt: this.clock(),
    };
    await installedModel.edit(id, { granted: [...updated.granted], refused: [...updated.refused], media: [...(updated.media ?? [])], start: updated.start, notifications: updated.notifications, updatedAt: updated.updatedAt });
    await this.reload();
    return this.announce();
  }

  /** Remove an app and clear the data its frame stored; a failed clear is logged, not thrown. */
  async uninstallApp(id: string): Promise<Installed[]> {
    const system = this.systemApp(id);
    if (system !== undefined) {
      if (system.kind === "light") throw new Error(system.name + " is part of the system");
      return this.list();
    }
    const app = this.apps.find((entry) => entry.id === id);
    if (app === undefined) return this.list();
    let url = "";
    try {
      url = new URL(app.entry).origin + "/";
    } catch {
      url = "";
    }
    if (url.length === 0) url = this.appOrigin(id);
    await installedModel.remove(id);
    await this.reload();
    rmSync(join(this.dir, "apps", id), { recursive: true, force: true });
    const partition = "persist:app-" + id;
    if (this.clearPartition !== null) {
      try {
        await this.clearPartition(partition, url);
      } catch (error) {
        process.stderr.write("carlos-shell: could not clear " + partition + ": " + messageOf(error) + "\n");
      }
    }
    if (this.clearSiteData !== null && (app.kind === "site" || app.kind === "pwa")) {
      let origin = "";
      try {
        origin = new URL(app.entry).origin;
      } catch {
        origin = "";
      }
      const clear = this.clearSiteData;
      if (origin.length > 0) {
        clear(origin).catch((error: unknown) => {
          process.stderr.write("carlos-shell: could not clear " + origin + ": " + messageOf(error) + "\n");
        });
      }
    }
    if (this.onUninstall !== null) {
      try {
        await this.onUninstall(id);
      } catch (error) {
        process.stderr.write("carlos-shell: could not forget " + id + ": " + messageOf(error) + "\n");
      }
    }
    return this.announce();
  }

  /** An app from a page: kind "pwa" when it links a manifest it could read, else "site". */
  async inspectSite(url: string): Promise<App> {
    if (!isHttps(url)) throw new Error("a site must be an HTTPS address");
    const pageUrl = new URL(url).href;
    const html = await this.fetchText(pageUrl, PAGE_LIMIT);
    const host = new URL(pageUrl).hostname;
    const title = titleOf(html);

    let manifestUrl = "";
    let manifest: Record<string, unknown> | null = null;
    const manifestHref = linkHref(html, (rel) => rel.includes("manifest"));
    if (manifestHref.length > 0) {
      const resolved = absoluteHttps(pageUrl, manifestHref);
      if (resolved.length > 0) {
        manifestUrl = resolved;
        try {
          const text = await this.fetchText(resolved, MANIFEST_LIMIT);
          manifest = recordOf(JSON.parse(text) as unknown);
        } catch {
          manifest = null;
        }
      }
    }

    const manifestName = manifest === null ? "" : textOf(manifest["name"]).trim();
    const manifestShort = manifest === null ? "" : textOf(manifest["short_name"]).trim();
    const name = manifestName || manifestShort || title || host;

    let icon = manifest === null ? "" : manifestIcon(manifest, manifestUrl);
    if (icon.length === 0) {
      const apple = linkHref(html, (rel) => rel.includes("apple-touch-icon"));
      if (apple.length > 0) icon = absoluteHttps(pageUrl, apple);
    }
    if (icon.length === 0) {
      const favicon = linkHref(html, (rel) => rel.includes("icon"));
      if (favicon.length > 0) icon = absoluteHttps(pageUrl, favicon);
    }

    let color = manifest === null ? "" : textOf(manifest["theme_color"]);
    if (color.length === 0) {
      for (const tag of tags(html, "meta")) {
        const attributes = tagAttributes(tag);
        if ((attributes.get("name") ?? "").toLowerCase() !== "theme-color") continue;
        color = attributes.get("content") ?? "";
        if (color.length > 0) break;
      }
    }

    return {
      id: host.replace(/\./g, "-").slice(0, 40),
      kind: manifest === null ? "site" : "pwa",
      name,
      description: "",
      icon: { name: "", url: icon, file: "", text: "", ink: false },
      color: normaliseColor(color),
      categories: [],
      layouts: ["phone", "desktop"],
      entry: pageUrl,
      window: null,
      adapter: null,
      uses: [],
      version: "",
      filesHash: "",
      lock: null,
      home: null,
      source: "site",
      tested: [],
    };
  }
}

export const storeService = (store: Store): Service =>
  defineService({
    name: "store",
    methods: [
      method("storeCatalogue", ["boolean"], (args) => store.catalogue(args.bool(0))),
      method("appAdapter", ["string"], (args) => store.appAdapter(args.str(0))),
      method("appOrigin", ["string"], (args) => store.appOrigin(args.str(0))),
      method("lockLooks", [], () => {
        const value: unknown = store.lockLooks();
        return Promise.resolve(value);
      }),
      method("homeLooks", [], () => {
        const value: unknown = store.homeLooks();
        return Promise.resolve(value);
      }),
      method("keyboardLooks", [], () => {
        const value: unknown = store.keyboardLooks();
        return Promise.resolve(value);
      }),
      method("keyboardLayout", ["string"], (args) => {
        const value: unknown = store.keyboardLayout(args.str(0));
        return Promise.resolve(value);
      }),
      asyncMethod("inspectSite", ["string"], (args) => store.inspectSite(args.str(0))),
      asyncMethod("installDeveloper", ["string"], (args) => store.installDeveloper(args.str(0))),
    ],
    events: ["installed"],
  });
