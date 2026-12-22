/** @file How a conversation is drawn: runs by one speaker, a time under each run, a line per day. Pure. */
/** @import { Message } from "../models/message.js" */

const RUN = 5 * 60_000;
const COLORS = ["#4fb3bf", "#e0a458", "#c98bdb", "#7fc97f", "#e88b8b", "#8fa8f0", "#d6c15a", "#6fcfa8"];

/** @param {number} at */
const dayOf = (at) => new Date(at).toDateString();

/** @param {number} at @returns {string} */
export const clock = (at) => new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(at);

/**
 * When a chat last spoke, as its row says it: the time today, the weekday this week, else the date.
 * @param {number} at
 * @param {number} [now]
 * @returns {string}
 */
export const when = (at, now = Date.now()) => {
  if (at === 0) return "";
  if (dayOf(at) === dayOf(now)) return clock(at);
  const recent = now - at < 6 * 86_400_000;
  return new Intl.DateTimeFormat(undefined, recent ? { weekday: "short" } : { day: "2-digit", month: "2-digit", year: "2-digit" }).format(at);
};

/** @param {number} at @returns {string} */
export const dayName = (at) => new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(at);

/** An author's colour, the same one each time. @param {string} id @returns {string} */
export const colorOf = (id) => COLORS[[...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length] ?? "";

/**
 * Each message with its place in its run, whether its time is drawn, and the day it opens.
 * @param {Message[]} rows oldest first
 * @returns {{ row: Message, position: "single" | "first" | "middle" | "last", timed: boolean, day: string }[]}
 */
export const placed = (rows) => {
  /** @param {Message | undefined} a @param {Message | undefined} b */
  const together = (a, b) => a !== undefined && b !== undefined && a.mine === b.mine && a.author === b.author && b.at - a.at < RUN && dayOf(a.at) === dayOf(b.at);
  return rows.map((row, i) => {
    const after = together(rows[i - 1], row);
    const before = together(row, rows[i + 1]);
    const previous = rows[i - 1];
    return {
      row,
      position: after ? before ? "middle" : "last" : before ? "first" : "single",
      timed: !before,
      day: previous === undefined || dayOf(previous.at) !== dayOf(row.at) ? dayName(row.at) : "",
    };
  });
};
