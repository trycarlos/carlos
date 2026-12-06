/**
 * @file The desktop's arithmetic: the taskbar's clock and the Start panel's date tile, where a
 * drag may put a window and how far an edge may resize it, and the filtering and letter grouping
 * of All apps. No DOM: the views and `window-drag` keep the pointers and the elements.
 */

import { t } from "@lightstart/i18n";
import { localeOf } from "./locale.js";
import { pad } from "./time.js";

export const MIN_WIDTH = 420;
export const MIN_HEIGHT = 260;
const VISIBLE_X = 90;
const VISIBLE_Y = 40;

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ width: number, height: number }} Extent
 */

/**
 * The taskbar's two lines: the time and the date.
 * @param {Date} date
 * @returns {{ time: string, date: string }}
 */
export const clockParts = (date) => ({
  time: pad(date.getHours()) + ":" + pad(date.getMinutes()),
  date: pad(date.getDate()) + "/" + pad(date.getMonth() + 1) + "/" + date.getFullYear(),
});

/**
 * The Start panel's date tile: the day, its weekday and its month.
 * @param {Date} date
 * @returns {{ day: string, weekday: string, month: string }}
 */
export const dateParts = (date) => {
  const parts = new Intl.DateTimeFormat(localeOf(), { weekday: "long", month: "long" }).formatToParts(date);
  /** @param {string} type */
  const value = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return { day: String(date.getDate()), weekday: value("weekday"), month: value("month") };
};

/**
 * Where a drag of a title bar puts the window: it follows the pointer but keeps a strip of its
 * top and left edge inside the area above the taskbar, so it can always be grabbed again.
 * @param {Point} start the window's x and y when the drag began
 * @param {number} dx
 * @param {number} dy
 * @param {Extent} area
 * @returns {Point}
 */
export const dragPlace = (start, dx, dy, area) => ({
  x: Math.round(Math.max(0, Math.min(start.x + dx, Math.max(0, area.width - VISIBLE_X)))),
  y: Math.round(Math.max(0, Math.min(start.y + dy, Math.max(0, area.height - VISIBLE_Y)))),
});

/**
 * How large a resize makes the window: the right edge changes the width, the bottom edge the
 * height, the corner both, and neither passes its minimum or leaves the area above the taskbar.
 * @param {Extent} start the window's size when the resize began
 * @param {number} dx
 * @param {number} dy
 * @param {"r" | "b" | "br"} edge
 * @param {Extent} area
 * @param {Point} origin the window's x and y
 * @returns {Extent}
 */
export const resizeSize = (start, dx, dy, edge, area, origin) => {
  const maxWidth = Math.max(MIN_WIDTH, area.width - origin.x);
  const maxHeight = Math.max(MIN_HEIGHT, area.height - origin.y);
  const width = edge === "b" ? start.width : Math.max(MIN_WIDTH, Math.min(start.width + dx, maxWidth));
  const height = edge === "r" ? start.height : Math.max(MIN_HEIGHT, Math.min(start.height + dy, maxHeight));
  return { width: Math.round(width), height: Math.round(height) };
};

/**
 * The entries whose names contain the filter, ignoring case and the filter's own whitespace.
 * @template {{ name: string }} T
 * @param {T[]} entries
 * @param {string} filter
 * @returns {T[]}
 */
export const filterEntries = (entries, filter) => {
  const value = filter.trim().toLowerCase();
  if (value.length === 0) return entries;
  return entries.filter((entry) => entry.name.toLowerCase().includes(value));
};

/**
 * All apps under their initial, in the order given.
 * @template {{ name: string }} T
 * @param {T[]} entries
 * @returns {{ letter: string, entries: T[] }[]}
 */
export const groupByLetter = (entries) => {
  /** @type {{ letter: string, entries: T[] }[]} */
  const groups = [];
  for (const entry of entries) {
    const letter = entry.name.charAt(0).toUpperCase();
    const last = groups[groups.length - 1];
    if (last === undefined || last.letter !== letter) groups.push({ letter, entries: [entry] });
    else last.entries.push(entry);
  }
  return groups;
};

/**
 * The Browser tile's live line: "0 tabs", "1 tab", "3 tabs".
 * @param {number} count
 * @returns {string}
 */
export const tabLabel = (count) => {
  const key = "home.desktop.tabs";
  const text = t(key, { count });
  return text === key ? String(count) + (count === 1 ? " tab" : " tabs") : text;
};
