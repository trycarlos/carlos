/**
 * @file The content-filter list: the EasyList/uBO-style subset carlOS's blocking engine reads.
 * Network rules (`||host^`, paths, `@@` exceptions, a few `$` options), cosmetic rules
 * (`domain##selector`) and scriptlets (`domain##+js(name, args...)`) are parsed once by the page and
 * matched in the controlled frame's interceptor and content scripts. The hosts list stays separate
 * (lib/browser.js `parseBlocklist`); this adds what a hosts list cannot do.
 */
import { hostOf } from "./browser.js";
import { scriptletArgs, scriptletCode } from "./scriptlets.js";
import { descriptorsFor } from "../attach/frame-layers.js";
import { cosmetics as cosmeticsLayer } from "./layers/cosmetics.js";

/** @typedef {{ includes: string[], excludes: string[] }} Domains */
/** @typedef {{ regex: RegExp, types: ReadonlySet<string>, domains: Domains, thirdParty: "" | "yes" | "no" }} NetworkRule */
/** @typedef {{ domains: Domains, selector: string }} CosmeticRule */
/** @typedef {{ domains: Domains, name: string, args: string[] }} ScriptletRule */
/** @typedef {{
 *   network: NetworkRule[],
 *   exceptions: NetworkRule[],
 *   cosmetic: CosmeticRule[],
 *   cosmeticExceptions: CosmeticRule[],
 *   scriptlets: ScriptletRule[],
 * }} Filters */

/** @returns {Filters} */
export const emptyFilters = () => ({ network: [], exceptions: [], cosmetic: [], cosmeticExceptions: [], scriptlets: [] });

/** @param {string} value @returns {Domains} */
const parseDomains = (value) => {
  /** @type {string[]} */
  const includes = [];
  /** @type {string[]} */
  const excludes = [];
  for (const raw of value.split(/[|,]/)) {
    let domain = raw.trim().toLowerCase().replace(/^\.+/, "");
    if (domain.length === 0) continue;
    if (domain.startsWith("~")) {
      domain = domain.slice(1);
      if (domain.length > 0 && !excludes.includes(domain)) excludes.push(domain);
    } else if (domain !== "" && !includes.includes(domain)) {
      includes.push(domain);
    }
  }
  return { includes, excludes };
};

/** @param {string} host @param {string} domain @returns {boolean} */
const domainMatches = (host, domain) => domain === "*" || host === domain || host.endsWith("." + domain);

/** @param {string} host @param {Domains} domains @returns {boolean} */
export const domainsMatch = (host, domains) => {
  const name = host.toLowerCase();
  if (domains.excludes.some((domain) => domainMatches(name, domain))) return false;
  if (domains.includes.length === 0) return true;
  return domains.includes.some((domain) => domainMatches(name, domain));
};

/** @param {string} pattern @returns {RegExp} */
const patternToRegex = (pattern) => {
  if (pattern.length > 2 && pattern.startsWith("/") && pattern.endsWith("/")) {
    try {
      return new RegExp(pattern.slice(1, -1), "i");
    } catch {
      return /$^/;
    }
  }
  let body = pattern;
  let prefix = "";
  let suffix = "";
  if (body.startsWith("||")) {
    body = body.slice(2);
    prefix = "^(?:[a-z][a-z0-9+.-]*:)?//(?:[^/]+\\.)?";
  } else if (body.startsWith("|")) {
    body = body.slice(1);
    prefix = "^";
  }
  if (body.endsWith("|")) {
    body = body.slice(0, -1);
    suffix = "$";
  }
  let source = "";
  for (const char of body) {
    if (char === "*") source += ".*";
    else if (char === "^") source += "(?:[^A-Za-z0-9_\\-.%]|$)";
    else source += char.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
  }
  try {
    return new RegExp(prefix + source + suffix, "i");
  } catch {
    return /$^/;
  }
};

