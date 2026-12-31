// The one source of the design language's values (design/GUIDELINES.md names them). `css()` turns
// them into custom properties; build.mjs writes design/system/tokens.css for the canvases and
// system/shell/src/styles/tokens.css for the shell. Neither file is edited by hand.

import { MARK_DISTANCE, contrast, deriveRoles, distance, markOn, mix } from "../../packages/carlos-ui/theme/colour.js";
import { lightThemeOf, themeOf } from "../../packages/carlos-ui/theme/theme.js";
import { generateThemeVariables } from "../../../light/packages/light/theme/tokens.ts";

export const sizeClasses = {
  compact: { max: 599, baseline: [390, 844], margin: 16, tileUnit: "calc((100% - 3 * 6px) / 4)" },
  medium: { min: 600, max: 1199, baseline: [1024, 768], margin: 24, tileUnit: "120px" },
  expanded: { min: 1200, baseline: [1920, 1200], margin: 32, tileUnit: "92px" },
};

export const space = [0, 4, 8, 12, 16, 24, 32, 48, 64];

// Themes (design/GUIDELINES.md, "Colour"): one system-wide choice the lock, the home, the bars and
// every app's page take. A theme is a seed (a ground, an ink, an accent, light or dark, and
// optionally the apps' tile colours); every role is derived from it by mixing the ink into the
// ground in fixed steps, and the contrast rule keeps the text readable. Night and Day keep their
// hand-tuned roles (`roles`), which win over the derived ones.
const nightDay = {
  night: {
    ground: "#0c0e15", // behind everything: the desktop's floor, Start's ground on a phone
    bar: "#121419", // the taskbar, the status bar, a phone's command bar
    pane: "#16181f", // a nav pane, a sidebar
    surface: "#1b1e26", // a window's body, a page
    chrome: "#23272f", // a title bar, a command row, a tab strip's active tab
    raised: "#262a35", // a card or a row that stands out inside a surface
    field: "#101218", // an input's well
    hover: "#2b2f39",
    scrim: "rgba(6, 7, 12, 0.6)",
    text: "#eef0f4",
    text2: "#9ca3af",
    text3: "#6b7280",
    accent: "#2d7dff",
    onAccent: "#ffffff",
    accentSoft: "rgba(45, 125, 255, 0.2)",
    accentText: "#8fb6ff",
    secure: "#6fcf97",
    warning: "#f0a30a",
    danger: "#e5484d",
    shadow1: "0 -6px 18px rgba(0, 0, 0, 0.22)",
    shadow2: "0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",
    shadow3: "0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",
    shadow4: "0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",
  },
  day: {
    ground: "#e6e8ee",
    bar: "#f4f5f8",
    pane: "#eef0f4",
    surface: "#ffffff",
    chrome: "#eceef2",
    raised: "#f5f6f9",
    field: "#e4e7ec",
    hover: "#e1e4ea",
    scrim: "rgba(20, 22, 30, 0.35)",
    text: "#15171c",
    text2: "#4b5563",
    text3: "#8a919c",
    accent: "#1f6bf0",
    onAccent: "#ffffff",
    accentSoft: "rgba(31, 107, 240, 0.14)",
    accentText: "#1a5ad0",
    secure: "#1f9d55",
    warning: "#b86e00",
    danger: "#d1343b",
    shadow1: "0 -4px 14px rgba(20, 24, 40, 0.08)",
    shadow2: "0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",
    shadow3: "0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",
    shadow4: "0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",
  },
};

