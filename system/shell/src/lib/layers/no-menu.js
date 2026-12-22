/**
 * @file The script every controlled frame gets on a phone so a long press opens no desktop menu
 * (the shell's own page does the same, controllers/system.js); a larger screen gets none, where the
 * menu is the right click's, nor while Settings › About's developer switch keeps the menu (and its
 * Inspect) on. A frame takes the switch when it next opens.
 */

/** Holds back Chromium's desktop menu, which a long press opens on a touch screen, except in text fields (copy and paste). @type {string} */
export const NO_MENU_CODE = "document.addEventListener('contextmenu',function(e){var t=e.target;if(t&&t.closest&&t.closest('input,textarea,[contenteditable]:not([contenteditable=\"false\"])'))return;e.preventDefault();},true);";

/** @type {import("./index.js").Layer} */
export const noMenu = {
  name: "no-menu",
  descriptorName: "carlos-no-menu",
  world: "isolated",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private", "site", "app", "component", "preview"],
  replaces: [],
  wraps: [],
  listens: ["contextmenu"],
  answers: "none",
  urlPatterns: () => ["http://*/*", "https://*/*"],
  // A frame with a token takes the selection layer in its place (selection.js).
  source: (context) => (context.noMenu === true && !(typeof context.selectionToken === "string" && context.selectionToken.length > 0) ? NO_MENU_CODE : ""),
};
