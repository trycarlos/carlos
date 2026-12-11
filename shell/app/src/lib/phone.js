/**
 * @file The pieces the call screen and the system's sheets keep: the avatar and initials, number
 * matching, and a call's elapsed time and state text. The old shell's `apps/phone.js` used these
 * inline.
 */
import { t } from "@lightstart/i18n";

/** @import { CallInfo } from "../../../contract.ts" */

const AVATAR_COLOURS = ["cobalt", "violet", "amber", "crimson", "emerald", "mauve", "orange", "magenta", "steel"];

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

/**
 * @param {string} value
 * @returns {string}
 */
const digitsOf = (value) => String(value).replace(/[^0-9]/g, "");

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
 * @param {CallInfo | null} call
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