export const seeds = {
  cobalt: { name: "Cobalt", scheme: "dark", ground: "#2457c5", ink: "#f3ead8", accent: "#f3ead8" },
  palette: {
    name: "Palette",
    scheme: "light",
    ground: "#0abfbc",
    ink: "#29221f",
    accent: "#29221f",
    // COLOURlovers no. 50, the website's: teal, deep teal, frosted red, espresso and pale yellow.
    apps: { cobalt: "#0abfbc", cyan: "#0abfbc", teal: "#13747d", magenta: "#13747d", steel: "#13747d", crimson: "#f26b78", amber: "#f26b78", emerald: "#13747d", violet: "#29221f", mauve: "#13747d", orange: "#f26b78", lime: "#13747d" },
  },
  night: { name: "Night", scheme: "dark", ground: "#0c0e15", ink: "#eef0f4", accent: "#2d7dff", roles: nightDay.night },
  day: { name: "Day", scheme: "light", ground: "#e6e8ee", ink: "#15171c", accent: "#1f6bf0", roles: nightDay.day },
  forest: { name: "Forest", scheme: "dark", ground: "#1f5c45", ink: "#f3ead8", accent: "#f3ead8" },
  crimson: { name: "Crimson", scheme: "dark", ground: "#9e1b32", ink: "#f3ead8", accent: "#f3ead8" },
  graphite: { name: "Graphite", scheme: "dark", ground: "#3a3f47", ink: "#f3ead8", accent: "#f3ead8" },
  plum: { name: "Plum", scheme: "dark", ground: "#5b2a6e", ink: "#f3ead8", accent: "#f3ead8" },
};

/** The theme a phone starts with. */
export const defaultTheme = "cobalt";

export { MARK_DISTANCE, contrast, distance, markOn, mix };

const SHADOWS = {
  dark: nightDay.night,
  light: nightDay.day,
};

/** Every role of a theme from its seed (`deriveRoles`, carlOS's colour maths), with the scheme's status colours and shadows. */
export const derive = (seed) => deriveRoles(seed, SHADOWS[seed.scheme]);

// Each theme's roles, by id: what `css()` writes and the shell applies.
export const themes = Object.fromEntries(Object.entries(seeds).map(([id, seed]) => [id, derive(seed)]));

// Solid colours for tiles; each app owns one (`apps`), pinned sites take their own brand's.
export const palette = {
  cobalt: "#0050ef", emerald: "#008a00", crimson: "#a20025", orange: "#fa6800", magenta: "#d80073",
  teal: "#00aba9", violet: "#6a00ff", steel: "#4d5b70", amber: "#f0a30a", mauve: "#76608a",
  cyan: "#1ba1e2", lime: "#60a917", night: "#1e2433",
};

export const apps = {
  browser: { name: "Browser", color: "cobalt", glyph: "globe" },
  files: { name: "Files", color: "amber", glyph: "folder" },
  music: { name: "Music", color: "magenta", glyph: "music" },
  settings: { name: "Settings", color: "steel", glyph: "settings" },
  terminal: { name: "Terminal", color: "#0b0e14", glyph: "terminal", glyphColor: "#6ff0b0", ring: true },
  notes: { name: "Notes", color: "violet", glyph: "notes" },
  photos: { name: "Photos", color: "emerald", glyph: "image" },
  calendar: { name: "Calendar", color: "crimson", glyph: "calendar" },
  mail: { name: "Mail", color: "mauve", glyph: "mail" },
  messages: { name: "Messages", color: "teal", glyph: "messages" },
  store: { name: "Store", color: "cyan", glyph: "bag" },
  camera: { name: "Camera", color: "orange", glyph: "camera" },
  tasks: { name: "Tasks", color: "crimson", glyph: "tasks" },
  // The video tools: Studio records the live mix, Editor cuts what it made. Studio takes crimson so
  // the record light is the app's own colour; Editor takes violet, the colour of making.
  studio: { name: "Studio", color: "crimson", glyph: "camera" },
  editor: { name: "Editor", color: "violet", glyph: "play" },
};

// Selawik is Microsoft's open twin of Segoe UI (OFL, design/assets/fonts): Latin, Greek and Cyrillic in
// Light 300, Semilight 350, Regular, Semibold and Bold. Segoe UI itself where a machine has it; Noto
// Sans for every other script.
export const font = {
  family: '"Selawik", "Segoe UI", "Noto Sans", "DejaVu Sans", sans-serif',
  mono: '"Cascadia Code", "DejaVu Sans Mono", "Noto Sans Mono", monospace',
};

