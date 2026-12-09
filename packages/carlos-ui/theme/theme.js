/**
 * @file The system theme (design/GUIDELINES.md, "Colour"): the chosen preset from the generated
 * `themes.js`, or a seed tried from the address bar, with every role derived by carlOS's colour
 * maths (`@carlos/ui/theme/colour.js`, which design/system/tokens.mjs uses too); what a lock screen
 * or a home is given of it; and the contrast rule, which also decides how an app's mark is drawn on
 * the ground. An app colour from the design palette maps to the theme's own (Palette recolours the
 * tiles). The page applies a theme as a Light theme object (`lightThemeOf`), under the names Light's
 * components read too.
 */

import { contrast, deriveRoles, distance, hexColor, layerRoles, luminance, markOn, markTone, mix } from "./colour.js";
import { APP_TILES, DEFAULT_THEME, THEMES } from "./themes.js";

/** @import { Theme } from "./themes.js" */

/**
 * @typedef {{ id: string, name: string, scheme: "dark" | "light", ground: string, ink: string, inkDim: string, accent: string, onAccent: string, surface: string, raised: string, font: string, fontUrl: string, apps: Record<string, string> }} PackageTheme
 */

/**
 * The resolved theme carlOS mirrors to an app's page as `system.theme`: what `themeOf` returns,
 * its roles (the second colour's included) and its app palette, in carlOS's own names.
 * @typedef {{ id: string, name: string, scheme: "dark" | "light", ground: string, ink: string, accent: string, roles: Record<string, string>, apps: Record<string, string> }} SystemTheme
 */

export { contrast, distance, hexColor, layerRoles, markOn, markTone, mix };

/**
 * Every role of a seed (`deriveRoles`), with the status colours and shadows of its scheme's preset.
 * @param {{ scheme: "dark" | "light", ground: string, ink: string, accent: string }} seed
 * @param {"calm" | "bold"} [layers]
 * @returns {Record<string, string>}
 */
export const derive = (seed, layers = "calm") => {
  const base = THEMES[seed.scheme === "dark" ? "night" : "day"].roles;
  return deriveRoles(seed, {
    secure: base.secure,
    warning: base.warning,
    danger: base.danger,
    shadow1: base.shadow1,
    shadow2: base.shadow2,
    shadow3: base.shadow3,
    shadow4: base.shadow4,
  }, layers);
};

/**
 * The theme by id, or the default; with the address bar's ground, ink and accent tried over it
 * (the roles derived again from the changed seed, the scheme from the new ground's lightness), and
 * what comes up over the ground in the chosen style (`layers`: "calm" or "bold").
 * @param {unknown} id
 * @param {{ ground?: unknown, ink?: unknown, accent?: unknown, layers?: unknown }} [overrides]
 * @returns {Theme}
 */
export const themeOf = (id, overrides = {}) => {
  const preset = (typeof id === "string" ? THEMES[id] : undefined) ?? THEMES[DEFAULT_THEME];
  const layers = overrides.layers === "bold" ? "bold" : "calm";
  const ground = hexColor(overrides.ground);
  const ink = hexColor(overrides.ink);
  const accent = hexColor(overrides.accent);
  if (ground === null && ink === null && accent === null) return { ...preset, roles: { ...preset.roles, ...layerRoles(preset, layers) } };
  const seed = {
    scheme: /** @type {"dark" | "light"} */ (ground === null ? preset.scheme : luminance(ground) > 0.35 ? "light" : "dark"),
    ground: ground ?? preset.ground,
    ink: ink ?? preset.ink,
    accent: accent ?? (ink ?? preset.accent),
  };
  return { ...preset, ...seed, roles: derive(seed, layers) };
};

/**
 * The resolved theme as the host mirrors it to an app, `system.theme`: its seed and scheme, every
 * role (so it draws exactly like the shell, the second colour's roles included) and its app
 * palette. A copy, so the app's value is its own.
 * @param {Theme} theme
 * @returns {SystemTheme}
 */
export const systemThemeOf = (theme) => ({
  id: theme.id,
  name: theme.name,
  scheme: theme.scheme,
  ground: theme.ground,
  ink: theme.ink,
  accent: theme.accent,
  roles: { ...theme.roles },
  apps: { ...theme.apps },
});

/**
 * A theme as a Light theme object for `applyTheme`: the ground is `canvas.background`, the scrim
 * `canvas.backdrop`, text the `text` group (`accent` the accent where it reads on the ground), the
 * accent `color.primary` with its `on-primary` and `primary-soft`, the surfaces, the second colour
 * for what comes up over the ground (`layer`, `layer-text`, `layer-text-secondary`, `layer-quiet`,
 * `layer-primary`, `on-layer-primary`), the states, the palette and each app's tile (`app-<id>`) the
 * `color` group, the shadows the `shadow` group, and square corners through Light's shape roles.
 * @param {Theme} theme
 * @returns {Record<string, unknown>}
 */
