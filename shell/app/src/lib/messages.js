/**
 * @file The Messages app's pure pieces: the list's time labels, the avatar letter and colour, the
 * digits of a number, the contact a number belongs to, and the search over the conversations. The
 * old shell's `apps/messages.js` used these inline; no text or number is ever logged.
 */

/** @import { Contact, Conversation } from "../../../contract.ts" */

import { dayShortMonth, dayWord, weekdayShort } from "./locale.js";

const COLOURS = [
  "var(--color-teal)",
  "var(--color-cobalt)",
  "var(--color-magenta)",
  "var(--color-amber)",
  "var(--color-violet)",
  "var(--color-mauve)",
  "var(--color-emerald)",
  "var(--color-steel)",
  "var(--color-crimson)",
];

/**
 * @param {number} value
 * @returns {string}
 */
const pad = (value) => String(value).padStart(2, "0");

/**
 * A conversation's time as the list shows it: the clock today, "Yesterday", the weekday within a
 * week, else the day and month.
 * @param {number} at
 * @returns {string}
 */
export const formatTime = (at) => {
  const then = new Date(at);
  if (Number.isNaN(then.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime();
  const time = pad(then.getHours()) + ":" + pad(then.getMinutes());
  if (day === today) return time;
  if (day === today - 86400000) return dayWord(-1);
  if (day < today && today - day < 7 * 86400000) return weekdayShort(then.getDay());
  return dayShortMonth(then);
};

/**
 * The letter an avatar shows: the first letter of a name, or the first digit of a number.
 * @param {string} value
 * @returns {string}
 */
export const avatarChar = (value) => {
  const text = String(value).trim();
  if (text.length === 0) return "?";
  if (/[a-z]/i.test(text.charAt(0))) return text.charAt(0).toUpperCase();
  const digits = text.replace(/[^0-9]/g, "");
  return digits.length > 0 ? digits[0] : "?";
};

/**
 * @param {string} value
 * @returns {string}
 */
export const digitsOf = (value) => String(value).replace(/[^0-9]/g, "");

/**
 * The avatar's colour, from the number or name it shows.
 * @param {string} value
 * @returns {string}
 */
export const avatarColour = (value) => {
  let sum = 0;
  for (const char of String(value)) sum += char.codePointAt(0) || 0;
  return COLOURS[sum % COLOURS.length];
};

/**
 * A conversation's number as the person's contact names it: the same digits, or the last eight
 * when both carry at least that many (the country code may be written differently).
 * @param {Contact[]} contacts
 * @param {string} number
 * @returns {Contact | null}
 */
export const contactFor = (contacts, number) => {
  const digits = digitsOf(number);
  if (digits.length === 0) return null;
  for (const contact of contacts)
    for (const entry of contact.numbers || []) {
      const other = digitsOf(entry.number);
      if (other.length === 0) continue;
      if (other === digits) return contact;
      if (digits.length >= 8 && other.length >= 8 && digits.slice(-8) === other.slice(-8)) return contact;
    }

  return null;
};

/**
 * @param {Contact[]} contacts
 * @param {string} number
 * @returns {string}
 */
export const nameFor = (contacts, number) => {
  const contact = contactFor(contacts, number);
  return contact !== null ? contact.name : number;
};

/**
 * The conversations a search shows: the contact's name, the number or the last line.
 * @param {Conversation[]} conversations
 * @param {string} search
 * @param {Contact[]} contacts
 * @returns {Conversation[]}
 */
export const filterConversations = (conversations, search, contacts) => {
  const value = search.trim().toLowerCase();
  if (value.length === 0) return conversations;
  return conversations.filter((entry) =>
    nameFor(contacts, entry.number).toLowerCase().includes(value) ||
    entry.number.toLowerCase().includes(value) ||
    entry.last.toLowerCase().includes(value),
  );
};
