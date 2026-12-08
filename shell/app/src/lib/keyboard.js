/**
 * @file The on-screen keyboard's rules, away from the DOM: the two layouts, the accents and symbols
 * a held key offers, which characters count as a word, the sentence endings that shift the next
 * letter, the shift tap's once/lock cycle, the double space that becomes a full stop, and what a
 * field is (its kind, its Enter, how it capitalises, whether to suggest and learn). The
 * keyboard can't read a page's field, so it also knows how to read the word before a caret in one
 * of the shell's own fields.
 */

/** @typedef {"letters" | "symbols" | "pad" | "emoji"} Layer */
/** A key that is not text: deleting, Enter, and the caret moved a character. @typedef {"Backspace" | "Enter" | "ArrowLeft" | "ArrowRight"} KeyName */
/** One edit a keyboard sends to the focused field: text at the caret, or a key. @typedef {{ text: string } | { key: KeyName }} KeyOp */
/** @typedef {"text" | "password" | "email" | "number" | "tel" | "url" | "search"} FieldKind */
/** @typedef {"enter" | "done" | "go" | "next" | "previous" | "search" | "send"} EnterKey */
/** @typedef {"sentences" | "words" | "characters" | "none"} Capitalize */
/**
 * What a field asks of the keyboard: its kind, what Enter does, how it capitalises, and whether
 * the keyboard may suggest words and learn what is typed (never in a password, an address or a
 * number), and whether it takes digits (a number, a phone number, or a PIN: a password asking for
 * the numeric keyboard), so the keyboard opens on the number pad.
 * @typedef {{ kind: FieldKind, enter: EnterKey, capitalize: Capitalize, suggest: boolean, numeric: boolean }} FieldInfo
 */
/**
 * A field's attributes as read from it, in the shell's page or a frame's (the field script).
 * @typedef {{ tag?: string, type?: string, inputmode?: string, enterkeyhint?: string, autocapitalize?: string, autocorrect?: string, spellcheck?: string, multiline?: boolean }} FieldAttrs
 */
/** @typedef {"off" | "once" | "lock"} Shift */

/** @type {ReadonlyArray<string>} */
export const LETTERS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
/** @type {ReadonlyArray<string>} */
export const SYMBOLS = ["1234567890", "@#$%&-+()/", "*\"':;!?"];
/** The number pad's rows, and the keys beside 0 for a number and for a phone number. @type {ReadonlyArray<string>} */
export const PAD = ["123", "456", "789"];
export const PAD_NUMBER = ".";
/** The emoji layer's rows: the faces, hands and hearts people send most. @type {ReadonlyArray<ReadonlyArray<string>>} */
export const EMOJI = [
  ["😀", "😂", "🥹", "😊", "😍", "😘", "😎", "🤔"],
  ["😅", "😭", "😡", "😴", "🥳", "😬", "🙄", "😢"],
  ["👍", "👎", "👏", "🙏", "👋", "💪", "🤝", "✌️"],
  ["❤️", "🔥", "✨", "🎉", "💯", "✅", "⭐", "☕"],
];
export const PAD_TEL = "+";
export const EDITABLE = "input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=password], input[type=number], input[type=tel], textarea, [contenteditable=''], [contenteditable=true]";
export const REPEAT_DELAY = 400;
export const REPEAT_EVERY = 60;
export const VARIANT_DELAY = 400;
export const DOUBLE_SPACE_MS = 400;
/** How far a finger slides on the space bar to move the caret one character. */
export const CARET_STEP = 14;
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
 * The accents or symbols a held key offers, in the case the layout is drawn in: a letter's from the
 * layout's long-press letters (carlOS's by default), a symbol's from the symbols' own.
 * @param {Layer} layer
 * @param {string} char the key's layout character
 * @param {Shift} shift
 * @param {Readonly<Record<string, string>>} [letters] the layout's long-press letters
 * @returns {string[]}
 */
export const variantsFor = (layer, char, shift, letters = LETTER_VARIANTS) => {
  if (layer === "pad" || layer === "emoji") return [];
  if (layer === "letters") {
    const list = letters[char.toLowerCase()];
    if (list === undefined) return [];
    return [...list].map((variant) => (shift !== "off" ? variant.toUpperCase() : variant));
  }
  const list = SYMBOL_VARIANTS[char];
  return list === undefined ? [] : [...list];
};