/** The request kinds a `$` option can name, as the browser's request.type keeps them. @type {Readonly<Record<string, string>>} */
const TYPE_ALIASES = Object.freeze({
  script: "script",
  image: "image",
  stylesheet: "stylesheet",
  css: "stylesheet",
  xmlhttprequest: "xmlhttprequest",
  xhr: "xmlhttprequest",
  fetch: "xmlhttprequest",
  subdocument: "subdocument",
  sub_frame: "subdocument",
  "sub-frame": "subdocument",
  document: "document",
  main_frame: "document",
  "main-frame": "document",
  font: "font",
  media: "media",
  websocket: "websocket",
  ping: "ping",
  object: "object",
  other: "other",
});

/** @param {string} type @returns {string} */
const requestTypeOf = (type) => TYPE_ALIASES[type.toLowerCase()] ?? type.toLowerCase();

/** @param {string} host @param {string} pageHost @returns {boolean} */
const thirdParty = (host, pageHost) => {
  if (host.length === 0 || pageHost.length === 0) return false;
  const a = host.toLowerCase();
  const b = pageHost.toLowerCase();
  return !(a === b || a.endsWith("." + b) || b.endsWith("." + a));
};

/**
 * @param {string} line
 * @returns {NetworkRule | null}
 */
const parseNetwork = (line) => {
  let pattern = line;
  let options = "";
  const dollar = pattern.lastIndexOf("$");
  if (dollar > 0) {
    const suffix = pattern.slice(dollar + 1);
    if (/^[~A-Za-z0-9_-]+(?:=[^,]*)?(?:,[~A-Za-z0-9_-]+(?:=[^,]*)?)*$/.test(suffix)) {
      options = suffix;
      pattern = pattern.slice(0, dollar);
    }
  }
  if (pattern.length === 0) return null;
  /** @type {Set<string>} */
  const types = new Set();
  /** @type {Domains} */
  let domains = { includes: [], excludes: [] };
  let third = /** @type {"" | "yes" | "no"} */ ("");
  for (const raw of options.split(",")) {
    const option = raw.trim();
    if (option.length === 0) continue;
    const negative = option.startsWith("~");
    const name = (negative ? option.slice(1) : option).toLowerCase();
    const eq = name.indexOf("=");
    const key = eq >= 0 ? name.slice(0, eq) : name;
    const value = eq >= 0 ? option.slice(option.indexOf("=") + 1) : "";
    if (key === "third-party") third = negative ? "no" : "yes";
    else if (key === "domain") domains = parseDomains(value);
    else if (key === "all" || key === "important" || key === "badfilter") continue;
    else if (TYPE_ALIASES[key] !== undefined && !negative) types.add(TYPE_ALIASES[key]);
    else if (TYPE_ALIASES[key] !== undefined && negative) types.add("~" + TYPE_ALIASES[key]);
    // Unknown options (csp=, redirect=, etc.) do not apply to this engine; the pattern still does.
  }
  return { regex: patternToRegex(pattern), types, domains, thirdParty: third };
};

/**
 * @param {NetworkRule} rule
 * @param {string} url
 * @param {string} type
 * @param {string} pageHost
 * @returns {boolean}
 */
export const networkRuleMatches = (rule, url, type, pageHost) => {
  if (!rule.regex.test(url)) return false;
  if (rule.domains.includes.length > 0 || rule.domains.excludes.length > 0) {
    if (!domainsMatch(pageHost, rule.domains)) return false;
  }
  const kind = requestTypeOf(type);
  if (rule.types.size > 0) {
    const hasInclude = [...rule.types].some((name) => !name.startsWith("~"));
    const includes = rule.types.has(kind);
    const excluded = rule.types.has("~" + kind);
    if (excluded) return false;
    if (hasInclude && !includes) return false;
  }
  if (rule.thirdParty !== "") {
    const isThird = thirdParty(hostOf(url), pageHost);
    if (rule.thirdParty === "yes" && !isThird) return false;
    if (rule.thirdParty === "no" && isThird) return false;
  }
  return true;
};

/**
 * Whether a URL should be cancelled by the filter list (before the hosts list is consulted).
 * @param {Filters} filters
 * @param {string} url
 * @param {string} type
 * @param {string} pageHost
 * @returns {boolean}
 */
export const networkBlocked = (filters, url, type, pageHost) => {
  if (url.length === 0) return false;
  for (const rule of filters.exceptions) if (networkRuleMatches(rule, url, type, pageHost)) return false;
  for (const rule of filters.network) if (networkRuleMatches(rule, url, type, pageHost)) return true;
  return false;
};

