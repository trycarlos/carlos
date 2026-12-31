/**
 * @file The folders the homes gather apps in (design/studio, A). An app's record names its folder
 * (`folder`, checked against the catalogue's `folders` in `docs/api/current.json`); this table gives each folder the order of
 * its apps, and the dictionary its name and a line on what it is (folders.<id>.name, .caption). A
 * folder is drawn only when at least two of its apps are installed; one alone stands as itself.
 * Folders the person makes can be added to the same shape later.
 */
import { t } from "@lightstart/i18n";
import { looksLikeAddress } from "./search.js";

/** @typedef {{ order: readonly string[] }} FolderSpec */
/** @typedef {{ id: string, name: string, caption: string }} FolderInfo */

/** @type {Readonly<Record<string, FolderSpec>>} */
export const FOLDERS = Object.freeze({
  studio: Object.freeze({ order: Object.freeze(["video", "image", "carousel", "audio", "posts", "deals", "coach"]) }),
});

/** A folder's mark is its first four apps' colours, two by two. */
export const FOLDER_MARKS = 4;

/**
 * A dictionary word, or the English it ships with when the page has no dictionary yet.
 * @param {string} key @param {string} english @returns {string}
 */
const word = (key, english) => {
  const text = t(key);
  return text === key ? english : text;
};

/**
 * The folder's name and caption, in the person's language.
 * @param {string} id
 * @returns {FolderInfo}
 */
export const folderInfo = (id) => ({
  id,
  name: word("folders." + id + ".name", id.charAt(0).toUpperCase() + id.slice(1)),
  caption: word("folders." + id + ".caption", ""),
});

/**
 * Gathers items into the folders their records name: each drawn folder with its items in the
 * folder's order (then by name), and the items left loose, in the order given.
 * @template T
 * @param {readonly T[]} items
 * @param {(item: T) => { id: string, name: string, folder?: string }} recordOf
 * @returns {{ folders: Array<FolderInfo & { items: T[] }>, loose: T[] }}
 */
export const foldItems = (items, recordOf) => {
  /** @type {Map<string, T[]>} */
  const grouped = new Map();
  for (const item of items) {
    const folder = recordOf(item).folder;
    if (folder === undefined || FOLDERS[folder] === undefined) continue;
    grouped.set(folder, [...(grouped.get(folder) ?? []), item]);
  }
  /** @type {Array<FolderInfo & { items: T[] }>} */
  const folders = [];
  /** @type {Set<T>} */
  const folded = new Set();
  for (const [id, members] of grouped) {
    if (members.length < 2) continue;
    const order = FOLDERS[id]?.order ?? [];
    const rank = (/** @type {T} */ item) => {
      const at = order.indexOf(recordOf(item).id);
      return at < 0 ? order.length : at;
    };
    const sorted = [...members].sort((a, b) => rank(a) - rank(b) || recordOf(a).name.localeCompare(recordOf(b).name));
    for (const item of sorted) folded.add(item);
    folders.push({ ...folderInfo(id), items: sorted });
  }
  return { folders, loose: items.filter((item) => !folded.has(item)) };
};

/**
 * A name as search compares it: lower case, without accents, with one space between words.
 * @param {string} value
 * @returns {string}
 */
export const normalizeSearch = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

/**
 * How well an app's name matches a search: 0 for the exact name, 1 for a name starting with the
 * text, 2 for a word starting with it, and null for a match only inside a word or none at all.
 * @param {string} name
 * @param {string} filter
 * @returns {0 | 1 | 2 | null}
 */
export const appMatchRank = (name, filter) => {
  const value = normalizeSearch(filter);
  if (value.length === 0) return null;
  const target = normalizeSearch(name);
  if (target === value) return 0;
  if (target.startsWith(value)) return 1;
  const words = target.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 0);
  if (words.some((word) => word.startsWith(value))) return 2;
  return null;
};

/**
 * The apps a search matches, ranked by appMatchRank, keeping the list's own order on ties.
 * @template T
 * @param {readonly T[]} entries
 * @param {(item: T) => { name: string, folder?: string }} recordOf
 * @param {string} filter
 * @returns {T[]}
 */
export const rankEntries = (entries, recordOf, filter) => {
  if (normalizeSearch(filter).length === 0) return [];
  /** @type {Array<{ entry: T, index: number, rank: number }>} */
  const ranked = [];
  entries.forEach((entry, index) => {
    const rank = appMatchRank(recordOf(entry).name, filter);
    if (rank !== null) ranked.push({ entry, index, rank });
  });
  return ranked.sort((left, right) => left.rank - right.rank || left.index - right.index).map((match) => match.entry);
};

/**
 * The apps a search matches, from an ungrouped list: each whose name contains the filter, and
 * every app in a folder whose name or id contains it.
 * @template T
 * @param {readonly T[]} entries
 * @param {(item: T) => { name: string, folder?: string }} recordOf
 * @param {string} filter
 * @returns {T[]}
 */
export const searchEntries = (entries, recordOf, filter) => {
  const value = normalizeSearch(filter);
  if (value.length === 0) return [...entries];
  /** @type {Set<string>} */
  const folders = new Set();
  for (const entry of entries) {
    const record = recordOf(entry);
    const id = record.folder;
    if (id === undefined || FOLDERS[id] === undefined) continue;
    if (normalizeSearch(folderInfo(id).name).includes(value) || normalizeSearch(id).includes(value)) folders.add(id);
  }
  return entries.filter((entry) => {
    const record = recordOf(entry);
    if (normalizeSearch(record.name).includes(value)) return true;
    return record.folder !== undefined && folders.has(record.folder);
  });
};

/**
 * What Enter does with a search whose text is not a full screen command: an address always goes to
 * the Browser; otherwise the best ranked app (at least two letters, unless its name is exact), the
 * folder whose name is exact, or the web.
 * @template T
 * @param {readonly T[]} entries
 * @param {(item: T) => { name: string, folder?: string }} recordOf
 * @param {string} filter
 * @returns {{ kind: "address" | "web", text: string } | { kind: "app", entry: T } | { kind: "folder", id: string } | null}
 */
export const searchAction = (entries, recordOf, filter) => {
  const text = filter.trim();
  const value = normalizeSearch(text);
  if (value.length === 0) return null;
  if (looksLikeAddress(text)) return { kind: "address", text };
  const top = rankEntries(entries, recordOf, filter)[0];
  if (top !== undefined) {
    const rank = appMatchRank(recordOf(top).name, filter);
    if (value.length >= 2 || rank === 0) return { kind: "app", entry: top };
  }
  const folder = foldItems(entries, (item) => ({ id: "", ...recordOf(item) })).folders.find((entry) => normalizeSearch(entry.name) === value);
  if (folder !== undefined) return { kind: "folder", id: folder.id };
  return { kind: "web", text };
};
