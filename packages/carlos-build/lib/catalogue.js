/**
 * @file The app catalogue's rules: an app record's validation and normalization, a bundle's
 * files.json check, and the catalogue, table and demo copies the generator writes.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { LIMITS } from "./files.js";

export const BASE = "https://raw.githubusercontent.com/trycarlos/carlos/main/apps/";
const ID = /^[a-z0-9-]{1,40}$/;
const COLOR = /^#[0-9a-f]{6}$/;
const USE = /^[a-z]+(-[a-z]+)*(:[a-z*-]+)?$/;
const KINDS = new Set(["shell", "site", "pwa", "light", "lockscreen", "home", "keyboard"]);
const BUNDLE_KINDS = new Set(["light", "lockscreen", "home", "keyboard"]);
const GAME_PLAYERS = new Set(["1", "2", "2-4", "online", "daily"]);
const GAME_CONTROLS = new Set(["touch", "keyboard", "controller"]);
const GAME_FAIR = new Set(["winnable", "no-guess"]);
const ACTION_NAME = /^[A-Za-z0-9_.-]{1,128}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ACTIONS_MAX = 20;
const ACTION_DESCRIPTION_MAX = 200;
const LIGHT_PATH = 200;
const PAGE_ENTRY_MAX = 300;
const PAGE_HOST_MAX = 253;
const PAGE_HOSTS_MAX = 20;
const PAGE_HOST = /^(\*\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;
const PAGE_OPENS_MAX = 200;
const PAGE_OPENS_CHARS = /^[A-Za-z0-9/_.~-]*$/;

export class CatalogueError extends Error {}

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const pyLen = (text) => Array.from(text).length;
const pySlice = (text, count) => Array.from(text).slice(0, count).join("");
const fullMatch = (regex, text) => {
  if (typeof text !== "string") return false;
  const match = regex.exec(text);
  return match !== null && match[0] === text;
};

/** @param {unknown} value @returns {string} */
export const textOf = (value) => (typeof value === "string" ? value : "");

