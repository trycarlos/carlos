/**
 * @file An app's mark, in one rule: its picture when it has one, else the icon its record names,
 * else its letters, else its name's first letter, on the record's colour in the theme's app
 * palette. Pure: a caller that resolves palette colours itself passes `colourOf`; one drawing in
 * the page reads the palette's `--color-*` custom properties.
 */

import { THEMES } from "../theme/themes.js";

/** @typedef {{ id?: string, icon: { name?: string, url?: string, text?: string, ink?: boolean }, color?: string, name?: string }} AppRecord */

/** The colour a record without one draws its mark on. */
export const MARK_FALLBACK = "#4d5b70";

/** The design palette's own colours, by value: what an app record's hex names. @type {Map<string, string>} */
const PALETTE_BY_HEX = new Map(Object.entries(THEMES.night.apps).map(([name, value]) => [value.toLowerCase(), name]));

/**
 * A colour's relative luminance, 0 to 1; 0 for anything that is not #rrggbb.
 * @param {string} colour
 * @returns {number}
 */
export const luminance = (colour) => {
  const match = /^#([0-9a-f]{6})$/i.exec(colour.trim());
  if (match === null) return 0;
  const value = parseInt(match[1], 16);
  /** @param {number} channel */
  const linear = (channel) => {
    const v = channel / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear((value >> 16) & 255) + 0.7152 * linear((value >> 8) & 255) + 0.0722 * linear(value & 255);
};

/**
 * Whether a colour is light enough for dark text: the record said so, or its luminance is high.
 * @param {string} colour
 * @param {boolean} [ink]
 * @returns {boolean}
 */
export const inkOn = (colour, ink = false) => ink === true || luminance(colour) > 0.45;

/** @typedef {{ image: string, glyph: string, text: string, color: string, ink: boolean }} Mark */

/**
 * An app's colour as the theme's own: a palette colour reads its `--color-*` role, so the page's
 * theme recolours it, and anything else stays as the record named it.
 * @param {string} colour
 * @returns {string}
 */
const paletteColourOf = (colour) => {
  const name = PALETTE_BY_HEX.get(colour.toLowerCase());
  return name === undefined ? colour : "var(--color-" + name + ")";
};

/**
 * An app's mark: its picture, the icon its record names, its letters, or its name's first letter.
 * @param {AppRecord} record
 * @param {(colour: string) => string} [colourOf]
 * @returns {Mark}
 */
export const markOf = (record, colourOf = paletteColourOf) => {
  const icon = record.icon;
  const raw = typeof record.color === "string" && record.color.length > 0 ? record.color : MARK_FALLBACK;
  const color = colourOf(raw);
  const name = typeof record.name === "string" ? record.name : "";
  const text = typeof icon.text === "string" && icon.text.length > 0 ? icon.text : (name.trim().charAt(0) || "?").toUpperCase();
  return {
    image: typeof icon.url === "string" ? icon.url : "",
    glyph: typeof icon.name === "string" ? icon.name : "",
    text,
    color,
    ink: inkOn(raw, icon.ink === true),
  };
};
