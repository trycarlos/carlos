import { defineApp } from "@lightstart/app";
import { stores } from "@carlos/models/stores.ts";
import theme from "./theme.js";

export default defineApp({
  name: "carlos-os",
  title: "carlOS",
  host: "web",
  root: "carlos-root",
  locale: "en",
  scheme: "dark",
  theme,
  worker: true,
  stores,
  args: {
    backend: { choices: ["native", "demo"], description: "Which backend answers: the phone's own, or the demo in the tab" },
    mode: { choices: ["phone", "desktop"], description: "Lay the interface out as a phone or a desktop for this visit" },
    boot: { choices: ["normal", "fast", "replay"], default: "normal", description: "The boot sequence: in full, at once, or replayed without using up the first run" },
    onboarding: { flag: true, description: "Run the first-use steps, from an empty person" },
    open: { description: "An app to open once Start is up" },
    theme: { description: "A colour theme for this visit (cobalt, palette, night, day, forest, crimson, graphite, plum); an old link's tile style (solid, glass, tinted, dark) is read as tiles" },
    themeColor: { description: "A ground colour to try this visit, as hex without the #" },
    themeInk: { description: "An ink colour to try this visit, as hex without the #" },
    layout: { choices: ["mustache", "metro"], description: "A layout for this visit: Mustache (its lock and home) or Metro (Glance and the tiles)" },
    tiles: { choices: ["solid", "glass", "tinted", "dark", "themed"], description: "Metro's tile style for this visit" },
    background: { description: "A background for this visit, by id" },
    accent: { description: "An accent colour to try this visit, as hex without the #" },
    layers: { choices: ["calm", "bold"], description: "What comes up over the ground this visit: Calm (a warm neutral) or Bold (the theme's two colours swapped)" },
    lock: { description: "A lock screen for this visit, by id" },
    lockFont: { description: "A typeface for the lock screen this visit, by id" },
    home: { description: "A home for this visit: a home package's id, or tiles" },
    homeOptions: { description: "The home's own settings for this visit, as option:choice pairs (layout:words,marks:glyph)" },
    setup: { choices: ["skip"], description: "skip: start set up, without the first-use steps" },
    unlock: { choices: ["auto"], description: "auto: unlock a moment after the boot, for a demo" },
  },
});