// [size in px, weight, line height, letter spacing]; compact, then expanded.
export const type = {
  display: { compact: [56, 300, 1, "-0.02em"], expanded: [64, 300, 1, "-0.02em"] },
  headline: { compact: [34, 300, 1.1, "-0.01em"], expanded: [42, 300, 1.1, "-0.01em"] },
  title: { compact: [20, 350, 1.25, "0"], expanded: [22, 350, 1.25, "0"] },
  body: { compact: [15, 400, 1.45, "0"], expanded: [14, 400, 1.45, "0"] },
  label: { compact: [13, 400, 1.3, "0"], expanded: [13, 400, 1.3, "0"] },
  caption: { compact: [12, 400, 1.35, "0"], expanded: [12, 400, 1.35, "0"] },
  eyebrow: { compact: [11, 600, 1.3, "0.14em"], expanded: [11, 600, 1.3, "0.14em"] },
};

export const motion = {
  instant: "100ms",
  state: "150ms",
  enter: "250ms",
  leave: "150ms",
  page: "300ms",
  move: "350ms",
  tileTurn: "600ms",
  ease: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  easeIn: "cubic-bezier(0.4, 0, 1, 1)",
  easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
  press: "0.97",
  slide: "24px",
  stagger: "20ms",
  staggerMax: "8",
};

/**
 * Springs by name: what a gesture hands over to when the finger lets go, and what a surface
 * settles with. Each becomes a CSS `linear()` easing and its duration (`--motion-spring-<name>`,
 * `--motion-spring-<name>-duration`), so stylesheets and ui/motion.js share one curve.
 */
export const springs = {
  snappy: { stiffness: 420, damping: 38, mass: 1 },
  smooth: { stiffness: 220, damping: 28, mass: 1 },
  bouncy: { stiffness: 300, damping: 18, mass: 1 },
};

/**
 * A spring from 0 to 1 sampled at 60 Hz until it rests (within 0.001 and nearly still), as
 * `linear()` points with the time it takes. `velocity` is the start's, in units per second.
 */
export const springCurve = ({ stiffness, damping, mass }, velocity = 0) => {
  const dt = 1 / 600;
  let x = 0;
  let v = velocity;
  let t = 0;
  const samples = [0];
  let next = 1 / 60;
  while (t < 3) {
    const a = (stiffness * (1 - x) - damping * v) / mass;
    v += a * dt;
    x += v * dt;
    t += dt;
    if (t >= next - 1e-9) {
      samples.push(x);
      next += 1 / 60;
      if (Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.01) break;
    }
  }
  samples[samples.length - 1] = 1;
  const points = samples.map((value) => String(Math.round(value * 10000) / 10000));
  return { easing: `linear(${points.join(", ")})`, ms: Math.round(((samples.length - 1) / 60) * 1000) };
};

export const layout = {
  tileGap: "6px",
  taskbar: "44px",
  titlebar: "32px",
  statusbar: "44px",
  gesturebar: "34px",
  navbar: "48px",
  navbarInset: "6px",
  navbarSide: "12px",
  navbarWidth: "240px",
  navbarClear: "62px",
  rowPointer: "44px",
  rowTouch: "56px",
  rowRich: "64px",
  focusRing: "2px",
};

const kebab = (name) => name.replace(/[A-Z]+/g, (m) => "-" + m.toLowerCase());

const typeVars = (size) => Object.entries(type).map(([role, sizes]) => {
  const [px, weight, line, track] = sizes[size];
  return `  --type-${role}: ${weight} ${px}px/${line} var(--font);\n  --track-${role}: ${track};`;
}).join("\n");

/**
 * The custom properties Light's components read, from the same theme object the shell applies
 * (`lightThemeOf`), through the same function `applyTheme` uses (`generateThemeVariables`). A board
 * that carries these beside the short names needs no script to dress an `lc-*` or `carlos-*` tag.
 */
