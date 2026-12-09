/**
 * @file Making a Light app follow carlOS's system theme: the resolved theme carlOS mirrors as
 * `system.theme` becomes a Light theme object (`lightThemeOf`) and is applied to the app's page
 * with Light's `applyTheme` and `applyScheme`, at once and on every change, so the app draws like
 * the shell around it. Outside carlOS nothing follows, and the app keeps its build-time theme.
 */

import { mirror } from "@lightstart/rpc";
import { effect, signal } from "@lightstart/light/signals";
import { applyTheme } from "@lightstart/light/theme";
import { applyScheme } from "@lightstart/light/theme/color-scheme.js";
import { lightThemeOf } from "./theme.js";

/** @import { SystemTheme } from "./theme.js" */

/** What following the theme needs of carlOS's client: the port it mirrors the value on. @typedef {{ port: import("@lightstart/rpc").Port }} Carlos */

/**
 * Whether a value is the system theme carlOS mirrors: a scheme and its roles.
 * @param {unknown} value
 * @returns {value is SystemTheme}
 */
export const isSystemTheme = (value) => {
  if (typeof value !== "object" || value === null) return false;
  const record = /** @type {Record<string, unknown>} */ (value);
  return (
    (record.scheme === "dark" || record.scheme === "light") &&
    typeof record.roles === "object" &&
    record.roles !== null
  );
};

/**
 * The system theme as a Light theme object, the one `applyTheme` takes.
 * @param {SystemTheme} theme
 * @returns {Record<string, unknown>}
 */
export const lightSystemThemeOf = (theme) => lightThemeOf(theme);

/**
 * Follow carlOS's `system.theme` from the start and on every change, applying it to the app's page
 * as the shell applies its own: Light's theme and colour scheme, and the page's scheme and colours.
 * Call it once `whenCarlos` has answered. Answers the function that stops following.
 * @param {Carlos} carlos
 * @returns {() => void}
 */
export const followSystemTheme = (carlos) => {
  const theme = signal(/** @type {unknown} */ (null));

  const apply = () => {
    const value = theme.value;
    if (!isSystemTheme(value)) return;
    applyTheme(lightSystemThemeOf(value));
    applyScheme(value.scheme);
    const root = globalThis.document?.documentElement;
    if (root !== undefined) {
      root.dataset.scheme = value.scheme;
      root.dataset.colors = value.id;
    }
  };

  const changes = effect(apply);

  // The app applies its build-time theme when it mounts, which can come after the first value
  // arrives; the page's own load ends after the mount, so put the system theme back there too.
  if (globalThis.document !== undefined && globalThis.document.readyState !== "complete")
    globalThis.addEventListener("load", apply, { once: true });

  const mirrored = mirror(carlos.port, "system.theme", theme, { owner: false });
  return () => {
    changes.dispose();
    mirrored.dispose();
  };
};
