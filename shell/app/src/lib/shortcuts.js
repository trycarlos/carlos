/**
 * @file A shortcut: a launcher entry that opens another app at a place of its own. It is not an
 * app: it installs nothing, has no permissions of its own, and its window is the app it opens.
 */
import { GAMES_COLOR, GAMES_GLYPH } from "./games.js";

/**
 * @typedef {{ id: string, name: string, color: string, glyph: string, opens: string, route: string }} Shortcut
 */

/** @type {Readonly<Shortcut>} */
export const GAMES = Object.freeze({
  id: "games",
  name: "Games",
  color: GAMES_COLOR,
  glyph: GAMES_GLYPH,
  opens: "store",
  route: "/games",
});

/** @type {ReadonlyArray<Shortcut>} */
export const SHORTCUTS = Object.freeze([GAMES]);

/**
 * A shortcut as the app record Start, All apps and search list: its own name, mark, colour and
 * window, opening the Store at its place.
 * @param {Shortcut} shortcut
 * @returns {import("../slots.js").ShellApp}
 */
export const shortcutApp = (shortcut) => ({
  id: shortcut.id,
  kind: "shell",
  name: shortcut.name,
  description: shortcut.id === "games" ? "Find, install and play games." : "Open " + shortcut.opens + ".",
  icon: { name: shortcut.glyph, url: "", file: "", text: "", ink: false },
  color: shortcut.color,
  categories: ["Play"],
  layouts: ["phone", "desktop"],
  entry: "",
  window: { width: 1200, height: 860, bare: false },
  adapter: null,
  uses: [],
  version: "",
  lock: null,
  home: null,
  source: "shell",
  tested: [],
  order: 12,
});