/** @type {ReadonlyArray<EnterKey>} */
const ENTER_KEYS = ["enter", "done", "go", "next", "previous", "search", "send"];

/**
 * What a field asks of the keyboard, from its attributes: `type` and `inputmode` give its kind,
 * `enterkeyhint` its Enter (a search field's is Search), `autocapitalize` how it capitalises (an
 * address, a number or a password never), and `autocorrect` and `spellcheck` whether words are
 * suggested (never where the kind is not prose).
 * @param {FieldAttrs} attrs
 * @returns {FieldInfo}
 */
export const describeField = (attrs) => {
  const type = (attrs.type ?? "").toLowerCase();
  const mode = (attrs.inputmode ?? "").toLowerCase();
  /** @type {FieldKind} */
  const kind = type === "password" ? "password"
    : type === "number" || mode === "numeric" || mode === "decimal" ? "number"
      : type === "tel" || mode === "tel" ? "tel"
        : type === "email" || mode === "email" ? "email"
          : type === "url" || mode === "url" ? "url"
            : type === "search" || mode === "search" ? "search"
              : "text";
  const hint = /** @type {EnterKey} */ ((attrs.enterkeyhint ?? "").toLowerCase());
  const enter = ENTER_KEYS.includes(hint) ? hint : kind === "search" ? "search" : "enter";
  const prose = kind === "text" || kind === "search";
  const asked = (attrs.autocapitalize ?? "").toLowerCase();
  /** @type {Capitalize} */
  const capitalize = !prose || kind === "search" || asked === "off" || asked === "none" ? "none"
    : asked === "words" || asked === "characters" ? asked : "sentences";
  const suggest = prose && (attrs.autocorrect ?? "").toLowerCase() !== "off" && (attrs.spellcheck ?? "") !== "false";
  const numeric = kind === "number" || kind === "tel" || mode === "numeric" || mode === "decimal" || mode === "tel";
  return { kind, enter, capitalize, suggest, numeric };
};

/** A field nothing is known of: prose, capitalised by sentence, Enter as Enter. @type {FieldInfo} */
export const PLAIN_FIELD = Object.freeze({ kind: "text", enter: "enter", capitalize: "sentences", suggest: true, numeric: false });

/**
 * The layer a field opens on: the number pad for a field that takes digits (a number, a phone
 * number, a PIN), else the letters.
 * @param {FieldInfo} info
 * @returns {Layer}
 */
export const layerFor = (info) => (info.numeric || info.kind === "number" || info.kind === "tel" ? "pad" : "letters");

/**
 * The key beside 0 on the number pad: + for a phone number, a decimal point for a number, none for
 * a PIN (a numeric password takes digits only).
 * @param {FieldInfo} info
 * @returns {string}
 */
export const padKeyFor = (info) => (info.kind === "tel" ? PAD_TEL : info.kind === "password" ? "" : PAD_NUMBER);

/**
 * The shift a field starts with: a sentence's capital in an empty field that capitalises by
 * sentence or word, the lock where it capitalises every character, else off.
 * @param {FieldInfo} info
 * @param {boolean} empty
 * @returns {Shift}
 */
export const shiftFor = (info, empty) => (info.capitalize === "characters" ? "lock" : empty && (info.capitalize === "sentences" || info.capitalize === "words") ? "once" : "off");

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
 * ending raises the next letter where the field capitalises by sentence; a lock stays until shift
 * is tapped (a password's capitals).
 * @param {Layer} layer
 * @param {Shift} shift
 * @param {string} typed the last two characters typed, after this one
 * @param {Capitalize} [capitalize]
 * @returns {Shift}
 */
export const shiftAfterChar = (layer, shift, typed, capitalize = "sentences") => {
  if (layer !== "letters" || shift === "lock") return shift;
  const next = shift === "once" ? "off" : shift;
  return capitalize === "sentences" && isSentenceEnd(typed) ? "once" : next;
};

/**
 * What the shift is after a space: a sentence ending raises the next letter where the field
 * capitalises by sentence, every space where it capitalises by word; a lock stays.
 * @param {Shift} shift
 * @param {string} typed the last two characters typed, after the space
 * @param {Capitalize} [capitalize]
 * @returns {Shift}
 */
export const shiftAfterSpace = (shift, typed, capitalize = "sentences") => {
  if (shift === "lock") return shift;
  if (capitalize === "words") return "once";
  return capitalize === "sentences" && isSentenceEnd(typed) ? "once" : shift;
};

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
