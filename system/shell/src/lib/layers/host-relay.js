/**
 * @file The isolated content script that holds the frame's token, injects the host client and its
 * capability layers into the main world (the app's origin is plain http, so a script element's text
 * is allowed), and relays each `carlos-request` frame as a token-prefixed console line. It holds
 * nothing else.
 */
import { CLIENT_CODE } from "./host-client.js";

/**
 * The relay around a main-world client whose code is already assembled.
 * @param {string} token
 * @param {string} client
 * @returns {string}
 */
export const relayCode = (token, client) => {
  const lines = [
    "(() => {",
    "  const token = " + JSON.stringify(token) + ";",
    "  const client = " + JSON.stringify(client) + ";",
    "  const inject = () => {",
    "    const script = document.createElement(\"script\");",
    "    script.textContent = client;",
    "    document.documentElement.append(script);",
    "    script.remove();",
    "  };",
    "  addEventListener(\"carlos-request\", (event) => {",
    "    if (typeof event.detail !== \"string\") return;",
    "    console.log(token + event.detail);",
    "  }, true);",
    "  if (document.documentElement) inject();",
    "  else addEventListener(\"DOMContentLoaded\", inject, { once: true });",
    "})();",
  ];
  return lines.join("\n");
};

/**
 * The content script for a frame with the given main-world layers after the client.
 * @param {string} token
 * @param {string[]} [layers]
 * @returns {string}
 */
export const contentScript = (token, layers = []) => relayCode(token, [CLIENT_CODE, ...layers].join("\n"));

/**
 * The origin pattern a host frame's script matches, or [] when the origin does not parse.
 * @param {string} origin
 * @returns {string[]}
 */
const patternsOf = (origin) => {
  try {
    return [new URL(origin).origin + "/*"];
  } catch {
    return [];
  }
};

/** @type {import("./index.js").Layer} */
export const hostRelay = {
  name: "host-relay",
  descriptorName: "carlos-host-api",
  world: "isolated",
  runAt: "document-start",
  allFrames: false,
  matchAboutBlank: false,
  kinds: ["app", "component", "preview"],
  bundle: "host",
  replaces: [],
  wraps: [],
  listens: ["carlos-request"],
  answers: "console line",
  urlPatterns: (context) => patternsOf(context.origin ?? ""),
  source: (context) => relayCode(context.token ?? "", context.main ?? ""),
};
