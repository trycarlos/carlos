/**
 * @file The on-screen keyboard's rules, away from the DOM: the two layouts, the accents and symbols
 * a held key offers, which characters count as a word, the sentence endings that shift the next
 * letter, the shift tap's once/lock cycle, and the double space that becomes a full stop. The
 * keyboard can't read a page's field, so it also knows how to read the word before a caret in one
 * of the shell's own fields.
 */

/** @typedef {"letters" | "symbols"} Layer */
/** @typedef {"off" | "once" | "lock"} Shift */

/** @type {ReadonlyArray<string>} */
export const LETTERS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
/** @type {ReadonlyArray<string>} */
export const SYMBOLS = ["1234567890", "@#$%&-+()/", "*\"':;!?"];
export const EDITABLE = "input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=password], input[type=number], textarea, [contenteditable=''], [contenteditable=true]";
export const REPEAT_DELAY = 400;
export const REPEAT_EVERY = 60;
export const VARIANT_DELAY = 400;
export const DOUBLE_SPACE_MS = 400;
/** @type {ReadonlyArray<string>} */
export const SENTENCE_ENDS = [". ", "! ", "? "];

/** @type {Readonly<Record<string, string>>} */
const LETTER_VARIANTS = {
  a: "áàâãä",
  e: "éèêë",
  i: "íìîï",
  o: "óòôõö",
  u: "úùûü",
  c: "ç",
  n: "ñ",
};
/** @type {Readonly<Record<string, string>>} */
const SYMBOL_VARIANTS = { "-": "–—", ".": "…", "?": "¿", "!": "¡", $: "€£¢" };

/**
 * The accents or symbols a held key offers, in the case the layout is drawn in.
 * @param {Layer} layer
 * @param {string} char the key's layout character
 * @param {Shift} shift
 * @returns {string[]}
 */
export const variantsFor = (layer, char, shift) => {
  if (layer === "letters") {
    const list = LETTER_VARIANTS[char.toLowerCase()];
    if (list === undefined) return [];
    return [...list].map((variant) => (shift !== "off" ? variant.toUpperCase() : variant));
  }
  const list = SYMBOL_VARIANTS[char];
  return list === undefined ? [] : [...list];
};

/**
 * Whether a typed character belongs to the word being typed (a letter or an apostrophe).
 * @param {string} char
 * @returns {boolean}
 */
export const isWordChar = (char) => /^[\p{L}']$/u.test(char);

/**
 * @param {string} typed the last two characters typed
 * @returns {boolean}
 */
export const isSentenceEnd = (typed) => SENTENCE_ENDS.includes(typed);

/**
 * What the shift is after a character is typed: a once shift goes after a letter, and a sentence
 * ending raises the next letter; a lock stays until shift is tapped (a password's capitals).
 * @param {Layer} layer
 * @param {Shift} shift
 * @param {string} typed the last two characters typed, after this one
 * @returns {Shift}
 */
export const shiftAfterChar = (layer, shift, typed) => {
  if (layer !== "letters" || shift === "lock") return shift;
  const next = shift === "once" ? "off" : shift;
  return isSentenceEnd(typed) ? "once" : next;
};

/**
 * What the shift is after a space: a sentence ending raises the next letter, a lock stays.
 * @param {Shift} shift
 * @param {string} typed the last two characters typed, after the space
 * @returns {Shift}
 */
export const shiftAfterSpace = (shift, typed) => (shift !== "lock" && isSentenceEnd(typed) ? "once" : shift);

/**
 * What a tap on shift does: off to once, a second tap on a once the tap made locks it (the capitals
 * stay until shift is tapped again), and a once a sentence's start made goes off; lock to off.
 * @param {Shift} shift
 * @param {boolean} tapped whether a once shift came from a tap on shift
 * @returns {Shift}
 */
export const shiftAfterTap = (shift, tapped) => {
  if (shift === "lock") return "off";
  if (shift === "once") return tapped ? "lock" : "off";
  return "once";
};

/**
 * Whether a space now is the second of a quick double space, which becomes a full stop instead.
 * @param {string} typed the last two characters typed
 * @param {number} now
 * @param {number} lastSpaceAt
 * @returns {boolean}
 */
export const isDoubleSpace = (typed, now, lastSpaceAt) => typed.endsWith(" ") && now - lastSpaceAt < DOUBLE_SPACE_MS;

/**
 * The word before a caret in a field's value, as the suggestion strip reads it.
 * @param {string} value
 * @param {number} caret
 * @returns {string}
 */
export const wordBefore = (value, caret) => {
  const match = /[\p{L}']+$/u.exec(value.slice(0, caret));
  return match === null ? "" : match[0];
};