const isHttps = (value) => {
  if (typeof value !== "string") return false;
  try {
    const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):([\s\S]*)$/.exec(value);
    if (match === null || match[1].toLowerCase() !== "https") return false;
    const rest = match[2];
    if (!rest.startsWith("//")) return false;
    const after = rest.slice(2);
    const end = after.search(/[/?#]/);
    const netloc = end === -1 ? after : after.slice(0, end);
    return netloc.length > 0;
  } catch {
    return false;
  }
};

/** @param {unknown} value @returns {string | null} */
export const relativeOf = (value) => {
  const text = textOf(value);
  if (text === "") return "";
  if (pyLen(text) > 200) return null;
  if (text.includes("\0") || text.includes("\\") || text.startsWith("/")) return null;
  if (text.split("/").includes("..")) return null;
  return text;
};

const httpsOrEmpty = (value) => {
  const text = textOf(value);
  if (text === "") return "";
  return isHttps(text) ? text : "";
};

const colorOf = (value) => {
  const text = textOf(value).trim().toLowerCase();
  return fullMatch(COLOR, text) ? text : "";
};

const categoriesOf = (value) => {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string").map((item) => pySlice(item, 40)).slice(0, 10);
};

export const layoutsOf = (value) => {
  if (!Array.isArray(value)) return ["phone", "desktop"];
  const result = [];
  for (const item of value) {
    if ((item === "phone" || item === "desktop") && !result.includes(item)) result.push(item);
  }
  return result;
};

const usesOf = (value) => {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string" && fullMatch(USE, item)).slice(0, 20);
};

const needsOf = (value, needs) => {
  if (!Array.isArray(value)) return null;
  const result = [];
  for (const item of value) {
    if (typeof item !== "string" || !needs.has(item)) return null;
    if (!result.includes(item)) result.push(item);
  }
  return result;
};

const positiveIntOf = (value) => {
  if (typeof value === "boolean" || typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 1 && value <= 10000 ? value : null;
};

const apiOf = (value, data) => {
  if (value === null || value === undefined) return data.API_FLOOR;
  if (typeof value === "boolean" || typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= data.API_FLOOR && value <= data.API_LEVEL ? value : null;
};

const windowOf = (value) => {
  if (!isPlainObject(value)) return null;
  const width = positiveIntOf(value.width);
  const height = positiveIntOf(value.height);
  if (width === null || height === null) return null;
  const result = { width, height, bare: value.bare === true };
  for (const field of ["minWidth", "minHeight"]) {
    if (!hasOwn(value, field)) continue;
    const size = positiveIntOf(value[field]);
    if (size === null) return null;
    result[field] = size;
  }
  if (hasOwn(value, "resizable")) {
    if (typeof value.resizable !== "boolean") return null;
    result.resizable = value.resizable;
  }
  return result;
};

const adapterOf = (value) => {
  if (!isPlainObject(value)) return null;
  const runAt = value.runAt === "document-start" || value.runAt === "document-idle" ? value.runAt : "document-idle";
  return { css: relativeOf(value.css) || "", js: relativeOf(value.js) || "", runAt };
};

const iconOf = (value) => {
  if (!isPlainObject(value)) return { name: "", url: "", file: "", text: "", ink: false };
  return {
    name: textOf(value.name),
    url: httpsOrEmpty(value.url),
    file: relativeOf(value.file) || "",
    text: textOf(value.text),
    ink: value.ink === true,
  };
};

const suggestedOf = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const text = textOf(value);
  return fullMatch(ID, text) ? text : null;
};

const lockOf = (value) => {
  if (!isPlainObject(value)) return null;
  const theme = suggestedOf(value.theme);
  const mark = relativeOf(value.mark);
  const preview = relativeOf(value.preview);
  if (theme === null || mark === null || preview === null) return null;
  return { theme, mark, preview };
};

const homeOptionOf = (value) => {
  if (!isPlainObject(value)) return null;
  const optionId = textOf(value.id);
  const name = textOf(value.name).trim();
  if (!fullMatch(ID, optionId) || pyLen(name) < 1 || pyLen(name) > 40) return null;
  const raw = value.choices;
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 8) return null;
  const choices = [];
  for (const item of raw) {
    if (!isPlainObject(item)) return null;
    const choiceId = textOf(item.id);
    const choiceName = textOf(item.name).trim();
    if (!fullMatch(ID, choiceId) || pyLen(choiceName) < 1 || pyLen(choiceName) > 40 || choices.some((c) => c.id === choiceId)) return null;
    choices.push({ id: choiceId, name: choiceName });
  }
  const chosen = textOf(value.default);
  if (!choices.some((choice) => choice.id === chosen)) return null;
  return { id: optionId, name, choices, default: chosen };
};

const keyboardOf = (value) => {
  if (!isPlainObject(value)) return null;
  const api = value.api;
  if (typeof api !== "number" || !Number.isInteger(api) || api < 1) return null;
  const mode = value.mode === "frame" ? "frame" : "layout";
  const layout = mode === "layout" ? relativeOf(hasOwn(value, "layout") ? value.layout : "layout.json") : "";
  const preview = relativeOf(value.preview);
  if (layout === null || preview === null || (mode === "layout" && layout === "")) return null;
  return { api, mode, layout, preview };
};

const homeOf = (value) => {
  if (!isPlainObject(value)) return null;
  const theme = suggestedOf(value.theme);
  const rawOptions = hasOwn(value, "options") ? value.options : [];
  if (theme === null || !Array.isArray(rawOptions) || rawOptions.length > 8) return null;
  const options = [];
  for (const item of rawOptions) {
    const option = homeOptionOf(item);
    if (option === null || options.some((o) => o.id === option.id)) return null;
    options.push(option);
  }
  const preview = relativeOf(value.preview);
  if (preview === null) return null;
  return { theme, options, preview };
};

const gameOf = (value) => {
  if (!isPlainObject(value)) return null;
  const players = value.players;
  if (typeof players !== "string" || !GAME_PLAYERS.has(players)) return null;
  const rawControls = value.controls;
  if (!Array.isArray(rawControls)) return null;
  const controls = [];
  for (const item of rawControls) {
    if (typeof item !== "string" || !GAME_CONTROLS.has(item) || controls.includes(item)) return null;
    controls.push(item);
  }
  if (typeof value.offline !== "boolean") return null;
  const record = { players, controls, offline: value.offline };
  if (value.fair !== undefined && value.fair !== null) {
    if (!GAME_FAIR.has(value.fair)) return null;
    record.fair = value.fair;
  }
  if (value.preview !== undefined && value.preview !== null) {
    if (!isPlainObject(value.preview)) return null;
    const raw = value.preview.replays;
    if (!Array.isArray(raw) || raw.length > 20) return null;
    const replays = [];
    for (const item of raw) {
      const path = relativeOf(item);
      if (path === null || path === "" || replays.includes(path)) return null;
      replays.push(path);
    }
    record.preview = { replays };
  }
  return record;
};

const actionsOf = (value) => {
  if (!Array.isArray(value) || value.length > ACTIONS_MAX) return null;
  const actions = [];
  const seen = new Set();
  for (const item of value) {
    if (!isPlainObject(item)) return null;
    const name = item.name;
    const description = item.description;
    if (typeof name !== "string" || !fullMatch(ACTION_NAME, name) || seen.has(name)) return null;
    if (typeof description !== "string" || description.trim() === "" || pyLen(description) > ACTION_DESCRIPTION_MAX) return null;
    seen.add(name);
    actions.push({ name, description });
  }
  return actions;
};

const pageHostAllowed = (hosts, hostname) => {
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

const pageOpensValid = (opens) => {
  if (typeof opens !== "string" || pyLen(opens) < 1 || pyLen(opens) > PAGE_OPENS_MAX) return false;
  if (!opens.startsWith("/") || opens.startsWith("//")) return false;
  const at = opens.indexOf("{tag}");
  if (at < 0 || opens.indexOf("{tag}", at + 5) >= 0) return false;
  if (opens.includes("..")) return false;
  return PAGE_OPENS_CHARS.test(opens.slice(0, at) + opens.slice(at + 5));
};

const pageOf = (value) => {
  if (!isPlainObject(value)) return null;
  const entry = textOf(value.entry);
  if (pyLen(entry) < 1 || pyLen(entry) > PAGE_ENTRY_MAX || !isHttps(entry)) return null;
  let hostname = "";
  try {
    hostname = new URL(entry).hostname;
  } catch {
    return null;
  }
  if (value.script === undefined || value.script === null) return null;
  const script = textOf(value.script);
  if (!lightFilePath(script) || !script.endsWith(".js")) return null;
  const rawHosts = value.hosts;
  if (!Array.isArray(rawHosts) || rawHosts.length < 1 || rawHosts.length > PAGE_HOSTS_MAX) return null;
  const hosts = [];
  for (const item of rawHosts) {
    if (typeof item !== "string" || pyLen(item) < 1 || pyLen(item) > PAGE_HOST_MAX || !fullMatch(PAGE_HOST, item)) return null;
    hosts.push(item);
  }
  if (!pageHostAllowed(hosts, hostname)) return null;
  if (value.opens === undefined) return { entry, script, hosts };
  if (!pageOpensValid(value.opens)) return null;
  return { entry, script, hosts, opens: value.opens };
};

const testedOf = (value) => {
  if (!Array.isArray(value)) return [];
  const result = [];
  for (const item of value) {
    if (!isPlainObject(item)) continue;
    result.push({ date: textOf(item.date), device: textOf(item.device), os: textOf(item.os) });
  }
  return result.slice(0, 10);
};

const entryOf = (kind, value) => {
  const text = textOf(value);
  if (kind === "shell") return text === "" ? "" : null;
  if (kind === "site" || kind === "pwa") return isHttps(text) ? text : null;
  if (isHttps(text)) return null;
  const relativePath = relativeOf(value);
  if (relativePath === null || !relativePath.endsWith("/")) return null;
  return relativePath;
};

const lightFilePath = (value) => {
  if (typeof value !== "string" || value === "" || pyLen(value) > LIGHT_PATH) return false;
  if (value.includes("\\") || value.startsWith("/")) return false;
  return value.split("/").every((part) => part !== "" && part !== "." && part !== "..");
};

const isDirectory = (path) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

const isFile = (path) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

const sha256Of = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** @param {string} appId @param {string} problem @returns {never} */
const refuse = (appId, problem) => {
  throw new CatalogueError(`${appId}: ${problem}`);
};

/**
 * Check a bundle folder against its files.json and the bundle limits. With `write`, rewrites
 * files.json to the sorted listing when it is valid (and has hashes).
 * @param {{ id: string, version: string, entry: string }} record
 * @param {string} manifestPath the app's app.json path
 * @param {boolean} [write]
 * @returns {{ listed: { path: string, size: number, sha256: string }[], filesHash: string }}
 */
export const validateLight = (record, manifestPath, write = true) => {
  const appId = record.id;
  const folder = join(dirname(manifestPath), record.entry);
  if (!isDirectory(folder)) refuse(appId, "entry");
  const listingFile = join(folder, "files.json");
  if (!isFile(listingFile)) refuse(appId, "files.json");
  let listing;
  try {
    listing = JSON.parse(readFileSync(listingFile, "utf8"));
  } catch {
    refuse(appId, "files.json");
  }
  if (!isPlainObject(listing)) refuse(appId, "files.json");
  if (listing.version !== record.version) refuse(appId, "files.json version");
  const listedItems = listing.files;
  if (!Array.isArray(listedItems)) refuse(appId, "files.json files");

  const actual = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const info = statSync(full);
      if (info.isDirectory()) {
        walk(full);
        continue;
      }
      if (!info.isFile()) continue;
      const path = relative(folder, full).split(sep).join("/");
      if (path === "files.json") continue;
      if (!lightFilePath(path)) refuse(appId, `files.json path ${path}`);
      const size = info.size;
      if (size > LIMITS.file) refuse(appId, `files.json size of ${path}`);
      actual.set(path, { size, sha: sha256Of(full) });
    }
  };
  walk(folder);
  if (actual.size > LIMITS.files) refuse(appId, "files.json files");
  let actualTotal = 0;
  for (const entry of actual.values()) actualTotal += entry.size;
  if (actualTotal > LIMITS.total) refuse(appId, "files.json total size");

  const listed = [];
  let previous = null;
  const seen = new Set();
  for (const item of listedItems) {
    if (!isPlainObject(item)) refuse(appId, "files.json files");
    const path = item.path;
    const size = item.size;
    const digest = item.sha256;
    if (!lightFilePath(path)) refuse(appId, "files.json path");
    if (typeof size === "boolean" || typeof size !== "number" || !Number.isInteger(size) || size < 0) {
      refuse(appId, `files.json size of ${path}`);
    }
    if (seen.has(path)) refuse(appId, `files.json duplicate ${path}`);
    if (previous !== null && path <= previous) refuse(appId, "files.json order");
    previous = path;
    seen.add(path);
    if (size > LIMITS.file) refuse(appId, `files.json size of ${path}`);
    const hasDigest = digest !== undefined && digest !== null;
    if (hasDigest && (typeof digest !== "string" || !fullMatch(SHA256, digest))) {
      refuse(appId, `files.json sha256 of ${path}`);
    }
    if (!hasDigest && !write) refuse(appId, `files.json sha256 of ${path}`);
    const actualDigest = actual.get(path)?.sha ?? "";
    if (hasDigest && digest !== actualDigest) refuse(appId, `files.json sha256 of ${path}`);
    listed.push({ path, size, sha256: actualDigest });
  }
  if (listed.length > LIMITS.files) refuse(appId, "files.json files");
  let listedTotal = 0;
  for (const item of listed) listedTotal += item.size;
  if (listedTotal > LIMITS.total) refuse(appId, "files.json total size");

  const missing = [...actual.keys()].filter((path) => !seen.has(path)).sort();
  const unexpected = [...seen].filter((path) => !actual.has(path)).sort();
  const listedSizes = new Map(listed.map((item) => [item.path, item.size]));
  const changed = [...actual.keys()]
    .filter((path) => seen.has(path) && actual.get(path).size !== listedSizes.get(path))
    .sort();
  if (missing.length > 0) refuse(appId, `files.json missing ${missing[0]}`);
  if (unexpected.length > 0) refuse(appId, `files.json unexpected ${unexpected[0]}`);
  if (changed.length > 0) refuse(appId, `files.json size of ${changed[0]}`);

  let bytes;
  if (write) {
    bytes = Buffer.from(JSON.stringify({ version: record.version, files: listed }, null, 2) + "\n", "utf8");
    writeFileSync(listingFile, bytes);
  } else {
    bytes = readFileSync(listingFile);
  }
  const filesHash = createHash("sha256").update(bytes).digest("hex");
  return { listed, filesHash };
};

