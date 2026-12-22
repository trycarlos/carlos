/**
 * @file On a phone, the script a frame with a token gets in place of the no-menu one: a touch long
 * press selects with carlOS's own handles and bar instead of Chromium's bubble, and the selection's
 * box reaches the shell (lib/selection-script.js, controllers/selection.js). Off on a larger screen
 * and while Settings › About's developer switch keeps the menu on, as the no-menu script.
 */
import { selectionScript } from "../selection-script.js";

/** The handles' size, in CSS pixels. */
const HANDLE = 22;

/** @type {import("./index.js").Layer} */
export const selection = {
  name: "selection",
  descriptorName: "carlos-selection",
  world: "isolated",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private", "site", "app"],
  replaces: [],
  wraps: [],
  listens: ["contextmenu", "touchstart", "touchmove", "touchend", "selectionchange"],
  answers: "console line with the token",
  urlPatterns: () => ["http://*/*", "https://*/*"],
  source: (context) => {
    const token = typeof context.selectionToken === "string" ? context.selectionToken : "";
    if (context.noMenu !== true || token.length === 0) return "";
    return selectionScript(token, { accent: typeof context.accent === "string" && context.accent.length > 0 ? context.accent : "#4c8dff", handle: HANDLE });
  },
};
