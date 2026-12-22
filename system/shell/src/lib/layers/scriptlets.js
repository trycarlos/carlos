/**
 * @file The filter list's main-world scriptlets, injected by the backend (`setPageScripts`) and
 * guarding themselves by the filters' hosts. Their source stays in lib/scriptlets.js and is
 * compiled by lib/filters.js; this entry names them in the registry.
 */

/** @type {import("./index.js").Layer} */
export const scriptlets = {
  name: "scriptlets",
  world: "main",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private", "site", "app", "component", "preview"],
  replaces: [],
  wraps: ["JSON.parse", "Response.prototype.json"],
  listens: [],
  answers: "none",
  deliveredBy: "backend",
};