const lightVars = (theme) =>
  Object.entries(generateThemeVariables(lightThemeOf(themeOf(theme)))).map(([name, value]) => `  ${name}: ${value};`);

/** The custom properties of a theme, with both size classes (compact under 600 px). */
export const css = (theme = "night", { aliases = false, light = true } = {}) => {
  const t = themes[theme];
  const lines = [
    `/* Generated from design/system/tokens.mjs (theme ${theme}); do not edit. */`,
    ":root {",
    `  --font: ${font.family};`,
    `  --mono: ${font.mono};`,
    ...Object.entries(t).map(([k, v]) => `  --${kebab(k)}: ${v};`),
    ...Object.entries({ ...palette, ...(seeds[theme]?.apps ?? {}) }).map(([k, v]) => `  --${k}: ${v};`),
    ...Object.entries(apps).map(([k, v]) => `  --app-${k}: var(--${v.color});`),
    ...space.slice(1).map((v, i) => `  --s${i + 1}: ${v}px;`),
    ...Object.entries(layout).map(([k, v]) => `  --${kebab(k)}: ${v};`),
    ...Object.entries(motion).map(([k, v]) => `  --motion-${kebab(k)}: ${v};`),
    ...Object.entries(springs).flatMap(([k, spring]) => {
      const { easing, ms } = springCurve(spring);
      return [`  --motion-spring-${k}: ${easing};`, `  --motion-spring-${k}-duration: ${ms}ms;`];
    }),
    `  --margin: ${sizeClasses.expanded.margin}px;`,
    `  --tile-unit: ${sizeClasses.expanded.tileUnit};`,
    typeVars("expanded"),
    ...(light ? lightVars(theme) : []),
  ];
  if (aliases) {
    // The names the shell's stylesheet used before the tokens: kept until it moves over.
    lines.push(
      "  /* aliases for system/shell/src/styles/flat.css */",
      "  --bg: var(--ground);", "  --f-bar: var(--bar);", "  --f-win: var(--surface);", "  --f-title: var(--chrome);",
      "  --f-side: var(--pane);", "  --f-field: var(--field);", "  --f-hover: var(--hover);", "  --f-select: var(--accent-soft);",
      "  --muted: var(--text2);", "  --faint: var(--text3);",
    );
  }
  lines.push("}", "");
  lines.push(`@media (max-width: ${sizeClasses.compact.max}px) {`, "  :root {", `    --margin: ${sizeClasses.compact.margin}px;`,
    typeVars("compact").replace(/^/gm, "  "), "  }", "}", "");
  lines.push(`@media (min-width: ${sizeClasses.medium.min}px) and (max-width: ${sizeClasses.medium.max}px) {`, "  :root {",
    `    --margin: ${sizeClasses.medium.margin}px;`, `    --tile-unit: ${sizeClasses.medium.tileUnit};`, "  }", "}", "");
  return lines.join("\n");
};

/**
 * Every theme as data for the shell (packages/carlos-ui/theme/themes.js): its name, scheme, seed colours,
 * roles and app palette, so the page applies any of them at run time.
 */
export const themesModule = () => {
  const data = Object.fromEntries(Object.entries(seeds).map(([id, seed]) => [id, {
    id,
    name: seed.name,
    scheme: seed.scheme,
    ground: seed.ground,
    ink: seed.ink,
    accent: seed.accent,
    roles: themes[id],
    apps: { ...palette, ...(seed.apps ?? {}) },
  }]));
  return [
    "/**",
    " * @file Generated from design/system/tokens.mjs; do not edit. Every theme: its seed, the roles",
    " * derived from it (custom properties by camel-case name) and the apps' tile colours.",
    " */",
    "",
    "/** @typedef {{ id: string, name: string, scheme: \"dark\" | \"light\", ground: string, ink: string, accent: string, roles: Record<string, string>, apps: Record<string, string> }} Theme */",
    "",
    "/** @type {Readonly<Record<string, Theme>>} */",
    `export const THEMES = Object.freeze(${JSON.stringify(data, null, 2).replace(/([^{[,\n])(?=\n\s*[}\]])/g, "$1,")});`,
    "",
    `export const DEFAULT_THEME = ${JSON.stringify(defaultTheme)};`,
    "",
    `export const MARK_DISTANCE = ${MARK_DISTANCE};`,
    "",
    "/** Each of the shell's apps' tile colour: a palette colour's name (the theme's own) or a colour. @type {Readonly<Record<string, string>>} */",
    `export const APP_TILES = Object.freeze(${JSON.stringify(Object.fromEntries(Object.entries(apps).map(([id, entry]) => [id, entry.color])), null, 2).replace(/([^{[,\n])(?=\n\s*[}\]])/g, "$1,")});`,
    "",
  ].join("\n");
};

