/**
 * @file The card theme registry: `carlos`, whose faces are drawn, and `classic`, the generated SVG
 * deck (its courts cropped and recoloured from Adrian Kennard's CC0 originals). It also holds the
 * page's chosen theme, the URL each classic face is served at, and a cache of the loaded images so
 * `<games-card>` and the win cascade share them.
 */

import { freshDeck, labelOf, suitOf } from "./codes.js";

/** Where an app serves the classic faces, under its public files. @type {string} */
export const CLASSIC_DIR = "cards/classic";

/** The file name of `code`'s classic face (`"S01"` → `"AS.svg"`). @param {string} code @returns {string} */
export const classicFaceFile = (code) => labelOf(code) + suitOf(code) + ".svg";

/** The classic face file of every card, keyed by card code. */
export const CLASSIC_FILES = Object.freeze(
  Object.fromEntries(freshDeck().map((code) => [code, classicFaceFile(code)])),
);

/** @typedef {{ id: string, drawn: boolean, files: Readonly<Record<string, string>> | null }} CardTheme */

/** The card themes, by id. `carlos` draws its faces; `classic` shows a file. @type {Readonly<Record<string, CardTheme>>} */
export const CARD_THEMES = Object.freeze({
  carlos: Object.freeze({ id: "carlos", drawn: true, files: null }),
  classic: Object.freeze({ id: "classic", drawn: false, files: CLASSIC_FILES }),
});

/** @type {string} */
let chosen = "carlos";

/** The page's chosen card theme. @returns {string} */
export const cardTheme = () => chosen;

/** @param {string} id @returns {boolean} */
export const isCardTheme = (id) => Object.hasOwn(CARD_THEMES, id);

/** Choose the page's card theme; an unknown id is ignored. @param {string} id @returns {void} */
export const setCardTheme = (id) => {
  if (isCardTheme(id)) chosen = id;
};

/** Whether `theme` draws its faces instead of showing files. @param {string} theme @returns {boolean} */
export const drawsFaces = (theme) => CARD_THEMES[theme]?.drawn === true;

/**
 * The URL `code`'s face is served at in `theme`, or null when the theme draws it.
 * @param {string} code
 * @param {string} theme
 * @returns {string | null}
 */
export const cardFaceUrl = (code, theme) => {
  const file = CARD_THEMES[theme]?.files?.[code];
  return file === undefined ? null : CLASSIC_DIR + "/" + file;
};

/** @type {Map<string, HTMLImageElement>} */
const images = new Map();

/** @param {string} url @returns {HTMLImageElement | null} */
const imageOf = (url) => {
  if (typeof Image === "undefined") return null;
  let image = images.get(url);
  if (image === undefined) {
    image = new Image();
    image.decoding = "async";
    image.src = url;
    images.set(url, image);
  }
  return image;
};

/**
 * The loaded-or-loading image of `code`'s classic face, shared with the cascade.
 * @param {string} code
 * @returns {HTMLImageElement | null}
 */
export const classicImage = (code) => {
  const url = cardFaceUrl(code, "classic");
  return url === null ? null : imageOf(url);
};

/**
 * Load every face of `theme` before a game deals; resolves once all have loaded or failed.
 * @param {string} theme
 * @returns {Promise<void>}
 */
export const preloadTheme = (theme) => {
  if (drawsFaces(theme)) return Promise.resolve();
  /** @type {Promise<void>[]} */
  const waits = [];
  for (const code of freshDeck()) {
    const image = classicImage(code);
    if (image === null || image.complete) continue;
    waits.push(
      new Promise((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      }),
    );
  }
  return Promise.all(waits).then(() => undefined);
};
