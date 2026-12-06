/**
 * @file What the phone can look like, as data: Metro's tile styles, the backgrounds with their credits and the
 * typefaces, in the order Settings and the first-use steps offer them, and how a choice becomes the
 * page's custom properties. A value this version does not know falls back to the default, so a
 * saved choice from an older or newer shell never leaves the page unstyled.
 */

import { t } from "@lightstart/i18n";

/**
 * A key's text in the current language, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
const text = (key, fallback) => {
  const value = t(key);
  return value === key ? fallback : value;
};

/**
 * A tile style whose name is read in the current language.
 * @param {string} id
 * @param {string} fallback
 */
const tileStyle = (id, fallback) => ({
  id,
  get name() {
    return text("looks.tiles." + id, fallback);
  },
});

/** Metro's tile styles: solid colours, glass over the background, or the theme's ink on its ground. */
export const TILE_STYLES = Object.freeze([
  tileStyle("solid", "Solid"),
  tileStyle("glass", "Glass"),
  tileStyle("tinted", "Tinted"),
  tileStyle("dark", "Dark glass"),
  tileStyle("themed", "Themed"),
]);

export const DEFAULT_TILES = "solid";
export const DEFAULT_BACKGROUND = "dunes-mist";
export const DEFAULT_FONT = "selawik";

/**
 * A background whose name is read in the current language.
 * @param {string} id
 * @param {string} fallback
 * @param {string} file
 * @param {string} credit
 */
const background = (id, fallback, file, credit) => ({
  id,
  file,
  credit,
  get name() {
    return text("looks.backgrounds." + id, fallback);
  },
});

export const BACKGROUNDS = Object.freeze([
  background("aurora", "Aurora", "aurora.jpg", "carlOS"),
  background("aurora-peak", "Aurora over Grøtfjorden", "aurora-peak.jpg", "Alexandros Kournoutis, Pexels"),
  background("aurora-hills", "Aurora over mountains", "aurora-hills.jpg", "Monica Oprea, Pexels"),
  background("aurora-pillar", "Aurora pillar", "aurora-pillar.jpg", "Stijn Dijkstra, Pexels"),
  background("veil-nebula", "Veil Nebula", "veil-nebula.jpg", "NASA/JPL-Caltech"),
  background("cosmic-cliffs", "Cosmic Cliffs", "cosmic-cliffs.jpg", "NASA, ESA, CSA, STScI"),
  background("earth-limb", "Earth's limb", "earth-limb.jpg", "NASA/JSC"),
  background("earth-horizon", "Earth's horizon", "earth-horizon.jpg", "NASA/JSC"),
  background("mountains-dawn", "Mountains at dawn", "mountains-dawn.jpg", "Radomir Moysia, Unsplash"),
  background("dunes-mist", "Dunes in mist", "dunes-mist.jpg", "Junel Mujar, Unsplash"),
  background("red-dune-fog", "Red dune in fog", "red-dune-fog.jpg", "alex, Unsplash"),
  background("fluted-glass", "Fluted glass", "fluted-glass.jpg", "Rick Barrett, Unsplash"),
  background("golden-waves", "Golden waves", "golden-waves.jpg", "Daniel Olah, Unsplash"),
  background("ice-drop", "Ice drop", "ice-drop.jpg", "Maxence Pira, Unsplash"),
]);

export const FONTS = Object.freeze([
  { id: "selawik", name: "Selawik", family: "Selawik" },
  { id: "geist", name: "Geist", family: "Geist" },
  { id: "sora", name: "Sora", family: "Sora" },
  { id: "bricolage", name: "Bricolage Grotesque", family: "Bricolage Grotesque" },
  { id: "outfit", name: "Outfit", family: "Outfit" },
]);

const FALLBACK_FONT = '"Segoe UI", "Noto Sans", "DejaVu Sans", sans-serif';

/**
 * @param {ReadonlyArray<{ id: string }>} list
 * @param {unknown} id
 * @param {string} fallback
 * @returns {string}
 */
const known = (list, id, fallback) => (typeof id === "string" && list.some((entry) => entry.id === id) ? id : fallback);

/** @param {unknown} id */
export const tileStyleOf = (id) => known(TILE_STYLES, id, DEFAULT_TILES);
/** @param {unknown} id */
export const backgroundOf = (id) => known(BACKGROUNDS, id, DEFAULT_BACKGROUND);
/** @param {unknown} id */
export const fontOf = (id) => known(FONTS, id, DEFAULT_FONT);

/**
 * The background's file under `/assets/wallpapers/`.
 * @param {string} id
 * @returns {string}
 */
export const backgroundFile = (id) => (BACKGROUNDS.find((entry) => entry.id === backgroundOf(id)) ?? BACKGROUNDS[0]).file;

/**
 * The `--font-family-base` stack for a typeface: the chosen family first, then the system's.
 * @param {string} id
 * @returns {string}
 */
export const fontStack = (id) => '"' + (FONTS.find((entry) => entry.id === fontOf(id)) ?? FONTS[0]).family + '", ' + FALLBACK_FONT;

/**
 * An accent given as six hex digits (with or without the #), or null.
 * @param {unknown} value
 * @returns {string | null}
 */
export const accentOf = (value) => {
  if (typeof value !== "string") return null;
  const hex = value.replace(/^#/, "");
  return /^[0-9a-f]{6}$/i.test(hex) ? "#" + hex.toLowerCase() : null;
};