/** Every theme as a class (`.theme-cobalt`, ...) setting its roles and app palette, so a canvas draws a screen in any theme. */
export const themeClasses = () => Object.entries(seeds).map(([id, seed]) => [
  `.theme-${id} {`,
  ...Object.entries(themes[id]).map(([k, v]) => `  --${kebab(k)}: ${v};`),
  ...Object.entries({ ...palette, ...(seed.apps ?? {}) }).map(([k, v]) => `  --${k}: ${v};`),
  ...lightVars(id),
  "  background: var(--ground);",
  "  color: var(--text);",
  "}",
].join("\n")).join("\n");

/**
 * What a theme does not change, as the shell's static custom properties: the type roles
 * (`--font-<role>`, `--font-<role>-tracking`) and the layout (`--layout-*`) by size class, the
 * spacing (`--spacing-<n>`), the motion (`--motion-*`, Light's group, with `--motion-press-scale`
 * where Light's `--motion-press` is a button's translate) and the springs. The colours are the
 * theme's: system/shell/src/lib/theme.js makes a Light theme object of each, which the page applies.
 */
export const shellCss = () => {
  const typeRoles = (size) => Object.entries(type).map(([role, sizes]) => {
    const [px, weight, line, track] = sizes[size];
    return `  --font-${role}: ${weight} ${px}px/${line} var(--font-family-base);\n  --font-${role}-tracking: ${track};`;
  }).join("\n");
  const motionName = (k) => (k === "press" ? "press-scale" : kebab(k));
  const lines = [
    "/* Generated from design/system/tokens.mjs; do not edit. The colours come from the theme (lib/theme.js lightThemeOf). */",
    ":root {",
    `  --font-family-base: ${font.family};`,
    `  --font-mono: ${font.mono};`,
    ...space.slice(1).map((v, i) => `  --spacing-${i + 1}: ${v}px;`),
    ...Object.entries(layout).map(([k, v]) => `  --layout-${kebab(k)}: ${v};`),
    ...Object.entries(motion).map(([k, v]) => `  --motion-${motionName(k)}: ${v};`),
    ...Object.entries(springs).flatMap(([k, spring]) => {
      const { easing, ms } = springCurve(spring);
      return [`  --motion-spring-${k}: ${easing};`, `  --motion-spring-${k}-duration: ${ms}ms;`];
    }),
    `  --layout-margin: ${sizeClasses.expanded.margin}px;`,
    `  --layout-tile-unit: ${sizeClasses.expanded.tileUnit};`,
    typeRoles("expanded"),
    "}",
    "",
    `@media (max-width: ${sizeClasses.compact.max}px) {`, "  :root {", `    --layout-margin: ${sizeClasses.compact.margin}px;`,
    typeRoles("compact").replace(/^/gm, "  "), "  }", "}", "",
    `@media (min-width: ${sizeClasses.medium.min}px) and (max-width: ${sizeClasses.medium.max}px) {`, "  :root {",
    `    --layout-margin: ${sizeClasses.medium.margin}px;`, `    --layout-tile-unit: ${sizeClasses.medium.tileUnit};`, "  }", "}", "",
  ];
  return lines.join("\n");
};