/**
 * Validate and normalize one app record, checking its bundle as well for a bundle kind.
 * @param {unknown} raw
 * @param {string} where the app's app.json path
 * @param {boolean} write
 * @param {ReturnType<import("./api-data.js").loadApiData>} data
 * @returns {Record<string, unknown>}
 */
export const appOf = (raw, where, write, data) => {
  const item = isPlainObject(raw) ? raw : {};
  const appId = textOf(item.id);
  const appRefuse = (field) => refuse(appId || dirname(where).split(sep).pop() || "", field);

  if (!fullMatch(ID, appId)) appRefuse("id");
  const kind = textOf(item.kind);
  if (!KINDS.has(kind)) appRefuse("kind");
  const name = textOf(item.name).trim();
  if (pyLen(name) < 1 || pyLen(name) > 60) appRefuse("name");
  const entry = entryOf(kind, item.entry);
  if (entry === null) appRefuse("entry");
  const version = pySlice(textOf(item.version), 40);
  if (BUNDLE_KINDS.has(kind) && version === "") appRefuse("version");
  const system = item.system === true;
  if (system && !data.systemApps.has(appId)) appRefuse("system");
  const folder = textOf(item.folder);
  if (folder !== "" && !data.folders.has(folder)) appRefuse("folder");
  let api = null;
  if (BUNDLE_KINDS.has(kind)) {
    api = apiOf(item.api, data);
    if (api === null) appRefuse("api");
  }
  let lock = null;
  if (kind === "lockscreen") {
    lock = lockOf(item.lock);
    if (lock === null) appRefuse("lock");
  }
  let home = null;
  if (kind === "home") {
    home = homeOf(item.home);
    if (home === null) appRefuse("home");
  }
  let keyboard = null;
  if (kind === "keyboard") {
    keyboard = keyboardOf(item.keyboard);
    if (keyboard === null) appRefuse("keyboard");
  }
  let game = null;
  if (hasOwn(item, "game")) {
    game = gameOf(item.game);
    if (game === null) appRefuse("game");
  }
  let actions = null;
  if (hasOwn(item, "actions")) {
    actions = actionsOf(item.actions);
    if (actions === null) appRefuse("actions");
  }
  let page = null;
  if (hasOwn(item, "page")) {
    if (kind !== "light") appRefuse("page");
    page = pageOf(item.page);
    if (page === null) appRefuse("page");
  }
  let needs = null;
  if (hasOwn(item, "needs")) {
    needs = needsOf(item.needs, data.needs);
    if (needs === null) appRefuse("needs");
  }
  const uses = usesOf(item.uses);
  for (const use of uses) {
    if (!data.knownUses.has(use)) appRefuse(`uses ${use}`);
    if (data.privileged.has(use) && !system) appRefuse(`uses ${use}`);
  }
  const record = {
    id: appId,
    kind,
    name,
    description: pySlice(textOf(item.description), 300),
    icon: iconOf(item.icon),
    color: colorOf(item.color),
    categories: categoriesOf(item.categories),
    layouts: layoutsOf(item.layouts),
    entry,
    window: windowOf(item.window),
    adapter: adapterOf(item.adapter),
    uses,
    version,
    filesHash: "",
    lock,
    home,
    source: "catalogue",
    tested: testedOf(item.tested),
  };
  if (needs !== null) record.needs = needs;
  if (keyboard !== null) record.keyboard = keyboard;
  if (game !== null) record.game = game;
  if (actions !== null) record.actions = actions;
  if (page !== null) record.page = page;
  if (api !== null && hasOwn(item, "api")) record.api = api;
  if (system) record.system = true;
  if (folder !== "") record.folder = folder;
  if (BUNDLE_KINDS.has(kind)) {
    const built = isFile(join(dirname(where), "package.json"));
    const { listed, filesHash } = validateLight(record, where, write && !built);
    record.filesHash = filesHash;
    const paths = new Set(listed.map((file) => file.path));
    if (kind === "lockscreen") {
      for (const field of ["mark", "preview"]) {
        const path = lock[field];
        if (path !== "" && !paths.has(path)) appRefuse(`lock ${field}`);
      }
    }
    if (kind === "home" && home.preview !== "" && !paths.has(home.preview)) appRefuse("home preview");
    if (kind === "keyboard") {
      for (const field of ["layout", "preview"]) {
        const path = keyboard[field];
        if (path !== "" && !paths.has(path)) appRefuse(`keyboard ${field}`);
      }
    }
    if (game !== null && hasOwn(game, "preview")) {
      for (const path of game.preview.replays) {
        if (!paths.has(path)) appRefuse(`game preview ${path}`);
      }
    }
    if (page !== null && !paths.has(page.script)) appRefuse("page");
  }
  return record;
};

