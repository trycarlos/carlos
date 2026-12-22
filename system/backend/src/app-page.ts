/**
 * @file Companion pages: the main-world source installed into a Light app's hidden site frame,
 * and the pure checks and expressions the backend uses around it. Pure, so it is tested under node.
 */

/** The binding the page script sends through; the backend listens on it before navigation. */
export const APP_PAGE_BINDING = "__carlosPage";

/** The entry point the backend calls to deliver a message to the page script. */
export const APP_PAGE_RECEIVE = "__carlosPageReceive";

/** The most a companion page's script file may weigh, in bytes. */
export const APP_PAGE_SCRIPT_MAX = 4 * 1024 * 1024;

/** The most a message sent to a companion page may weigh, in bytes. */
export const APP_PAGE_TEXT_MAX = 1 * 1024 * 1024;

/** The most a message sent by a companion page may weigh, in bytes. */
export const APP_PAGE_PAYLOAD_MAX = 2 * 1024 * 1024;

/** A shell frame tag: 1 to 64 characters of letters, digits, "_" or "-"; null for anything else. */
export const appPageTag = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  return /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : null;
};

/** Whether a string's UTF-8 length fits in `limit` bytes. */
export const withinAppPageBytes = (text: string, limit: number): boolean =>
  Buffer.byteLength(text, "utf8") <= limit;

/** A binding payload from a companion page: a string of at most 2 MiB. */
export const appPagePayload = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  return withinAppPageBytes(value, APP_PAGE_PAYLOAD_MAX) ? value : null;
};

/** A message for a companion page: a string of at most 1 MiB. */
export const appPageText = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  return withinAppPageBytes(value, APP_PAGE_TEXT_MAX) ? value : null;
};

/** A script body for a companion page: a string of at most 4 MiB. */
export const appPageScript = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  return withinAppPageBytes(value, APP_PAGE_SCRIPT_MAX) ? value : null;
};

/** A string as a JavaScript string literal, with U+2028 and U+2029 escaped so a script line cannot break. */
export const appPageJsonString = (text: string): string => {
  const quoted = JSON.stringify(text) ?? '""';
  return quoted.replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
};

/** The expression that delivers one message to a companion page, guarded by typeof. */
export const appPageReceiveExpression = (text: string): string =>
  "(typeof window." + APP_PAGE_RECEIVE + " === \"function\" ? (window." + APP_PAGE_RECEIVE + "(" + appPageJsonString(text) + "), true) : false)";

/**
 * What keeps the page knowing it is hidden while the engine runs it as if it were in front
 * (`Frame.keepAwake`): a site that thinks it is watched would say the person is online and hold its
 * notifications back.
 */
const HIDDEN_SOURCE = [
  "  if (typeof Document === \"function\") {",
  "    Object.defineProperty(Document.prototype, \"visibilityState\", { get: () => \"hidden\", enumerable: true, configurable: true });",
  "    Object.defineProperty(Document.prototype, \"hidden\", { get: () => true, enumerable: true, configurable: true });",
  "    Document.prototype.hasFocus = () => false;",
  "    const unheard = (event) => {",
  "      if (event.type === \"visibilitychange\" || event.target === window || event.target === document) event.stopImmediatePropagation();",
  "    };",
  "    for (const name of [\"visibilitychange\", \"focus\", \"blur\"]) window.addEventListener(name, unheard, true);",
  "  }",
];

/**
 * The main-world source for one companion page: installs `page = { send, onMessage }` and
 * `window.__carlosPageReceive` only in the top document of `origin`, then runs `script` with
 * `page`; the page goes on seeing itself hidden; an error thrown by the script is sent back as `{ type: "failed", reason }`.
 */
export const appPageSource = (origin: string, script: string): string => {
  return [
    "(() => {",
    "  if (window.top !== window) return;",
    "  if (location.origin !== " + appPageJsonString(origin) + ") return;",
    "  if (window.__carlosPageInstalled === true) return;",
    "  try {",
    "    Object.defineProperty(window, \"__carlosPageInstalled\", { value: true, enumerable: false, configurable: false, writable: false });",
    "  } catch (error) {",
    "    window.__carlosPageInstalled = true;",
    "  }",
    ...HIDDEN_SOURCE,
    "  const binding = typeof window." + APP_PAGE_BINDING + " === \"function\" ? window." + APP_PAGE_BINDING + " : null;",
    "  try { delete window." + APP_PAGE_BINDING + "; } catch (error) {}",
    "  const pending = [];",
    "  let listener = null;",
    "  const receive = (value) => {",
    "    if (typeof listener === \"function\") listener(value);",
    "    else if (pending.length < 100) pending.push(value);",
    "  };",
    "  Object.defineProperty(window, \"" + APP_PAGE_RECEIVE + "\", {",
    "    value: function (raw) {",
    "      if (typeof raw !== \"string\") return;",
    "      let value;",
    "      try { value = JSON.parse(raw); } catch (error) { return; }",
    "      receive(value);",
    "    },",
    "    enumerable: false,",
    "    configurable: true,",
    "    writable: true,",
    "  });",
    "  const page = {",
    "    send: function (value) {",
    "      if (binding === null) return;",
    "      binding(JSON.stringify(value));",
    "    },",
    "    onMessage: function (fn) {",
    "      listener = fn;",
    "      while (pending.length > 0) {",
    "        const value = pending.shift();",
    "        if (typeof listener === \"function\") listener(value);",
    "      }",
    "    },",
    "  };",
    "  try {",
    "    (function (page) {",
    script,
    "})(page);",
    "  } catch (error) {",
    "    page.send({ type: \"failed\", reason: String(error) });",
    "  }",
    "})();",
  ].join("\n");
};
