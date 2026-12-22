/**
 * @file The keyboard's keys as CDP sends them: names, characters, codes and virtual key codes.
 */

/** The Windows virtual key code of every KeyName the shell's keyboard presses. */
export const KEY_CODES: Readonly<Record<string, number>> = {
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  Escape: 27,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Insert: 45,
  Delete: 46,
  F1: 112,
  F2: 113,
  F3: 114,
  F4: 115,
  F5: 116,
  F6: 117,
  F7: 118,
  F8: 119,
  F9: 120,
  F10: 121,
  F11: 122,
  F12: 123,
};

/** The US layout code and Windows virtual key code of a printable character with one. */
export const CHAR_KEYS: Readonly<Record<string, [string, number]>> = {
  " ": ["Space", 32],
  "`": ["Backquote", 192],
  "~": ["Backquote", 192],
  "-": ["Minus", 189],
  "_": ["Minus", 189],
  "=": ["Equal", 187],
  "+": ["Equal", 187],
  "[": ["BracketLeft", 219],
  "{": ["BracketLeft", 219],
  "]": ["BracketRight", 221],
  "}": ["BracketRight", 221],
  "\\": ["Backslash", 220],
  "|": ["Backslash", 220],
  ";": ["Semicolon", 186],
  ":": ["Semicolon", 186],
  "'": ["Quote", 222],
  "\"": ["Quote", 222],
  ",": ["Comma", 188],
  "<": ["Comma", 188],
  ".": ["Period", 190],
  ">": ["Period", 190],
  "/": ["Slash", 191],
  "?": ["Slash", 191],
  "!": ["Digit1", 49],
  "@": ["Digit2", 50],
  "#": ["Digit3", 51],
  "$": ["Digit4", 52],
  "%": ["Digit5", 53],
  "^": ["Digit6", 54],
  "&": ["Digit7", 55],
  "*": ["Digit8", 56],
  "(": ["Digit9", 57],
  ")": ["Digit0", 48],
};

/** One key as CDP's Input.dispatchKeyEvent takes it. */
export interface KeyInfo {
  key: string;
  code: string;
  keyCode: number;
}

/** A KeyName or a single printable character as its CDP key, code and Windows virtual key code; null otherwise. */
export const keyInfo = (key: string): KeyInfo | null => {
  if (Object.prototype.hasOwnProperty.call(KEY_CODES, key)) return { key, code: key, keyCode: KEY_CODES[key] ?? 0 };
  const chars = Array.from(key);
  if (chars.length !== 1) return null;
  const ch = chars[0] ?? "";
  if (ch.length === 0 || /[\u0000-\u001f\u007f]/.test(ch)) return null;
  if (/^[a-zA-Z]$/.test(ch)) return { key, code: "Key" + ch.toUpperCase(), keyCode: ch.toUpperCase().charCodeAt(0) };
  if (/^[0-9]$/.test(ch)) return { key, code: "Digit" + ch, keyCode: ch.charCodeAt(0) };
  const mapped = CHAR_KEYS[ch];
  if (mapped !== undefined) return { key, code: mapped[0], keyCode: mapped[1] };
  return { key, code: "", keyCode: 0 };
};
