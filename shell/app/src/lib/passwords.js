/**
 * @file carlOS's passwords, away from the page: a strong password made without a bias or a
 * confusable character, the origins carlOS saves for, and how a saved login is named. The secrets
 * themselves are the backend's; nothing here reads or keeps one.
 */

/**
 * The shape of a saved login as the backend reports it: never its password.
 * @typedef {{ id: string, origin: string, username: string, created: number, used: number }} SavedLogin
 */

/**
 * What the backend says about a login a page sent: nothing to do, save it, or update the saved one
 * with this id (when the username is already saved with another password).
 * @typedef {{ ask: "none" } | { ask: "save" } | { ask: "update", id: string }} LoginOffer
 */

/** @typedef {"password" | "new-password" | "username" | ""} LoginRole */

/**
 * An entry the keyboard's strip offers in a login field: a saved login or the strong password.
 * @typedef {{ text: string, kind: "login" | "strong", id?: string }} LoginOfferEntry
 */

/** The lowercase letters a strong password is made from: no l or o. */
export const STRONG_LETTERS = "abcdefghijkmnpqrstuvwxyz";
/** The lowercase letters and digits a strong password is made from: no l, 1, o or 0. */
export const STRONG_LOWER = STRONG_LETTERS + "23456789";
/** The uppercase letters: no I or O. */
export const STRONG_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
/** The digits a strong password is made from: no 0 or 1. */
export const STRONG_DIGITS = "23456789";
/** A strong password's groups of characters. */
export const STRONG_GROUPS = 3;
export const STRONG_GROUP_SIZE = 6;

/** A source of random values into the array it is given. @typedef {(array: Uint32Array) => void} RandomSource */

/**
 * A number from 0 to `max - 1`, without a bias: the values a random source gives are rejected from
 * the top of its range until what remains divides evenly by `max`.
 * @param {number} max
 * @param {RandomSource} randomValues
 * @returns {number}
 */
const randomInt = (max, randomValues) => {
  const limit = Math.floor(0x100000000 / max) * max;
  const array = new Uint32Array(1);
  for (;;) {
    randomValues(array);
    if (array[0] < limit) return array[0] % max;
  }
};

/**
 * A strong password: three groups of six characters joined by "-", lowercase letters and digits,
 * exactly one uppercase letter and at least one digit, and no character that is easily mistaken for
 * another.
 * @param {RandomSource} [randomValues]
 * @returns {string}
 */
export const strongPassword = (randomValues = (array) => {
  crypto.getRandomValues(/** @type {Uint32Array<ArrayBuffer>} */ (array));
}) => {
  const pick = (/** @type {string} */ list) => list[randomInt(list.length, randomValues)];
  /** @type {string[]} */
  const chars = [];
  for (let i = 0; i < STRONG_GROUPS * STRONG_GROUP_SIZE; i++) chars.push(pick(STRONG_LOWER));
  if (!chars.some((char) => STRONG_DIGITS.includes(char))) chars[randomInt(chars.length, randomValues)] = pick(STRONG_DIGITS);
  if (!chars.some((char) => STRONG_LETTERS.includes(char))) chars[randomInt(chars.length, randomValues)] = pick(STRONG_LETTERS);
  /** @type {number[]} */
  const letters = [];
  for (let i = 0; i < chars.length; i++) if (STRONG_LETTERS.includes(chars[i])) letters.push(i);
  chars[letters[randomInt(letters.length, randomValues)]] = pick(STRONG_UPPER);
  /** @type {string[]} */
  const groups = [];
  for (let i = 0; i < STRONG_GROUPS; i++) groups.push(chars.slice(i * STRONG_GROUP_SIZE, (i + 1) * STRONG_GROUP_SIZE).join(""));
  return groups.join("-");
};

/**
 * Whether carlOS saves logins for this origin: any https address, and http only for localhost.
 * @param {string} origin
 * @returns {boolean}
 */
export const savableOrigin = (origin) => {
  if (typeof origin !== "string" || origin.length === 0) return false;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.origin !== origin) return false;
  if (url.protocol === "https:") return url.hostname.length > 0;
  if (url.protocol === "http:") return url.hostname === "localhost" || url.hostname === "127.0.0.1";
  return false;
};

/**
 * A saved login's label in the strip and Settings: its username, or the words for one saved without
 * one.
 * @param {SavedLogin} login
 * @param {string} [empty]
 * @returns {string}
 */
export const loginLabel = (login, empty = "Saved password") => (login.username.length > 0 ? login.username : empty);

/**
 * A site's host as Settings names it: no scheme, and no www.
 * @param {string} origin
 * @returns {string}
 */
export const hostOfOrigin = (origin) => {
  try {
    return new URL(origin).hostname.replace(/^www\./, "");
  } catch {
    return origin;
  }
};
