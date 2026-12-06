/**
 * @file A keyboard's layout (docs/components.md, "The keyboard"): the letters' three rows, the
 * symbols' three rows and the letters a held key offers, which carlOS's keyboard draws in the
 * shell's page. carlOS's own is the default; a keyboard package of mode "layout" brings another as
 * a file in its bundle (`layout.json`), read by the backend and checked here before anything uses
 * it: a layout that does not fit is refused whole, and the default stays.
 */

/**
 * A layout as the keyboard draws it: three rows of letters and three of symbols, each row's keys
 * one character each, and for a letter the accents its long press offers.
 * @typedef {{ name: string, letters: string[], symbols: string[], variants: Record<string, string> }} Layout
 */

/** carlOS's own: QWERTY, Portuguese's and Spanish's accents on the long press. @type {Layout} */
export const DEFAULT_LAYOUT = Object.freeze({
  name: "carlOS",
  letters: ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
  symbols: ["1234567890", "@#$%&-+()/", "*\"':;!?"],
  variants: Object.freeze({ a: "áàâãä", e: "éèêë", i: "íìîï", o: "óòôõö", u: "úùûü", c: "ç", n: "ñ" }),
});

/** The most keys a row may hold, and the most letters a key's long press may offer. */
export const MAX_ROW = 12;
export const MAX_VARIANTS = 8;

/**
 * One row, checked: a string of 1 to MAX_ROW characters, none a space or a control.
 * @param {unknown} value
 * @returns {string | null}
 */
const rowOf = (value) => {
  if (typeof value !== "string") return null;
  const keys = [...value];
  if (keys.length === 0 || keys.length > MAX_ROW) return null;
  return keys.every((key) => /^\P{C}$/u.test(key) && key.trim().length === 1) ? value : null;
};

/**
 * Three rows, checked; null when any does not fit.
 * @param {unknown} value
 * @returns {string[] | null}
 */
const rowsOf = (value) => {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const rows = value.map(rowOf);
  return rows.every((row) => row !== null) ? /** @type {string[]} */ (rows) : null;
};

/**
 * A layout file, checked: its name (1 to 40 characters), its letters' rows (required), its symbols'
 * rows (carlOS's when it has none), and its long-press letters (each key one character, at most
 * MAX_VARIANTS each; carlOS's when it names none). Null when the letters, or anything it names,
 * does not fit.
 * @param {unknown} raw
 * @returns {Layout | null}
 */
export const layoutOf = (raw) => {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const item = /** @type {Record<string, unknown>} */ (raw);
  const name = typeof item.name === "string" ? item.name.trim() : "";
  if (name.length === 0 || name.length > 40) return null;
  const letters = rowsOf(item.letters);
  if (letters === null) return null;
  const symbols = item.symbols === undefined ? DEFAULT_LAYOUT.symbols : rowsOf(item.symbols);
  if (symbols === null) return null;
  /** @type {Record<string, string>} */
  let variants = { ...DEFAULT_LAYOUT.variants };
  if (item.variants !== undefined) {
    if (typeof item.variants !== "object" || item.variants === null || Array.isArray(item.variants)) return null;
    variants = {};
    for (const [key, value] of Object.entries(item.variants)) {
      if ([...key].length !== 1 || typeof value !== "string") return null;
      const offered = [...value];
      if (offered.length === 0 || offered.length > MAX_VARIANTS) return null;
      variants[key] = value;
    }
  }
  return { name, letters: [...letters], symbols: [...symbols], variants };
};
