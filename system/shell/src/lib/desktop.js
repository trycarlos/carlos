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
/** How many workspaces the desktop has; changing this is the one place to make more or fewer. */
export const WORKSPACES = 4;
const VISIBLE_X = 90;
const VISIBLE_Y = 40;

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ width: number, height: number }} Extent
 */

/**
 * The taskbar's two lines: the time, which the clock shows large, and under it the day in words
 * (Wed 1 Dec, qua. 1 de dez.), shown small: the hour is what a glance wants.
 * @param {Date} date
 * @returns {{ time: string, date: string }}
 */
export const clockParts = (date) => ({
  time: pad(date.getHours()) + ":" + pad(date.getMinutes()),
  date: new Intl.DateTimeFormat(localeOf(), { weekday: "short", day: "numeric", month: "short" }).format(date).replace(/,/g, ""),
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
 * The rectangle a resize makes from any edge or corner: the right and bottom edges change the size,
 * the left and top edges move the origin, and neither passes the minimum size nor leaves the area
 * (the title bar stays reachable at the top and left).
 * @param {{ x: number, y: number, width: number, height: number }} start the window's rectangle when the resize began
 * @param {number} dx
 * @param {number} dy
 * @param {"l" | "t" | "r" | "b" | "tl" | "tr" | "bl" | "br"} edge
 * @param {Extent} area
 * @param {Extent} [min] the window's own smallest size, the shell's by default
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export const resizeRect = (start, dx, dy, edge, area, min = { width: MIN_WIDTH, height: MIN_HEIGHT }) => {
  const left = edge.includes("l");
  const right = edge.includes("r");
  const top = edge.includes("t");
  const bottom = edge.includes("b");
  const minWidth = min.width;
  const minHeight = min.height;
  let x = start.x;
  let y = start.y;
  let width = start.width;
  let height = start.height;
  if (left) {
    const maxX = start.x + start.width - minWidth;
    x = Math.round(Math.max(0, Math.min(start.x + dx, maxX)));
    width = start.width + (start.x - x);
  } else if (right) {
    const maxWidth = Math.max(minWidth, area.width - start.x);
    width = Math.round(Math.max(minWidth, Math.min(start.width + dx, maxWidth)));
  }
  if (top) {
    const maxY = start.y + start.height - minHeight;
    y = Math.round(Math.max(0, Math.min(start.y + dy, maxY)));
    height = start.height + (start.y - y);
  } else if (bottom) {
    const maxHeight = Math.max(minHeight, area.height - start.y);
    height = Math.round(Math.max(minHeight, Math.min(start.height + dy, maxHeight)));
  }
  return { x, y, width: Math.round(width), height: Math.round(height) };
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

/** The phrases that ask for the page's full screen from the taskbar search. @type {readonly string[]} */
export const PAGE_SCREEN_PHRASES = Object.freeze(["full screen", "fullscreen", "tela cheia"]);

/**
 * Whether the taskbar search's text is the start of a full screen phrase, and whether it is the
 * whole phrase: a row shows from three characters, while Enter runs only the whole phrase.
 * @param {string} text
 * @returns {{ show: boolean, run: boolean }}
 */
export const pageScreenCommand = (text) => {
  const value = text.trim().toLowerCase().replace(/\s+/g, " ");
  return { show: value.length >= 3 && PAGE_SCREEN_PHRASES.some((phrase) => phrase.startsWith(value)), run: PAGE_SCREEN_PHRASES.includes(value) };
};

/** @param {string} text @returns {boolean} */
export const isPageScreenQuery = (text) => pageScreenCommand(text).run;

/** @param {string} text @returns {boolean} */
export const isPageScreenStart = (text) => pageScreenCommand(text).show;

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

/**
 * The rectangle a marquee spans between where the press began and where the pointer is.
 * @param {{ x: number, y: number }} from
 * @param {{ x: number, y: number }} to
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export const marqueeRect = (from, to) => ({
  x: Math.min(from.x, to.x),
  y: Math.min(from.y, to.y),
  width: Math.abs(to.x - from.x),
  height: Math.abs(to.y - from.y),
});

/**
 * Whether two rectangles overlap: a marquee selects every item it touches, not only those inside it.
 * @param {{ x: number, y: number, width: number, height: number }} a
 * @param {{ x: number, y: number, width: number, height: number }} b
 * @returns {boolean}
 */
export const touching = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
