/**
 * @file The card theme registry: `carlos`, whose faces are drawn, and `classic`, the generated SVG
 * deck (its court figures cropped and recoloured from Adrian Kennard's CC0 originals, one shared
 * figure per rank). It also holds the page's chosen theme, the URL each classic face and figure is
 * served at, the court's portrait box, and a cache of the loaded images so `<games-card>` and the
 * win cascade share them.
 */

import { freshDeck, labelOf, rankOf, suitOf } from "./codes.js";

/** Where an app serves the classic faces, under its public files. @type {string} */
export const CLASSIC_DIR = "cards/classic";

/** The file name of `code`'s classic face (`"S01"` → `"AS.svg"`). @param {string} code @returns {string} */
export const classicFaceFile = (code) => labelOf(code) + suitOf(code) + ".svg";

/** The classic face file of every card, keyed by card code. */
export const CLASSIC_FILES = Object.freeze(
  Object.fromEntries(freshDeck().map((code) => [code, classicFaceFile(code)])),
);

/** @type {Readonly<Record<number, string>>} */
const COURT_LETTERS = Object.freeze({ 11: "J", 12: "Q", 13: "K" });

/** The file name of `code`'s shared classic court figure, or null for a number card. @param {string} code @returns {string | null} */
export const classicFigureFile = (code) => {
  const letter = COURT_LETTERS[rankOf(code)];
  return letter === undefined ? null : "court-" + letter + ".svg";
};

/** The classic court figure file of J, Q and K, keyed by rank letter. */
export const CLASSIC_FIGURES = Object.freeze(
  Object.fromEntries(Object.values(COURT_LETTERS).map((letter) => [letter, "court-" + letter + ".svg"])),
);

/**
 * The court's portrait area as percentages of the card, where the shared figure sits over a frame.
 * @type {Readonly<{ left: number, top: number, width: number, height: number }>}
 */
export const CLASSIC_COURT_BOX = Object.freeze({ left: 20, top: 15.43, width: 60, height: 69.14 });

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

/**
 * The URL `code`'s shared court figure is served at in `theme`, or null for a number card or a
 * theme that draws its faces.
 * @param {string} code
 * @param {string} theme
 * @returns {string | null}
 */
export const classicFigureUrl = (code, theme) => {
  if (drawsFaces(theme) || !isCardTheme(theme)) return null;
  const file = classicFigureFile(code);
  return file === null ? null : CLASSIC_DIR + "/" + file;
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
 * The loaded-or-loading shared figure image of `code`'s classic court, or null for a number card.
 * All four suits of a rank share the one image.
 * @param {string} code
 * @returns {HTMLImageElement | null}
 */
export const classicFigureImage = (code) => {
  const url = classicFigureUrl(code, "classic");
  return url === null ? null : imageOf(url);
};

/**
 * Load every face and figure of `theme` before a game deals; resolves once all have loaded or
 * failed.
 * @param {string} theme
 * @returns {Promise<void>}
 */
export const preloadTheme = (theme) => {
  if (drawsFaces(theme)) return Promise.resolve();
  /** @type {Promise<void>[]} */
  const waits = [];
  for (const code of freshDeck()) {
    for (const image of [classicImage(code), classicFigureImage(code)]) {
      if (image === null || image.complete) continue;
      waits.push(
        new Promise((resolve) => {
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        }),
      );
    }
  }
  return Promise.all(waits).then(() => undefined);
};
