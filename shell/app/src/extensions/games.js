import { defineExtension } from "@lightstart/app";
import { GAMES, shortcutApp } from "../lib/shortcuts.js";
import { apps } from "../slots.js";

export default defineExtension({
  name: "games",
  fills: [apps.entry(shortcutApp(GAMES))],
});
