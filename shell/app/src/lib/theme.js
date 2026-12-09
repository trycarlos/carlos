/**
 * @file The page's theme: the theme it is in (`setCurrentTheme`, `tint`) and what the website asks
 * of the phone (`lookMessageOf`). The theme itself — the presets, the roles derived from a seed, a
 * Light theme object of it, what a lock screen or a home is given, and the colour maths — lives in
 * `@carlos/ui/theme/theme.js`, which this re-exports.
 */

import { appColorIn } from "@carlos/ui/theme/theme.js";
import { DEFAULT_THEME, THEMES } from "./themes.js";

/** @import { Theme } from "./themes.js" */
/** @typedef {import("@carlos/ui/theme/theme.js").PackageTheme} PackageTheme */

export { appColorIn, contrast, derive, distance, hexColor, lightThemeOf, markOn, markTone, mix, packageThemeOf, systemThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

/** The theme the page is in, for the app colours a record names as hex (`tint`). @type {Theme} */
let current = THEMES[DEFAULT_THEME];

/** @param {Theme} theme */
export const setCurrentTheme = (theme) => {
  current = theme;
};

/**
 * An app's colour in the page's theme.
 * @param {string} color
 * @returns {string}
 */
export const tint = (color) => appColorIn(color, current);

/** Where the website runs the phone from: trycarlos.dev, and a machine's own server while working on it. @type {RegExp[]} */
const SITE_ORIGINS = [/^https:\/\/(www\.)?trycarlos\.dev$/, /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

/**
 * What the website asks of the phone it frames, or null when the message is not one: from an
 * allowed origin, `{ carlos: "look", theme?, layout? }` with known ids. Unknown ids are left out.
 * @param {string} origin
 * @param {unknown} data
 * @returns {{ theme: string, layout: string } | null}
 */
export const lookMessageOf = (origin, data) => {
  if (!SITE_ORIGINS.some((pattern) => pattern.test(origin))) return null;
  if (typeof data !== "object" || data === null || Reflect.get(data, "carlos") !== "look") return null;
  const theme = Reflect.get(data, "theme");
  const layout = Reflect.get(data, "layout");
  return {
    theme: typeof theme === "string" && Object.hasOwn(THEMES, theme) ? theme : "",
    layout: typeof layout === "string" && /^[a-z]{1,20}$/.test(layout) ? layout : "",
  };
};
