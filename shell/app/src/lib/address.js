/**
 * @file The address field's rules, as pure functions: what a typed string means, and how a URL is
 * split for display. The browser imports them; test/address.test.js checks them without a DOM.
 */

/** The search engines' URL templates, by the name the `setting` row keeps. */
export const SEARCH_ENGINES = Object.freeze({
  duckduckgo: "https://duckduckgo.com/?q=",
  google: "https://www.google.com/search?q=",
  kagi: "https://kagi.com/search?q=",
});

/** DuckDuckGo's template, the default engine. */
export const SEARCH = SEARCH_ENGINES.duckduckgo;

/**
 * A search of `query` on the chosen engine (DuckDuckGo when the name is unknown).
 * @param {string} engine
 * @param {string} query
 * @returns {string}
 */
export const searchUrl = (engine, query) =>
  (SEARCH_ENGINES[/** @type {keyof typeof SEARCH_ENGINES} */ (engine)] ?? SEARCH_ENGINES.duckduckgo) + encodeURIComponent(String(query));

const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * @param {string} value
 * @returns {boolean}
 */
const hasScheme = (value) => SCHEME.test(value);

/**
 * @param {string} value
 * @returns {boolean}
 */
const looksLikeHost = (value) => {
  if (/\s/.test(value)) return false;
  const cut = value.search(/[/?#]/);
  let authority = cut < 0 ? value : value.slice(0, cut);
  if (authority.length === 0) return false;
  const at = authority.lastIndexOf("@");
  if (at >= 0) authority = authority.slice(at + 1);
  let host = authority;
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    if (end < 0) return false;
    return true;
  }
  const colon = host.lastIndexOf(":");
  if (colon >= 0) host = host.slice(0, colon);
  if (host.length === 0) return false;
  if (host.toLowerCase() === "localhost") return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  return host.includes(".") && !host.startsWith(".") && !host.includes("..") && !host.endsWith(".");
};

/**
 * What Enter in the address field opens: a URL (with https:// when it has no scheme) or a
 * DuckDuckGo search. An address with a scheme keeps it and is normalised (a space becomes %20).
 * @param {string} input
 * @param {string} [engine] the chosen search engine, DuckDuckGo when not said
 * @returns {string}
 */
export const resolveAddress = (input, engine = "duckduckgo") => {
  const value = String(input).trim();
  if (value.length === 0) return "";
  let candidate;
  if (looksLikeHost(value) && !/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value)) candidate = "https://" + value;
  else if (hasScheme(value)) candidate = value;
  else return searchUrl(engine, value);
  try {
    const url = new URL(candidate);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    return url.href.length > 0 ? url.href : candidate;
  } catch {
    return searchUrl(engine, value);
  }
};

/**
 * A URL split for the unfocused address field: the host in --text-color, the rest in --text-muted, and
 * whether the origin is secure (https, or a local file).
 * @typedef {{ scheme: string, host: string, rest: string, secure: boolean }} AddressParts
 * @param {string} input
 * @returns {AddressParts|null}
 */
export const splitAddress = (input) => {
  if (typeof input !== "string" || input.length === 0) return null;
  try {
    const url = new URL(input);
    const scheme = url.protocol.replace(/:$/, "");
    const rest = url.pathname + url.search + url.hash;
    return {
      scheme,
      host: url.host.length > 0 ? url.host : url.pathname,
      rest: url.host.length > 0 ? rest : "",
      secure: scheme === "https" || scheme === "file",
    };
  } catch {
    return null;
  }
};