/** @param {string} body @returns {{ name: string, args: string[] } | null} */
const parseScriptlet = (body) => {
  if (!body.startsWith("+js(") || !body.endsWith(")")) return null;
  const inner = body.slice(4, -1);
  const comma = inner.indexOf(",");
  const name = (comma >= 0 ? inner.slice(0, comma) : inner).trim().toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(name)) return null;
  const rest = comma >= 0 ? inner.slice(comma + 1) : "";
  return { name, args: rest.length === 0 ? [] : scriptletArgs(rest) };
};

/**
 * @param {string} text
 * @returns {Filters}
 */
export const parseFilters = (text) => {
  const filters = emptyFilters();
  for (const rawLine of text.split(/\r?\n/)) {
    const raw = rawLine.trim();
    if (raw.length === 0 || raw.startsWith("!") || raw.startsWith("[")) continue;
    const exceptionCosmetic = raw.includes("#@#");
    const cosmetic = !exceptionCosmetic && raw.includes("##");
    if (exceptionCosmetic || cosmetic) {
      const mark = exceptionCosmetic ? "#@#" : "##";
      const at = raw.indexOf(mark);
      const domains = parseDomains(raw.slice(0, at));
      const body = raw.slice(at + mark.length).trim();
      if (body.startsWith("+js(")) {
        const scriptlet = parseScriptlet(body);
        if (scriptlet !== null && !exceptionCosmetic) filters.scriptlets.push({ domains, ...scriptlet });
        continue;
      }
      if (body.length === 0 || /[:^](?:xpath|upward|has-text|matches-css|matches-css-before|matches-css-after|nth-ancestor|watch-attr|remove|style|others|if|if-not|min-text-length)\b/.test(body)) continue;
      if (exceptionCosmetic) filters.cosmeticExceptions.push({ domains, selector: body });
      else filters.cosmetic.push({ domains, selector: body });
      continue;
    }
    if (raw.startsWith("#?#") || raw.startsWith("#@?#")) continue;
    const exception = raw.startsWith("@@");
    const line = exception ? raw.slice(2) : raw;
    const rule = parseNetwork(line);
    if (rule === null) continue;
    if (exception) filters.exceptions.push(rule);
    else filters.network.push(rule);
  }
  return filters;
};

/**
 * The CSS selectors that hide elements on `host`, with exceptions applied.
 * @param {Filters} filters
 * @param {string} host
 * @returns {string[]}
 */
export const cosmeticSelectors = (filters, host) => {
  /** @type {Set<string>} */
  const excluded = new Set();
  for (const rule of filters.cosmeticExceptions) if (domainsMatch(host, rule.domains)) excluded.add(rule.selector);
  /** @type {string[]} */
  const selectors = [];
  for (const rule of filters.cosmetic) {
    if (excluded.has(rule.selector)) continue;
    if (!domainsMatch(host, rule.domains)) continue;
    if (!selectors.includes(rule.selector)) selectors.push(rule.selector);
  }
  return selectors;
};

/**
 * Content scripts for the cosmetic rules, grouped by the domains they match.
 * @param {Filters} filters
 * @returns {unknown[]}
 */
export const cosmeticScripts = (filters) => descriptorsFor([cosmeticsLayer], { filters });

/**
 * The main-world scriptlets, compiled for the backend's `setPageScripts`.
 * @param {Filters} filters
 * @returns {{ domains: string[], code: string }[]}
 */
export const compileScriptlets = (filters) => {
  /** @type {{ domains: string[], code: string }[]} */
  const out = [];
  for (const rule of filters.scriptlets) {
    const code = scriptletCode(rule.name, rule.args);
    if (code.length === 0) continue;
    const includes = rule.domains.includes.length > 0 ? rule.domains.includes : ["*"];
    const guarded = rule.domains.excludes.length > 0
      ? "if (!(" + rule.domains.excludes.map((domain) => '(host === ' + JSON.stringify(domain) + ' || host.endsWith(' + JSON.stringify("." + domain) + '))').join(" || ") + ")) {\n" + code + "\n}"
      : code;
    out.push({ domains: includes, code: guarded });
  }
  return out;
};
