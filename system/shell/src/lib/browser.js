/**
 * @file The browser's pure helpers: a URL's host for a tab, the address field's favicon letter and
 * colour, a download's size words and file mark, the keyboard shortcut a frame reports, the hub's
 * site for a host and the unread count a site's title carries. The controller and the views import
 * them; test/browser.test.js checks them without a DOM.
 */

/** @import { Installed } from "../../../backend/contract.ts" */

import { t } from "@lightstart/i18n";
import { pageOf } from "./companion.js";

/**
 * A key's text in the current language, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const text = (key, fallback, params) => {
  const value = t(key, params);
  return value === key ? fallback : value;
};

/**
 * @typedef {{
 *   id: string,
 *   url: string,
 *   file: string,
 *   state: string,
 *   received: number,
 *   total: number,
 * }} DownloadItem
 */

/**
 * A pinned site resolved from a host: the hub's id for it, its name and its URL.
 * @typedef {{ id: string, name: string, url: string }} Site
 */

/**
 * @typedef {{
 *   key?: string,
 *   ctrlKey?: boolean,
 *   shiftKey?: boolean,
 *   altKey?: boolean,
 *   metaKey?: boolean,
 * }} ShortcutData
 */

const COLOURS = ["#3d7bf2", "#f5a524", "#22b88a", "#d80073", "#6a00ff", "#008a00", "#0050ef", "#a20025"];

/**
 * A URL's host name, lowercased; "" when it does not parse.
 * @param {string} url
 * @returns {string}
 */
export const hostOf = (url) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};

/**
 * Whether a page may show `url` inside an iframe: an empty tab or a page that is not a web site
 * always, a site only when its host, or a host it belongs to, is one of `hosts` (lib/frameable.js).
 * @param {string} url
 * @param {readonly string[]} hosts
 * @returns {boolean}
 */
export const opensInFrame = (url, hosts) => {
  if (url.length === 0) return true;
  /** @type {URL} */
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return true;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return true;
  const host = parsed.hostname.toLowerCase();
  return hosts.some((allowed) => host === allowed || host.endsWith("." + allowed));
};

/**
 * What a tab is called: its host, else the URL itself, else the empty tab's name.
 * @param {string} url
 * @returns {string}
 */
export const hostForTab = (url) => {
  const host = hostOf(url);
  if (host.length > 0) return host;
  return url.length > 0 ? url : text("browser.newTab", "New tab");
};

/**
 * The first letter of the host (www. left out), for a tab's letter favicon; "" when there is none.
 * @param {string} url
 * @returns {string}
 */
export const letterFor = (url) => {
  const host = hostOf(url).replace(/^www\./, "");
  return host.length > 0 ? host.charAt(0).toUpperCase() : "";
};

/**
 * A stable colour for a host's letter favicon.
 * @param {string} url
 * @returns {string}
 */
export const colourFor = (url) => {
  const host = hostOf(url).replace(/^www\./, "");
  let hash = 0;
  for (let i = 0; i < host.length; i++) hash = (hash * 31 + host.charCodeAt(i)) >>> 0;
  return COLOURS[hash % COLOURS.length];
};

/**
 * The installed site a host belongs to, or null: its record's id, name and entry.
 * @param {string} host
 * @param {readonly Installed[]} installed
 * @returns {Site | null}
 */
export const siteForHost = (host, installed) => {
  if (typeof host !== "string" || host.length === 0) return null;
  const bare = host.replace(/^www\./, "");
  for (const record of installed) {
    const entryHost = hostOf(record.entry);
    if (entryHost === host || entryHost.replace(/^www\./, "") === bare)
      return { id: record.id, name: record.name, url: record.entry };
  }
  return null;
};

/**
 * The hosts whose site notifications the shell catches: the installed sites and PWAs that declare
 * `notifications` and were allowed it, by their entry's host name, and the companion pages of the
 * Light apps that were. Sorted, without duplicates.
 * @param {readonly Installed[]} installed
 * @returns {string[]}
 */
