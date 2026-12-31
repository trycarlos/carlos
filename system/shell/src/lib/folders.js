/**
 * @file The folders the homes gather apps in (design/studio, A). An app's record names its folder
 * (`folder`, checked against the catalogue's `folders` in `docs/api/current.json`); this table gives each folder the order of
 * its apps, and the dictionary its name and a line on what it is (folders.<id>.name, .caption). A
 * folder is drawn only when at least two of its apps are installed; one alone stands as itself.
 * Folders the person makes can be added to the same shape later.
 */
import { t } from "@lightstart/i18n";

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
 * The apps a search matches, from an ungrouped list: each whose name contains the filter, and
 * every app in a folder whose name or id contains it.
 * @template T
 * @param {readonly T[]} entries
 * @param {(item: T) => { name: string, folder?: string }} recordOf
 * @param {string} filter
 * @returns {T[]}
 */
export const searchEntries = (entries, recordOf, filter) => {
  const value = filter.trim().toLowerCase();
  if (value.length === 0) return [...entries];
  /** @type {Set<string>} */
  const folders = new Set();
  for (const entry of entries) {
    const record = recordOf(entry);
    const id = record.folder;
    if (id === undefined || FOLDERS[id] === undefined) continue;
    if (folderInfo(id).name.toLowerCase().includes(value) || id.toLowerCase().includes(value)) folders.add(id);
  }
  return entries.filter((entry) => {
    const record = recordOf(entry);
    if (record.name.toLowerCase().includes(value)) return true;
    return record.folder !== undefined && folders.has(record.folder);
  });
};
