/**
 * @file carlOS's colour maths, one copy for the shell, its apps and the design boards
 * (design/GUIDELINES.md, "Colour"): colours as "#rrggbb", mixing, WCAG contrast, how far apart two
 * colours look, how an app's mark is drawn on a ground, and every role of a theme derived from its
 * seed. Pure: no DOM, no Light.
 */

/** @param {string} hex @returns {[number, number, number]} */
const channels = (hex) => {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

/** @param {number[]} rgb @returns {string} */
const hexOf = (rgb) => "#" + rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");

/**
 * A colour as "#rrggbb", or null for anything else (three digits widen, the # is optional).
 * @param {unknown} value
 * @returns {string | null}
 */
export const hexColor = (value) => {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(text)) return "#" + text;
  if (/^[0-9a-f]{3}$/.test(text)) return "#" + [...text].map((c) => c + c).join("");
  return null;
};

/**
 * `weight` of `a` mixed into `b`, as "#rrggbb".
 * @param {string} a
 * @param {string} b
 * @param {number} weight
 * @returns {string}
 */
export const mix = (a, b, weight) => {
  const [x, y] = [channels(a), channels(b)];
  return hexOf(x.map((c, i) => c * weight + y[i] * (1 - weight)));
};

/**
 * A "#rrggbb" colour's relative luminance, 0 to 1.
 * @param {string} hex
 * @returns {number}
 */