export const lightThemeOf = (theme) => {
  const r = theme.roles;
  const role = (/** @type {string} */ name) => r[name] ?? "";
  const tiles = Object.fromEntries(Object.entries(APP_TILES).map(([app, colour]) => ["app-" + app, theme.apps[colour] ?? colour]));
  return {
    name: "carlos-" + theme.id,
    canvas: { background: role("ground"), backdrop: role("scrim") },
    text: { color: role("text"), secondary: role("text2"), muted: role("text3"), accent: role("accentText") },
    color: {
      primary: role("accent"),
      "on-primary": role("onAccent"),
      "primary-soft": role("accentSoft"),
      bar: role("bar"),
      pane: role("pane"),
      surface: role("surface"),
      chrome: role("chrome"),
      raised: role("raised"),
      field: role("field"),
      hover: role("hover"),
      layer: role("layer"),
      "layer-text": role("layerText"),
      "layer-text-secondary": role("layerText2"),
      "layer-quiet": role("layerQuiet"),
      "layer-primary": role("layerPrimary"),
      "on-layer-primary": role("onLayerPrimary"),
      success: role("secure"),
      warning: role("warning"),
      danger: role("danger"),
      ...theme.apps,
      ...tiles,
    },
    border: { color: role("hover"), width: "1px" },
    shadow: { 1: role("shadow1"), 2: role("shadow2"), 3: role("shadow3"), 4: role("shadow4"), field: "none", box: role("shadow3") },
    radius: { field: "0", selector: "0", box: "0" },
    lc: {
      switch: {
        width: "44px",
        height: "22px",
        padding: "4px",
        "thumb-size": "14px",
        "border-radius": "0",
        "thumb-border-radius": "0",
        "thumb-shadow": "none",
        "track-background": role("hover"),
        "checked-track-background": role("accent"),
        "thumb-background": role("text2"),
        "thumb-checked-background": "#ffffff",
      },
      segmented: {
        "track-background": role("field"),
        "border-radius": "0",
        gap: "0",
        "track-padding": "0",
        "option-padding": "0 12px",
        "option-min-height": "32px",
        "font-size": "13px",
        "line-height": "1.3",
        "font-weight": "400",
        "selected-font-weight": "600",
        color: role("text2"),
        "hover-color": role("text"),
        "hover-background": role("hover"),
        "selected-background": role("accent"),
        "selected-color": role("onAccent"),
      },
      input: {
        width: "100%",
        height: "44px",
        "padding-x": "14px",
        "padding-y": "0",
        background: role("field"),
        color: role("text"),
        "border-width": "0",
        "border-radius": "0",
        "font-size": "14px",
        "font-weight": "400",
        "line-height": "1.45",
        "placeholder-color": role("text3"),
        shadow: "none",
        "focus-shadow": "none",
        "focus-background": role("field"),
        transition: "none",
      },
      search: {
        background: role("field"),
        color: role("text"),
        "border-width": "0",
        "border-radius": "0",
        "icon-color": role("text3"),
        placeholder: role("text3"),
        shadow: "none",
      },
      button: {
        "md-height": "32px",
        "md-padding-x": "14px",
        "md-font-size": "13px",
        "line-height": "1.3",
        "font-weight": "400",
        "primary-font-weight": "600",
        "border-radius": "0",
        "border-width": "0",
        shadow: "none",
        background: role("hover"),
        color: role("text"),
        "default-hover-background": role("chrome"),
        "primary-background": role("accent"),
        "primary-border-color": role("accent"),
        "primary-color": role("onAccent"),
        "primary-hover-background": "var(--color-primary-light)",
        "primary-hover-border-color": "var(--color-primary-light)",
        "disabled-opacity": "0.4",
      },
      slider: {
        height: "32px",
        "track-h": "4px",
        "thumb-size": "0",
        "thumb-border-width": "0",
        "thumb-shadow": "none",
        "border-radius": "0",
        "thumb-border-radius": "0",
        "fill-color": role("text"),
        "track-background": role("hover"),
      },
      "empty-state": {
        gap: "0",
        padding: "16px",
        color: role("text2"),
        align: "stretch",
        "text-align": "start",
        "desc-size": "13px",
        "desc-opacity": "1",
        "desc-max-width": "none",
        "desc-line-height": "1.3",
      },
      "list-row": {
        gap: "14px",
        padding: "0 16px",
        background: "transparent",
        color: role("text"),
        "border-width": "0",
        "border-radius": "0",
        "label-size": "14px",
        "label-font-weight": "400",
        "hint-size": "12px",
        "hint-font-weight": "400",
        "hint-color": role("text2"),
        "meta-size": "12px",
        "meta-font-weight": "400",
        "meta-color": role("text3"),
        "hover-background": role("hover"),
      },
      "setting-row": {
        gap: "24px",
        "min-height": "52px",
        padding: "14px 20px",
        background: role("raised"),
        "border-width": "0",
        "text-gap": "2px",
        "label-color": role("text"),
        "description-color": role("text2"),
        "control-gap": "12px",
      },
    },
  };
};

/**
 * What a lock screen or a home is given: the theme's few colours it draws with, its app palette
 * and the lock's typeface.
 * @param {Theme} theme
 * @param {{ font: string, fontUrl: string }} face
 * @returns {PackageTheme}
 */
export const packageThemeOf = (theme, face) => ({
  id: theme.id,
  name: theme.name,
  scheme: theme.scheme,
  ground: theme.roles.ground,
  ink: theme.roles.text,
  inkDim: theme.roles.text2,
  accent: theme.roles.accent,
  onAccent: theme.roles.onAccent,
  surface: theme.roles.surface,
  raised: theme.roles.raised,
  font: face.font,
  fontUrl: face.fontUrl,
  apps: { ...theme.apps },
});

/** The design palette's own colours, by value: what an app record's hex names. @type {Map<string, string>} */
const PALETTE_BY_HEX = new Map(Object.entries(THEMES.night.apps).map(([name, value]) => [value.toLowerCase(), name]));

/**
 * An app's colour in a theme: a design palette colour becomes the theme's own (Palette's teal for
 * the Browser's cobalt), anything else stays.
 * @param {string} color
 * @param {Theme} theme
 * @returns {string}
 */
export const appColorIn = (color, theme) => {
  const name = typeof color === "string" ? PALETTE_BY_HEX.get(color.toLowerCase()) : undefined;
  return name === undefined ? color : (theme.apps[name] ?? color);
};
