/**
 * @file An installed app's adapter as the frame takes it, matching its entry's origin: the CSS and
 * JS parts, chosen by whether each has code, at its declared run time.
 */
/** @import { AdapterCode } from "../../../../backend/contract.ts" */
/** @import { LayerPart } from "./index.js" */

/**
 * @param {string} entry
 * @param {AdapterCode | null | undefined} adapter
 * @returns {LayerPart[]}
 */
export const adapterParts = (entry, adapter) => {
  if (adapter === null || adapter === undefined) return [];
  let origin = "";
  try {
    origin = new URL(entry).origin;
  } catch {
    return [];
  }
  const urlPatterns = [origin + "/*"];
  const runAt = adapter.runAt === "document-start" ? "document-start" : "document-idle";
  /** @type {LayerPart[]} */
  const parts = [];
  if (adapter.css.length > 0) parts.push({ name: "carlos-app-adapter-css", world: "css", code: adapter.css, urlPatterns, runAt });
  if (adapter.js.length > 0) parts.push({ name: "carlos-app-adapter-js", world: "isolated", code: adapter.js, urlPatterns, runAt });
  return parts;
};

/** @type {import("./index.js").Layer} */
export const adapter = {
  name: "adapter",
  descriptorName: "carlos-app-adapter",
  world: "isolated",
  runAt: "document-idle",
  allFrames: undefined,
  matchAboutBlank: undefined,
  kinds: ["site"],
  replaces: [],
  wraps: [],
  listens: [],
  answers: "the adapter's own",
  source: ({ adapter: code }) => code?.js ?? "",
  parts: ({ entry, adapter: code }) => adapterParts(entry ?? "", code ?? null),
};
