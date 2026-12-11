/**
 * @file What the search field makes of a query: whether it looks like an address (a host with a dot,
 * localhost, an IP, a scheme), and how a phrase becomes a task, its day and time words (English or
 * Portuguese) read out of the title into a caption: "Dentist tomorrow at 3pm" is "Dentist",
 * "Tomorrow · 15:00 · a task".
 */

import { t } from "@lightstart/i18n";

/**
 * A person as the search reads them, and one of their records' cards.
 * @typedef {{ id: string, name: string, favorite?: boolean }} SearchPerson
 * @typedef {{ person: string, handles?: readonly { kind?: string, value?: string, label?: string }[] }} SearchRecord
 * @typedef {{ id: string, name: string, numbers: { number: string, kind: string }[], favorite: boolean }} SearchContact
 */

/**
 * @param {unknown} value
 * @returns {string}
 */
const textOf = (value) => (typeof value === "string" ? value : "");

/**
 * A dictionary word, or the English it ships with when the page has no dictionary yet.
 * @param {string} key
 * @param {string} english
 * @returns {string}
 */
const word = (key, english) => {
  const text = t(key);
  return text === key ? english : text;
};
/**
 * @param {string} value
 * @returns {boolean}
 */
export const looksLikeAddress = (value) => {
  if (/\s/.test(value)) return false;
  const authority = value.split(/[/?#]/)[0].replace(/^.*@/, "");
  if (authority.length === 0) return false;
  if (authority.startsWith("[")) return true;
  const host = authority.split(":")[0];
  if (host.toLowerCase() === "localhost") return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value) && !/^\d+$/.test(host)) return true;
  return host.includes(".") && !host.startsWith(".") && !host.includes("..") && !host.endsWith(".");
};
const DAY_WORDS = [
  { re: /\b(?:today|hoje)\b/gi, key: "today", label: "Today" },
  { re: /\b(?:tomorrow|amanh[aã])(?![a-zà-ú])/gi, key: "tomorrow", label: "Tomorrow" },
  { re: /\b(?:sunday|domingo)\b/gi, key: "sunday", label: "Sunday" },
  { re: /\b(?:monday|segunda(?:-feira)?)\b/gi, key: "monday", label: "Monday" },
  { re: /\b(?:tuesday|ter[cç]a(?:-feira)?)\b/gi, key: "tuesday", label: "Tuesday" },
  { re: /\b(?:wednesday|quarta(?:-feira)?)\b/gi, key: "wednesday", label: "Wednesday" },
  { re: /\b(?:thursday|quinta(?:-feira)?)\b/gi, key: "thursday", label: "Thursday" },
  { re: /\b(?:friday|sexta(?:-feira)?)\b/gi, key: "friday", label: "Friday" },
  { re: /\b(?:saturday|s[aá]bado)\b/gi, key: "saturday", label: "Saturday" },
];

const TIME_PATTERNS = [
  { re: /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i, hour: 1, minute: 2, ampm: 3 },
  { re: /(?:^|[\s,])(?:at|às|as)\s+(\d{1,2})(?::(\d{2}))?\s*h?(?=$|[\s,.;])/i, hour: 1, minute: 2, ampm: 0 },
  { re: /\b(\d{1,2})\s*h(?::?(\d{2}))?\b/i, hour: 1, minute: 2, ampm: 0 },
  { re: /\b(\d{1,2}):(\d{2})\b/, hour: 1, minute: 2, ampm: 0 },
];

/** @param {number} value */
const pad = (value) => String(value).padStart(2, "0");

/**
 * @param {string} text
 * @returns {{ title: string, caption: string }}
 */
export const readTask = (text) => {
  /** @type {{ start: number, end: number }[]} */
  const spans = [];
  /** @type {string | null} */
  let day = null;
  let dayAt = -1;
  for (const entry of DAY_WORDS)
    for (const match of text.matchAll(entry.re)) {
      const start = match.index ?? 0;
      spans.push({ start, end: start + match[0].length });
      if (start > dayAt) {
        dayAt = start;
        day = word("home.search.day." + entry.key, entry.label);
      }
    }

  /** @type {string | null} */
  let time = null;
  /** @type {{ start: number, end: number } | null} */
  let timeSpan = null;
  for (const pattern of TIME_PATTERNS) {
    const match = pattern.re.exec(text);
    if (match === null) continue;
    let hours = Number(match[pattern.hour]);
    const rawMinute = pattern.minute > 0 ? match[pattern.minute] : undefined;
    const rawAmpm = pattern.ampm > 0 ? match[pattern.ampm] : undefined;
    const minute = rawMinute === undefined || rawMinute === "" ? 0 : Number(rawMinute);
    if (!Number.isInteger(hours) || minute < 0 || minute > 59) continue;
    if (rawAmpm !== undefined && rawAmpm !== "") {
      if (hours < 1 || hours > 12) continue;
      hours = (hours % 12) + (rawAmpm.toLowerCase() === "pm" ? 12 : 0);
    }
    if (hours > 23) continue;
    time = pad(hours) + ":" + pad(minute);
    const leading = match[0].length - match[0].trimStart().length;
    let start = match.index + leading;
    const prefix = /(?:^|[\s,])(?:at|às|as)\s+$/i.exec(text.slice(0, start));
    if (prefix !== null) start -= prefix[0].length;
    timeSpan = { start, end: match.index + match[0].length };
    break;
  }
  if (timeSpan !== null) spans.push(timeSpan);

  let title = text;
  for (const span of spans.sort((left, right) => right.start - left.start))
    title = title.slice(0, span.start) + " " + title.slice(span.end);

  title = title.replace(/\s+/g, " ").replace(/^[\s,.;:-]+/, "").replace(/[\s,.;:-]+$/, "").slice(0, 200);
  if (title.length > 0) title = title.slice(0, 1).toUpperCase() + title.slice(1);

  /** @type {string[]} */
  const parts = [];
  if (day !== null) parts.push(day);
  if (time !== null) parts.push(time);
  const task = word("home.search.task", "a task");
  return { title, caption: parts.length > 0 ? parts.join(" · ") + " · " + task : task };
};

/**
 * The people a search shows, as Phone's contact shape: a person whose name has the words, or
 * whose records' telephone handles have the query's digits.
 * @param {readonly SearchPerson[]} persons
 * @param {readonly SearchRecord[]} records
 * @param {string} search
 * @returns {SearchContact[]}
 */
export const peopleResults = (persons, records, search) => {
  const value = search.trim().toLowerCase();
  if (value.length === 0) return [];
  const digits = value.replace(/[^0-9]/g, "");
  /** @type {SearchContact[]} */
  const found = [];
  for (const person of persons) {
    /** @type {{ number: string, kind: string }[]} */
    const numbers = [];
    for (const record of records) {
      if (record.person !== person.id) continue;
      for (const handle of record.handles ?? []) {
        if (handle.kind !== "tel") continue;
        const number = textOf(handle.value).replace(/^tel:/, "").trim();
        if (number.length === 0 || numbers.some((entry) => entry.number.replace(/[^0-9]/g, "") === number.replace(/[^0-9]/g, ""))) continue;
        const label = textOf(handle.label);
        numbers.push({ number, kind: label === "mobile" || label === "home" || label === "work" ? label : "other" });
      }
    }
    const byName = person.name.toLowerCase().includes(value);
    const byDigits = digits.length > 0 && numbers.some((entry) => entry.number.replace(/[^0-9]/g, "").includes(digits));
    if (byName || byDigits) found.push({ id: person.id, name: person.name, numbers, favorite: person.favorite === true });
  }
  return found;
};