export const notifyHostsOf = (installed) => {
  const hosts = new Set();
  for (const record of installed) {
    if (!record.uses.includes("notifications") || !record.granted.includes("notifications")) continue;
    const entry = record.kind === "site" || record.kind === "pwa" ? record.entry : pageOf(record)?.entry;
    if (entry === undefined) continue;
    const host = hostOf(entry);
    if (host.length > 0) hosts.add(host);
  }
  return [...hosts].sort();
};

/**
 * The installed app a site notification's origin belongs to, or null: a site or PWA whose entry's
 * host is that origin's host (www. left out).
 * @param {string} origin
 * @param {readonly Installed[]} installed
 * @returns {Installed | null}
 */
export const appForSiteNotification = (origin, installed) => {
  let host = "";
  try {
    host = new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host.length === 0) return null;
  const bare = host.replace(/^www\./, "");
  for (const record of installed) {
    if (record.kind !== "site" && record.kind !== "pwa") continue;
    const entryHost = hostOf(record.entry);
    if (entryHost === host || entryHost.replace(/^www\./, "") === bare) return record;
  }
  return null;
};

/**
 * The unread count a site's tab title carries, from a leading "(3)" or "(3+)".
 * @param {string} title
 * @returns {number}
 */
export const parseUnread = (title) => {
  const match = /^\s*\((\d+)\+?\)/.exec(title);
  return match === null ? 0 : Number(match[1]);
};

/**
 * A page icon's absolute address, with /favicon.ico when the page names none.
 * @param {string} icon
 * @param {string} url
 * @returns {string}
 */
export const resolveIcon = (icon, url) => {
  const value = typeof icon === "string" ? icon.trim() : "";
  if (value.length > 0)
    try {
      return new URL(value, url).href;
    } catch {}
  try {
    return new URL("/favicon.ico", url).href;
  } catch {
    return "";
  }
};

/**
 * A tab's zoom, kept between a quarter and five times, at whole percentages.
 * @param {number} value
 * @returns {number}
 */
export const clampZoom = (value) => {
  if (!Number.isFinite(value)) return 1;
  return Math.min(5, Math.max(0.25, Math.round(value * 100) / 100));
};

/**
 * @param {number} value
 * @returns {string}
 */
export const formatBytes = (value) => {
  const bytes = Math.max(0, Math.floor(value));
  if (bytes < 1024) return String(bytes) + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KiB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MiB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GiB";
};

/**
 * The second line of a download's row.
 * @param {DownloadItem} item
 * @returns {string}
 */
export const downloadMeta = (item) => {
  if (item.state === "done") return formatBytes(item.total > 0 ? item.total : item.received) + " · " + text("browser.download.saved", "Saved");
  if (item.state === "failed") return text("browser.download.failed", "Failed");
  if (item.total > 0) {
    const done = formatBytes(item.received);
    const total = formatBytes(item.total);
    return text("browser.download.of", done + " of " + total, { done, total });
  }
  if (item.state === "progress") {
    const done = formatBytes(item.received);
    return done + " · " + text("browser.download.downloading", "Downloading");
  }
  return text("browser.download.starting", "Starting…");
};

/**
 * A download's longer state line.
 * @param {DownloadItem} item
 * @returns {string}
 */
export const downloadState = (item) => {
  if (item.state === "done") return text("browser.download.done", "done");
  if (item.state === "failed") return text("browser.download.failedState", "failed");
  if (item.total > 0) {
    const done = formatBytes(item.received);
    const total = formatBytes(item.total);
    return text("browser.download.progressOf", "progress " + done + " / " + total, { done, total });
  }
  if (item.state === "progress") {
    const done = formatBytes(item.received);
    return text("browser.download.progress", "progress " + done, { done });
  }
  return text("browser.download.started", "started");
};

/**
 * A file's mark: the icon name and its colour.
 * @param {string} file
 * @returns {[string, string]}
 */
