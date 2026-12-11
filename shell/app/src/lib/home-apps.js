/**
 * @file The apps a home package lists (home.apps): the person's first block in a set order, every
 * other app by name, and the dock's four; each with its mark (a picture, a glyph from the shell's
 * icon set as a URL the package can load, or letters, on its colour in the theme, in its square;
 * when the contrast rule says that colour vanishes on the ground, on a tone of the ground instead)
 * and what it has to say live.
 */

/** @import { App } from "../../../contract.ts" */

import { t } from "@lightstart/i18n";
import { inkOn, markOf } from "./mark.js";
import { markOn, markTone } from "./theme.js";

/**
 * @typedef {{ image: string, glyph: string, text: string, color: string, ink: boolean, on: "square" | "ink" }} HomeMark
 * @typedef {{ id: string, name: string, mark: HomeMark, live: string }} HomeApp
 * @typedef {{ pinned: HomeApp[], others: HomeApp[], dock: HomeApp[] }} HomeApps
 * @typedef {{ id: string, record: App, start: boolean }} HomeEntry
 * @typedef {{ entries: readonly HomeEntry[], live: Readonly<Record<string, string>>, icons: string, ground?: string, ink?: string }} HomeAppsInput
 */

/** The shell's apps a home's first block starts with, in this order; then the installed ones on Start. */
export const PINNED = Object.freeze(["browser", "files", "photos", "music", "people", "settings", "store", "tasks", "notes"]);

/** The dock: the four a phone opens all day. */
export const DOCK = Object.freeze(["phone", "browser", "messages", "camera"]);

/** How many apps a block holds. */
export const BLOCK = 10;

/**
 * @param {HomeEntry} entry
 * @param {Readonly<Record<string, string>>} live
 * @param {string} icons where the shell's icons are served, ending in "/"
 * @param {string} ground the theme's ground, for the contrast rule
 * @param {string} ink the theme's ink: a mark whose colour vanishes on the ground gets a square in
 *   a tone between the two (markTone), its glyph in what reads on it; with no ink, its glyph alone
 * @returns {HomeApp}
 */
const homeAppOf = (entry, live, icons, ground, ink) => {
  const mark = markOf(entry.record);
  const glyph = mark.image.length === 0 && mark.glyph.length > 0 ? icons + "os-" + mark.glyph + ".svg" : "";
  const vanishes = mark.image.length === 0 && markOn(mark.color, ground) === "ink";
  const tone = vanishes && ink.length > 0 ? markTone(ground, ink) : "";
  const color = tone.length > 0 ? tone : mark.color;
  return {
    id: entry.id,
    name: entry.record.name,
    mark: {
      image: mark.image,
      glyph,
      text: mark.image.length === 0 && glyph.length === 0 ? mark.text : "",
      color,
      ink: tone.length > 0 ? inkOn(tone) : mark.ink,
      on: vanishes && tone.length === 0 ? "ink" : "square",
    },
    live: live[entry.id] ?? "",
  };
};

/**
 * @param {HomeAppsInput} input
 * @returns {HomeApps}
 */
export const homeApps = (input) => {
  const byId = new Map(input.entries.map((entry) => [entry.id, entry]));
  /** @type {HomeEntry[]} */
  const first = [];
  for (const id of PINNED) {
    const entry = byId.get(id);
    if (entry !== undefined) first.push(entry);
  }
  for (const entry of input.entries)
    if (entry.start && !PINNED.includes(entry.id) && !DOCK.includes(entry.id) && !first.includes(entry)) first.push(entry);
  const pinned = first.slice(0, BLOCK);
  const others = input.entries
    .filter((entry) => !pinned.includes(entry))
    .sort((a, b) => a.record.name.localeCompare(b.record.name));
  const dock = DOCK.map((id) => byId.get(id)).filter((entry) => entry !== undefined);
  return {
    pinned: pinned.map((entry) => homeAppOf(entry, input.live, input.icons, input.ground ?? "", input.ink ?? "")),
    others: others.map((entry) => homeAppOf(entry, input.live, input.icons, input.ground ?? "", input.ink ?? "")),
    dock: dock.map((entry) => homeAppOf(entry, input.live, input.icons, input.ground ?? "", input.ink ?? "")),
  };
};

/**
 * A dictionary word, or the English it ships with when the page has no dictionary yet.
 * @param {string} key
 * @param {string} english
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const word = (key, english, params = {}) => {
  const text = t(key, params);
  return text === key ? english : text;
};

/**
 * What each app has to say on a home, in a few words: new messages (the hub's count per app),
 * missed calls, the tasks left today.
 * @param {{ hub: readonly { id: string, count: number }[], missed: number, tasksLeft: number }} input
 * @returns {Record<string, string>}
 */
export const homeLive = (input) => {
  /** @type {Record<string, string>} */
  const live = {};
  for (const entry of input.hub) if (entry.count > 0) live[entry.id] = word("home.hub.new", String(entry.count) + " new", { count: entry.count });
  if (input.missed > 0) live.phone = word("home.hub.missed", String(input.missed) + " missed", { count: input.missed });
  if (input.tasksLeft > 0) live.tasks = word("home.hub.left", String(input.tasksLeft) + " left", { count: input.tasksLeft });
  return live;
};
