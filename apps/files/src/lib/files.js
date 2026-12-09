/**
 * @file The Files app's pure parts, kept outside the views and the controller so they can be
 * tested under node: byte and path text, the route a folder makes and the path its route carries,
 * the kind and colour of an entry, the places' icons, whether a name is a picture, and the order
 * the list shows entries in.
 */

/** @import { Entry } from "../../../../shell/contract.ts" */

import { t } from "@lightstart/i18n";

/** @typedef {"name" | "modified" | "size" | "kind"} SortKey */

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

/** The icon and colour of each place, by the place's id. */
export const PLACE_ICONS = Object.freeze({
  home: "home",
  downloads: "download",
  documents: "doc",
  music: "music",
  pictures: "image",
});

/**
 * A place's name in the current language, else the backend's name.
 * @param {string} id
 * @param {string} [fallback]
 * @returns {string}
 */
export const placeName = (id, fallback = "") =>
  text("files.places." + id, fallback.length > 0 ? fallback : id);

/**
 * A sort choice whose label is read in the current language.
 * @param {SortKey} id
 * @param {string} key
 * @param {string} fallback
 * @returns {readonly [SortKey, string]}
 */
const sortChoice = (id, key, fallback) => {
  const row = [id, fallback];
  Object.defineProperty(row, 1, { enumerable: true, get: () => text(key, fallback) });
  return /** @type {readonly [SortKey, string]} */ (/** @type {unknown} */ (row));
};

/** The ways the list can be ordered, as the sort sheet shows them. */
export const SORT_CHOICES = Object.freeze([
  sortChoice("name", "files.sort.name", "Name"),
  sortChoice("modified", "files.sort.modified", "Date modified"),
  sortChoice("size", "files.sort.size", "Size"),
  sortChoice("kind", "files.sort.kind", "Kind"),
]);

/**
 * The size of something in bytes, as a short text.
 * @param {number} value
 * @returns {string}
 */
export const formatBytes = (value) => {
  const bytes = Math.max(0, Math.floor(value));
  if (bytes < 1024) return String(bytes) + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KiB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MiB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GiB";
};

/**
 * The size of a drive in gigabytes, as a short text.
 * @param {number} value
 * @returns {string}
 */
export const gigabytes = (value) => {
  const amount = value / (1024 * 1024 * 1024);
  return (Number.isInteger(amount) ? String(amount) : amount.toFixed(1)) + " GB";
};

/**
 * A name added to a folder's path.
 * @param {string} base
 * @param {string} name
 * @returns {string}
 */
export const joinPath = (base, name) => {
  const clean = String(name).trim();
  if (clean.length === 0) return base;
  return base.length > 0 ? base + "/" + clean : clean;
};

/**
 * The folder a path is in ("" at the home).
 * @param {string} path
 * @returns {string}
 */
export const parentOf = (path) => {
  const at = path.lastIndexOf("/");
  return at < 0 ? "" : path.slice(0, at);
};

/**
 * Where Files opens a folder: "/" for the home, else "/folder/" and the path encoded as one
 * segment (so a path's own "/" stays inside the route's parameter).
 * @param {string} path
 * @returns {string}
 */
export const folderRoute = (path) => (path.length === 0 ? "/" : "/folder/" + encodeURIComponent(path));

/**
 * The folder path a "/folder/:path" route carries, decoded; the text as it is when it is not
 * well-formed.
 * @param {string} param
 * @returns {string}
 */
export const pathFromParam = (param) => {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
};

/**
 * The folder an address names: "/folder/<encoded path>" its path, anything else the home. The
 * address is the truth: the route "/" carries no parameter, so a view kept across a Back to it would
 * still hold the folder it left.
 * @param {string} pathname
 * @returns {string}
 */
export const pathFromLocation = (pathname) => (pathname.startsWith("/folder/") ? pathFromParam(pathname.slice("/folder/".length)) : "");