/** @param {string} left @param {string} right @returns {number} */
const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

/**
 * Rewrite the app table in apps/README.md, apps/catalogue.json and the shell's demo catalogue from
 * every apps/<id>/app.json, and the files.json of bundles with no package.json.
 * @param {string} rootDir the carlOS repository root
 * @param {ReturnType<import("./api-data.js").loadApiData>} data
 * @returns {number} how many apps the catalogue lists
 */
export const writeCatalogue = (rootDir, data) => {
  const here = join(rootDir, "apps");
  const entries = [];
  const names = readdirSync(here, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort(compareText);
  for (const name of names) {
    const manifest = join(here, name, "app.json");
    if (!isFile(manifest)) continue;
    const raw = JSON.parse(readFileSync(manifest, "utf8"));
    // `listed: false` is an app being worked on: checked like the others, kept out of the Store.
    if (isPlainObject(raw) && (raw.system === true || raw.listed === false)) {
      appOf(raw, manifest, false, data);
      continue;
    }
    entries.push(appOf(raw, manifest, true, data));
  }
  entries.sort((left, right) => compareText(left.id, right.id));

  const defaults = [];
  const defaultsFile = join(here, "defaults.json");
  if (existsSync(defaultsFile)) {
    const raw = JSON.parse(readFileSync(defaultsFile, "utf8"));
    if (!Array.isArray(raw)) throw new CatalogueError("defaults.json: defaults");
    const known = new Set(entries.map((app) => app.id));
    for (const item of raw) {
      const record = isPlainObject(item) ? item : {};
      const appId = textOf(record.id);
      if (!known.has(appId)) throw new CatalogueError(`${appId || "defaults"}: id`);
      defaults.push({ id: appId, start: record.start === true });
    }
  }

  const rows = [];
  for (const app of entries) {
    const tested = app.tested;
    const last = tested.length > 0 ? tested[0] : null;
    const where = last
      ? `${last.device || "?"}, ${last.os || "?"} (${last.date || "?"})`
      : "not tested yet";
    rows.push(
      `| [${app.name}](${app.id}/) | ${app.description} | ${app.kind} | ${app.layouts.join(", ")} | ${where} |`,
    );
  }
  const table = ["| App | What it is | Kind | Layouts | Last tested on |", "|---|---|---|---|---|", ...rows];
  const readme = join(here, "README.md");
  const text = readFileSync(readme, "utf8");
  const start = "<!-- CATALOGUE:START -->";
  const end = "<!-- CATALOGUE:END -->";
  const startAt = text.indexOf(start);
  const before = text.slice(0, startAt);
  const afterStart = text.slice(startAt + start.length);
  const endAt = afterStart.indexOf(end);
  const after = afterStart.slice(endAt + end.length);
  writeFileSync(readme, `${before}${start}\n${table.join("\n")}\n${end}${after}`);
  const catalogue = JSON.stringify({ base: BASE, apps: entries, defaults }, null, 2) + "\n";
  writeFileSync(join(here, "catalogue.json"), catalogue);
  const demo = join(rootDir, "system", "shell", "public", "demo", "catalogue.json");
  mkdirSync(dirname(demo), { recursive: true });
  writeFileSync(demo, catalogue);
  return rows.length;
};
