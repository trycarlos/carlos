/**
 * @file The theme presets, generated into `@carlos/ui` (packages/carlos-ui/theme/themes.js) and
 * imported here by the page, with each theme's name read in the current language.
 */

import { t } from "@lightstart/i18n";
import { APP_TILES, DEFAULT_THEME, MARK_DISTANCE, THEMES as PRESETS } from "@carlos/ui/theme/themes.js";

/** @typedef {import("@carlos/ui/theme/themes.js").Theme} Theme */

export { APP_TILES, DEFAULT_THEME, MARK_DISTANCE };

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

/** Every theme, its name read in the current language. @type {Readonly<Record<string, Theme>>} */
export const THEMES = Object.freeze(Object.fromEntries(
  Object.entries(PRESETS).map(([id, theme]) => [
    id,
    {
      ...theme,
      get name() {
        return text("looks.themes." + id, theme.name);
      },
    },
  ]),
));