export const downloadIcon = (file) => {
  const lower = file.toLowerCase();
  if (/\.(zip|tgz|tar|gz|xz|bz2|7z|rar)$/.test(lower)) return ["archive", "#6a00ff"];
  if (/\.(iso|qcow2|img|raw|vdi|vmdk)$/.test(lower)) return ["disk", "#0050ef"];
  if (/\.(png|jpe?g|gif|webp|svg|bmp)$/.test(lower)) return ["image", "#008a00"];
  if (/\.(mp3|flac|wav|ogg|m4a)$/.test(lower)) return ["music", "#d80073"];
  if (/\.(mp4|mkv|webm|mov)$/.test(lower)) return ["image", "#a20025"];
  if (/\.(pdf|docx?|txt|md|json)$/.test(lower)) return ["notes", "#4d5b70"];
  return ["doc", "#4d5b70"];
};

/**
 * The partition of a normal tab's controlled frame: the person's web profile, kept on the phone.
 * @type {string}
 */
export const WEB_PARTITION = "persist:web";

/**
 * The partition of the private tabs in one private session: in memory, since it has no "persist:"
 * prefix, so nothing is written down and a new session starts clean.
 * @param {number} session
 * @returns {string}
 */
export const privatePartition = (session) => "private-" + String(session);

/**
 * The action a key event in a tab means; "" when it means nothing.
 * @param {ShortcutData} data
 * @returns {string}
 */
export const shortcutFor = (data) => {
  const key = typeof data.key === "string" ? data.key : "";
  const ctrl = data.ctrlKey === true;
  const shift = data.shiftKey === true;
  const alt = data.altKey === true;
  const meta = data.metaKey === true;
  if (ctrl && !alt && !meta) {
    const lower = key.toLowerCase();
    if (lower === "l") return "address";
    if (lower === "t") return "new-tab";
    if (lower === "n" && shift) return "new-private-tab";
    if (lower === "w") return "close-tab";
    if (lower === "r") return "reload";
    if (lower === "f") return "find";
    if (key === "+" || key === "=") return "zoom-in";
    if (key === "-") return "zoom-out";
    if (key === "0") return "zoom-reset";
    if (key === "Tab") return shift ? "previous-tab" : "next-tab";
    if (/^[1-9]$/.test(key)) return key === "9" ? "last-tab" : "tab-" + key;
  }
  if (alt && !ctrl && !meta) {
    if (key === "ArrowLeft") return "back";
    if (key === "ArrowRight") return "forward";
  }
  if (key === "F5") return "reload";
  return "";
};

/**
 * The host names a hosts-format blocklist names (`0.0.0.0 example.com`, `#` comments), lowercased
 * and without a trailing dot. A line may carry several names after its address; anything before the
 * first name (an address, usually) is not a host and never blocks a request. The backend sends the
 * list's text as it is (Settings counts the same names, settings.ts `countBlocklistHosts`).
 * @param {string} text
 * @returns {Set<string>}
 */
export const parseBlocklist = (text) => {
  /** @type {Set<string>} */
  const hosts = new Set();
  for (const raw of text.split("\n")) {
    const comment = raw.indexOf("#");
    const line = (comment >= 0 ? raw.slice(0, comment) : raw).trim();
    if (line.length === 0) continue;
    const fields = line.split(/\s+/);
    for (let i = 1; i < fields.length; i += 1) {
      const host = (fields[i] ?? "").toLowerCase().replace(/\.$/, "");
      if (host.length > 0) hosts.add(host);
    }
  }
  return hosts;
};

/**
 * Whether a host, or a parent domain of it, is in the blocklist.
 * @param {string} host
 * @param {ReadonlySet<string>} blocked
 * @returns {boolean}
 */
export const isBlockedHost = (host, blocked) => {
  let name = host;
  for (;;) {
    if (blocked.has(name)) return true;
    const dot = name.indexOf(".");
    if (dot < 0) return false;
    const parent = name.slice(dot + 1);
    if (parent.indexOf(".") < 0) return false;
    name = parent;
  }
};