/**
 * Where Files asks Photos to open a picture.
 * @param {string} name
 * @returns {string}
 */
export const pictureRoute = (name) => "/photo/" + encodeURIComponent(name);

/**
 * @param {number} value
 * @returns {string}
 */
const pad = (value) => String(value).padStart(2, "0");

/**
 * When a file was modified, as the list shows it.
 * @param {number} milliseconds
 * @param {Date} [now]
 * @returns {string}
 */
export const dateText = (milliseconds, now = new Date()) => {
  const then = new Date(milliseconds);
  if (Number.isNaN(then.getTime())) return "";
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime();
  const time = pad(then.getHours()) + ":" + pad(then.getMinutes());
  if (day === start) return text("files.row.today", "Today, " + time, { time });
  if (day === start - 86400000) return text("files.row.yesterday", "Yesterday, " + time, { time });
  return pad(then.getDate()) + "/" + pad(then.getMonth() + 1) + "/" + then.getFullYear() + " " + time;
};

/**
 * The icon and colour an entry is drawn with.
 * @param {Entry} entry
 * @returns {[string, string]}
 */
export const kindOf = (entry) => {
  if (entry.kind === "folder") return ["folder", "#f0a30a"];
  const name = entry.name.toLowerCase();
  if (/\.(zip|tgz|tar|gz|xz|bz2|7z|rar)$/.test(name)) return ["archive", "#6a00ff"];
  if (/\.iso$/.test(name)) return ["disk", "#00aba9"];
  if (/\.(qcow2|img|raw|vdi|vmdk|qcow)$/.test(name)) return ["disk", "#0050ef"];
  if (/\.(png|jpe?g|gif|webp|svg|bmp)$/.test(name)) return ["image", "#008a00"];
  if (/\.(mp3|flac|wav|ogg|m4a)$/.test(name)) return ["music", "#d80073"];
  if (/\.(mp4|mkv|webm|mov)$/.test(name)) return ["image", "#a20025"];
  if (/\.pdf$/.test(name)) return ["doc", "#a20025"];
  if (/\.(txt|md|json|ya?ml|toml|ini)$/.test(name)) return ["notes", "#4d5b70"];
  if (/\.(exe|sh|nix|ts|js|py)$/.test(name)) return ["terminal", "#4d5b70"];
  return ["doc", "#4d5b70"];
};

/**
 * Whether a name is a picture, the kind Photos opens.
 * @param {string} name
 * @returns {boolean}
 */
export const isPictureName = (name) => /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(name);

/**
 * What an entry is ordered by, for the chosen key.
 * @param {Entry} entry
 * @param {SortKey} key
 * @returns {string | number}
 */
export const sortValue = (entry, key) => {
  if (key === "modified") return entry.modified;
  if (key === "size") return entry.size;
  if (key === "kind") return (entry.type || (entry.kind === "folder" ? "Folder" : "File")).toLowerCase();
  return entry.name.toLowerCase();
};

/**
 * The entries a folder shows: those matching the filter, folders first, then by the sort key.
 * @param {Entry[]} entries
 * @param {string} filter
 * @param {SortKey} key
 * @param {boolean} ascending
 * @returns {Entry[]}
 */
export const visibleEntries = (entries, filter, key, ascending) => {
  const value = filter.trim().toLowerCase();
  const shown = value.length === 0 ? entries.slice() : entries.filter((entry) => entry.name.toLowerCase().includes(value));
  shown.sort((left, right) => {
    if (left.kind !== right.kind) return left.kind === "folder" ? -1 : 1;
    const a = sortValue(left, key);
    const b = sortValue(right, key);
    if (a < b) return ascending ? -1 : 1;
    if (a > b) return ascending ? 1 : -1;
    if (left.name < right.name) return ascending ? -1 : 1;
    if (left.name > right.name) return ascending ? 1 : -1;
    return 0;
  });
  return shown;
};