export const luminance = (hex) => {
  /** @param {number} c */
  const linear = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = channels(hex);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

/**
 * WCAG's contrast ratio between two "#rrggbb" colours, 1 to 21.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** @param {string} hex @returns {[number, number, number]} */
const labOf = (hex) => {
  /** @param {number} c */
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = channels(hex).map(lin);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  /** @param {number} t */
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};

/**
 * How far apart two "#rrggbb" colours look (CIE76 ΔE): hue counts, not only lightness.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export const distance = (a, b) => {
  const [p, q] = [labOf(a), labOf(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/** The contrast rule for marks: an app's colour this close to the ground (ΔE) loses its square, and its glyph is drawn in the ink. */
export const MARK_DISTANCE = 30;

/** How far a vanishing mark's square sits from the ground towards the ink (markTone). */
export const MARK_TONE = 0.55;

/**
 * The square a mark gets when its own colour vanishes on the ground (markOn says "ink"): a tone of
 * the ground, MARK_TONE of the way to the ink, so it keeps a square in the theme's own family
 * (Palette's dark teal beside its teal) instead of a bare glyph.
 * @param {string} ground
 * @param {string} ink
 * @returns {string}
 */
export const markTone = (ground, ink) => mix(ink, ground, MARK_TONE);

/**
 * How an app's mark is drawn on a ground: in its square, or, when its colour is too close to the
 * ground to be told apart (ΔE under MARK_DISTANCE), its glyph in the ink. A colour that is not
 * "#rrggbb" keeps its square.
 * @param {string} color
 * @param {string} ground
 * @returns {"square" | "ink"}
 */
export const markOn = (color, ground) => {
  const one = hexColor(color);
  const two = hexColor(ground);
  return one !== null && two !== null && distance(one, two) < MARK_DISTANCE ? "ink" : "square";
};

/**
 * The ink mixed toward the ground as far as it can go and still reach `ratio` on it.
 * @param {string} ink
 * @param {string} ground
 * @param {number} ratio
 * @returns {string}
 */
export const dimmed = (ink, ground, ratio) => {
  for (let weight = 0.5; weight <= 1; weight += 0.02) {
    const colour = mix(ink, ground, weight);
    if (contrast(colour, ground) >= ratio) return colour;
  }
  return ink;
};

/**
 * A "#rrggbb" colour at opacity `a`, as rgba().
 * @param {string} hex
 * @param {number} a
 * @returns {string}
 */
export const alpha = (hex, a) => {
  const [r, g, b] = channels(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

/**
 * @typedef {{ scheme: "dark" | "light", ground: string, ink: string, accent: string, roles?: Record<string, string> }} Seed
 * @typedef {{ secure: string, warning: string, danger: string, shadow1: string, shadow2: string, shadow3: string, shadow4: string }} SchemeRoles
 * @typedef {"calm" | "bold"} LayerStyle
 */

/** The warm neutral a Calm layer takes on a dark ground, the paper on a light one, and the two extremes the text and primary fall back to. */
/** Calm: one warm neutral whatever the theme, espresso on a dark ground and paper on a light one. */
const CALM_DARK = Object.freeze({ layer: "#2a2320", layerText: "#f3ead8", layerText2: "#b9ad9c", layerQuiet: "#3a322e", layerPrimary: "#f3ead8", onLayerPrimary: "#2a2320" });
const CALM_LIGHT = Object.freeze({ layer: "#fbf7ef", layerText: "#2a2320", layerText2: "#6b5f57", layerQuiet: "#ece4d6", layerPrimary: "#2a2320", onLayerPrimary: "#fbf7ef" });

/**
 * The roles of what comes up over the ground — sheets and dialogs, notifications, quick settings,
 * menus — from a theme's roles and the chosen style, fixed rather than searched for. Calm is one
 * warm neutral whatever the theme: espresso with cream on a dark ground, paper with espresso on a
 * light one. Bold swaps the theme's two colours: the ink becomes the layer and the ground its text
 * and primary; on a near-black ground (luminance under 0.03, Night's) the ink would glare, and the
 * accent stands in for it.
 * @param {{ scheme?: "dark" | "light", ground?: string, ink?: string, accent?: string, roles?: Record<string, string> }} theme
 * @param {LayerStyle} [style]
 * @returns {Record<string, string>}
 */
export const layerRoles = (theme, style = "calm") => {
  const roles = theme.roles ?? {};
  const ground = roles.ground ?? theme.ground ?? "";
  if (style === "bold") {
    // The theme's two colours swapped; on a near-black ground the ink would glare, so the accent.
    const ink = roles.text ?? theme.ink ?? "";
    const layer = luminance(ground) < 0.03 ? roles.accent ?? theme.accent ?? ink : ink;
    return { layer, layerText: ground, layerText2: dimmed(ground, layer, 4.5), layerQuiet: mix(ground, layer, 0.1), layerPrimary: ground, onLayerPrimary: layer };
  }
  return theme.scheme === "light" || luminance(ground) > 0.4 ? CALM_LIGHT : CALM_DARK;
};

/**
 * Every role of a theme from its seed: surfaces step from the ground toward the ink, text dims as
 * far as 4.5:1 and 3:1 allow, the accent's ink is the ground or whichever of white and black reads
 * on it; the status colours and shadows are the scheme's (`base`), the seed's own `roles` win over
 * all of these, and what comes up over the ground is `layerRoles` of the result in the chosen style.
 * @param {Seed} seed
 * @param {SchemeRoles} base
 * @param {LayerStyle} [style]
 * @returns {Record<string, string>}
 */
export const deriveRoles = (seed, base, style = "calm") => {
  const { ground, ink, accent, scheme } = seed;
  /** @param {number} weight */
  const step = (weight) => mix(ink, ground, weight);
  const onAccent = contrast(ground, accent) >= 4.5 ? ground : ["#ffffff", "#000000"].sort((a, b) => contrast(b, accent) - contrast(a, accent))[0];
  const roles = {
    ground,
    bar: step(0.025),
    pane: step(0.04),
    surface: step(0.06),
    chrome: step(0.09),
    raised: step(0.11),
    field: mix("#000000", ground, scheme === "dark" ? 0.12 : 0.05),
    hover: step(0.14),
    scrim: alpha(mix("#000000", ground, 0.7), 0.6),
    text: ink,
    text2: dimmed(ink, ground, 4.5),
    text3: dimmed(ink, ground, 3),
    accent,
    onAccent,
    accentSoft: alpha(accent, 0.2),
    accentText: contrast(accent, ground) >= 4.5 ? accent : ink,
    secure: base.secure,
    warning: base.warning,
    danger: base.danger,
    shadow1: base.shadow1,
    shadow2: base.shadow2,
    shadow3: base.shadow3,
    shadow4: base.shadow4,
    ...(seed.roles ?? {}),
  };
  return { ...roles, ...layerRoles({ ...seed, roles }, style) };
};
