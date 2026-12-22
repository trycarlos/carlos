/**
 * @file The cosmetic rules' content scripts, grouped by the domains they match. Each script's CSS
 * hides its selectors; unknown selectors were already skipped while parsing.
 */
/** @import { Filters } from "../filters.js" */
/** @import { LayerPart } from "./index.js" */

/** @type {Filters} */
const EMPTY = { network: [], exceptions: [], cosmetic: [], cosmeticExceptions: [], scriptlets: [] };

/**
 * @param {Filters} filters
 * @returns {LayerPart[]}
 */
export const cosmeticParts = (filters) => {
  /** @type {Map<string, { patterns: string[], selectors: Set<string> }>} */
  const groups = new Map();
  for (const rule of filters.cosmetic) {
    if (filters.cosmeticExceptions.some((exception) => exception.selector === rule.selector && exception.domains.includes.length === 0)) continue;
    const includes = rule.domains.includes.length > 0 ? rule.domains.includes : ["*"];
    const key = [...includes].sort().join(",");
    let group = groups.get(key);
    if (group === undefined) {
      const patterns = includes.includes("*")
        ? ["http://*/*", "https://*/*"]
        : includes.flatMap((domain) => ["http://" + domain + "/*", "https://" + domain + "/*", "http://*." + domain + "/*", "https://*." + domain + "/*"]);
      group = { patterns, selectors: new Set() };
      groups.set(key, group);
    }
    group.selectors.add(rule.selector);
  }
  /** @type {LayerPart[]} */
  const parts = [];
  let index = 0;
  for (const group of groups.values()) {
    if (group.selectors.size === 0) continue;
    const css = [...group.selectors].map((selector) => selector + " { display: none !important; }").join("\n");
    parts.push({ name: "carlos-filter-css-" + String(index), code: css, urlPatterns: group.patterns });
    index += 1;
  }
  return parts;
};

/** @type {import("./index.js").Layer} */
export const cosmetics = {
  name: "cosmetics",
  descriptorName: "carlos-filter-css",
  world: "css",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: undefined,
  kinds: ["tab", "private", "site"],
  replaces: [],
  wraps: [],
  listens: [],
  answers: "none",
  urlPatterns: () => ["http://*/*", "https://*/*"],
  source: (context) => cosmeticParts(context.filters ?? EMPTY).map((part) => part.code ?? "").join("\n"),
  parts: (context) => cosmeticParts(context.filters ?? EMPTY),
};
