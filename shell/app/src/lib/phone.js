/**
 * @file The Phone app's pure pieces: the avatar and initials, the keypad's number format, a name's
 * T9 digits, number matching, the people a contact holds, the recents collapsed by missed calls,
 * the people the keypad matches, and a call's elapsed time. The old shell's `apps/phone.js` and
 * `shell/call.js` used these inline.
 */
import { digitsOf } from "./messages.js";
import { t } from "@lightstart/i18n";

/** @import { CallLogEntry, Contact } from "../../../contract.ts" */
/** @typedef {CallLogEntry & { count: number }} CollapsedCall */
/** @typedef {{ contact: Contact, kind: string, number: string }} ContactMatch */

export { digitsOf, formatTime } from "./messages.js";

/**
 * A key's text, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const text = (key, fallback, params) => {
  const value = t(key, params);
  return value === key ? fallback : value;
};

const AVATAR_COLOURS = ["cobalt", "violet", "amber", "crimson", "emerald", "mauve", "orange", "magenta", "steel"];

const LETTER_DIGITS = { ABC: "2", DEF: "3", GHI: "4", JKL: "5", MNO: "6", PQRS: "7", TUV: "8", WXYZ: "9" };

/**
 * @param {string} name
 * @returns {string}
 */
export const avatarColour = (name) => {
  let sum = 0;
  for (const char of String(name)) sum += char.codePointAt(0) || 0;
  return "var(--color-" + AVATAR_COLOURS[sum % AVATAR_COLOURS.length] + ")";
};

/**
 * @param {string} name
 * @returns {string}
 */
export const initialOf = (name) => {
  const letter = String(name).trim().charAt(0);
  return letter.length > 0 ? letter.toUpperCase() : "?";
};

/**
 * The number as the keypad shows it: 21 5550-01.
 * @param {string} value
 * @returns {string}
 */
export const formatDial = (value) => {
  const clean = String(value).replace(/[^0-9*#+]/g, "");
  if (!/^[0-9]+$/.test(clean)) return clean;
  if (clean.length <= 2) return clean;
  if (clean.length <= 6) return clean.slice(0, 2) + " " + clean.slice(2);
  return clean.slice(0, 2) + " " + clean.slice(2, 6) + "-" + clean.slice(6);
};

/**
 * A name as the keypad's letters would type it (T9), for matching while dialing.
 * @param {string} name
 * @returns {string}
 */
export const nameDigits = (name) => {
  let out = "";
  for (const char of String(name).toUpperCase())
    for (const [letters, digit] of Object.entries(LETTER_DIGITS))
      if (letters.includes(char)) {
        out += digit;
        break;
      }

  return out;
};

/**
 * @param {string} left
 * @param {string} right
 * @returns {boolean}
 */
export const numberMatch = (left, right) => {
  const a = digitsOf(left);
  const b = digitsOf(right);
  if (a.length === 0 || b.length === 0) return false;
  if (a === b) return true;
  return a.length >= 8 && b.length >= 8 && a.slice(-8) === b.slice(-8);
};

/**
 * @param {Contact[]} contacts
 * @param {string} number
 * @returns {ContactMatch | null}
 */
export const contactFor = (contacts, number) => {
  for (const contact of contacts)
    for (const entry of contact.numbers || [])
      if (numberMatch(entry.number, number)) return { contact, kind: entry.kind || "mobile", number: entry.number };

  return null;
};

/**
 * @param {Contact[]} contacts
 * @param {string} id
 * @returns {Contact | null}
 */
export const contactById = (contacts, id) => contacts.find((contact) => contact.id === id) ?? null;

/**
 * @param {Contact | null} person
 * @param {CallLogEntry[]} log
 * @returns {CallLogEntry[]}
 */
export const personCalls = (person, log) => {
  if (person === null) return [];
  return log.filter((entry) => (person.numbers || []).some((number) => numberMatch(number.number, entry.number)));
};

/**
 * The recents as the list draws them: consecutive missed calls from one number become one row.
 * @param {CallLogEntry[]} entries
 * @returns {CollapsedCall[]}
 */
export const collapseLog = (entries) => {
  /** @type {CollapsedCall[]} */
  const rows = [];
  for (const entry of entries) {
    const last = rows[rows.length - 1];
    if (entry.missed && last !== undefined && last.missed && numberMatch(last.number, entry.number)) {
      last.count += 1;
      continue;
    }
    rows.push({ ...entry, count: entry.missed ? 1 : 0 });
  }
  return rows;
};

/**
 * The people the keypad matches by number or by the start of their name's T9 digits.
 * @param {Contact[]} contacts
 * @param {string} keypadText
 * @returns {Contact[]}
 */
export const matchingPeople = (contacts, keypadText) => {
  const typed = digitsOf(keypadText);
  if (typed.length === 0) return [];
  /** @type {Contact[]} */
  const found = [];
  for (const person of contacts) {
    if (found.includes(person)) continue;
    const byNumber = (person.numbers || []).some((entry) => digitsOf(entry.number).includes(typed));
    if (byNumber || nameDigits(person.name).startsWith(typed)) found.push(person);
  }
  return found;
};

/**
 * @param {Contact[]} contacts
 * @param {string} keypadText
 * @returns {string}
 */
export const matchText = (contacts, keypadText) => {
  const names = matchingPeople(contacts, keypadText).map((person) => person.name);
  if (names.length === 0) return "";
  if (names.length <= 2) return names.join(" · ");
  const more = names.length - 2;
  return names.slice(0, 2).join(" · ") + " · " + text("phone.keypad.more", String(more) + " more", { count: more });
};

/**
 * An active call's timer: mm:ss, or h:mm:ss after an hour.
 * @param {number} ms
 * @returns {string}
 */
export const elapsed = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return String(hours) + ":" + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
};

/**
 * @param {import("../../../contract.ts").CallInfo | null} call
 * @param {number} now
 * @returns {string}
 */
export const callStateText = (call, now) => {
  if (call === null) return "";
  if (call.state === "ended") return text("phone.callscreen.state.ended", "Call ended");
  if (call.state === "ringing") return text("phone.callscreen.state.ringing", "Incoming call");
  if (call.state === "dialing") return text("phone.callscreen.state.dialing", "Calling…");
  const from = typeof call.answeredAt === "number" && call.answeredAt > 0 ? call.answeredAt : call.startedAt;
  return elapsed(now - from);
};
