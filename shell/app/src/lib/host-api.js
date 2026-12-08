/**
 * @file The channel between an installed Light app and the shell (ARCHITECTURE.md, "The host API").
 * The app dispatches `carlos-request` CustomEvents carrying `@lightstart/rpc` frames; a
 * document-start content script in an isolated world holds a per-frame token and relays each one
 * through the console; the shell answers, mirrors a value or relays an event by `executeScript`
 * code that dispatches `carlos-message`. This module builds the pieces of code, reads
 * token-prefixed frames, and holds the method and capability tables. The arguments themselves are
 * checked here too, so no app value reaches the backend unchecked.
 */

export const REQUEST_EVENT = "carlos-request";
export const MESSAGE_EVENT = "carlos-message";

export const MAX_TITLE = 120;
export const MAX_BODY = 300;
export const MAX_ROUTE = 300;

/** The highest app API level carlOS serves. */
export const API_LEVEL = 2;
/** The lowest app API level the catalogue accepts. */
export const API_FLOOR = 1;

/**
 * Every method an app may call, and the capability it needs from the app's `granted` list
 * (null when it needs none).
 * @type {Readonly<Record<string, string | null>>}
 */
export const CAPABILITIES = Object.freeze({
  "app.info": null,
  "apps.open": null,
  "system.battery": "system:battery",
  "system.network": "system:network",
  "notify": "notifications",
  "lock.info": null,
  "lock.lines": null,
  "lock.glance": null,
  "lock.unlock": null,
  "lock.opened": null,
  "lock.shown": null,
  "lock.music": null,
  "lock.music.toggle": null,
  "lock.music.next": null,
  "lock.music.previous": null,
  "home.info": null,
  "home.lines": null,
  "home.apps": null,
  "home.music": null,
  "home.music.toggle": null,
  "home.music.next": null,
  "home.music.previous": null,
  "home.open": null,
  "home.search": null,
  "home.shown": null,
  "keyboard.info": null,
  "keyboard.field": null,
  "keyboard.type": null,
  "keyboard.key": null,
  "keyboard.height": null,
  "keyboard.shown": null,
});

/**
 * The level each method belongs to: a method is added at a level and never changed in place.
 * Every method carlOS serves today is level 1, except `apps.open`, added at level 2.
 * @type {Readonly<Record<string, number>>}
 */
export const METHOD_LEVELS = Object.freeze({
  ...Object.fromEntries(Object.keys(CAPABILITIES).map((method) => [method, 1])),
  "apps.open": 2,
});

/** @typedef {{ title: string, body: string }} NotifyInput */

/**
 * The level a method belongs to; 0 when the table does not name it. A test may pass another table
 * to prove a newer method's refusal.
 * @param {string} method
 * @param {Readonly<Record<string, number>>} [levels]
 * @returns {number}
 */
export const levelOf = (method, levels = METHOD_LEVELS) => levels[method] ?? 0;

/**
 * The app API level a record names; 1 when it names none.
 * @param {{ api?: number }} app
 * @returns {number}
 */
export const apiOf = (app) => (typeof app.api === "number" && Number.isInteger(app.api) && app.api >= 1 ? app.api : 1);

/**
 * A random token for one frame: 32 lowercase hex characters.
 * @returns {string}
 */
export const newToken = () => {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

/**
 * Whether carlos offers this method at all.
 * @param {string} method
 * @returns {boolean}
 */
export const isMethod = (method) => Object.prototype.hasOwnProperty.call(CAPABILITIES, method);

/**
 * The capability a method needs; null when it needs none or is unknown.
 * @param {string} method
 * @returns {string | null}
 */
export const capabilityOf = (method) => (isMethod(method) ? CAPABILITIES[method] : null);

/**
 * A `@lightstart/rpc` frame from the app, or null when it is not one: an object with a string
 * `kind`, and the id and name a request needs, the signal a hello names or the event an event
 * names.
 * @param {unknown} value
 * @returns {Record<string, unknown> | null}
 */
export const readRpcFrame = (value) => {
  if (typeof value !== "object" || value === null) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  const kind = record.kind;
  if (typeof kind !== "string") return null;
  if (kind === "request" && (typeof record.id !== "string" || typeof record.name !== "string")) return null;
  if (kind === "hello" && typeof record.signal !== "string") return null;
  if (kind === "event" && typeof record.event !== "string") return null;
  return record;
};

/**
 * The rpc frame a token-prefixed console line carries, or null when the line is not this frame's or
 * is not a frame.
 * @param {string} token
 * @param {unknown} message
 * @returns {Record<string, unknown> | null}
 */
export const readChannelFrame = (token, message) => {
  if (typeof token !== "string" || token.length === 0) return null;
  if (typeof message !== "string" || !message.startsWith(token)) return null;
  let data;
  try {
    data = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  return readRpcFrame(data);
};

/**
 * Whether the method belongs to the lock screen's API.
 * @param {string} method
 * @returns {boolean}
 */
export const isLockMethod = (method) => method.startsWith("lock.");

/**
 * Whether the method belongs to a home's API.
 * @param {string} method
 * @returns {boolean}
 */
export const isHomeMethod = (method) => method.startsWith("home.");

/**
 * Whether the method belongs to a keyboard's API.
 * @param {string} method
 * @returns {boolean}
 */
export const isKeyboardMethod = (method) => method.startsWith("keyboard.");

/** The keys a keyboard may press (version 1 of its contract): the rest is text, `keyboard.type`. */
export const KEYBOARD_KEYS = Object.freeze(["Backspace", "Enter", "ArrowLeft", "ArrowRight"]);
/** The most text one `keyboard.type` carries: a key, a word, an emoji's sequence. */
export const MAX_TYPED = 64;

/**
 * Why the app may not call this method, or null when it may: carlos must offer it, the method must
 * belong to a level the app names, a lockscreen may use only the lock's methods and its info, a
 * home only the home's, a keyboard only the keyboard's, and every other app none of them. A
 * capability is not checked here: the broker decides those, and may ask the person.
 * @param {{ name: string, kind?: string, api?: number }} app
 * @param {string} method
 * @param {Readonly<Record<string, number>>} [levels]
 * @returns {string | null}
 */
export const refusal = (app, method, levels = METHOD_LEVELS) => {
  if (!isMethod(method)) return "carlos does not offer " + method;
  if (levelOf(method, levels) > apiOf(app)) return app.name + " must name api " + String(levelOf(method, levels)) + " to use " + method;
  if (app.kind === "lockscreen")
    return method === "app.info" || isLockMethod(method) ? null : app.name + " may only use the lock screen's methods";
  if (app.kind === "home")
    return method === "app.info" || isHomeMethod(method) ? null : app.name + " may only use the home's methods";
  if (app.kind === "keyboard")
    return method === "app.info" || isKeyboardMethod(method) ? null : app.name + " may only use the keyboard's methods";
  if (isLockMethod(method)) return app.name + " is not a lock screen";
  if (isHomeMethod(method)) return app.name + " is not a home";
  if (isKeyboardMethod(method)) return app.name + " is not a keyboard";
  return null;
};

/**
 * A notify call's one argument, checked: a title of 1 to 120 characters and a body of at most 300.
 * @param {unknown[]} args
 * @returns {{ value: NotifyInput } | { error: string }}
 */
export const readNotify = (args) => {
  if (args.length !== 1) return { error: "notify takes one object" };
  const input = args[0];
  if (typeof input !== "object" || input === null) return { error: "notify takes one object" };
  const record = /** @type {Record<string, unknown>} */ (input);
  if (typeof record.title !== "string") return { error: "notify needs a title" };
  if (record.title.length > MAX_TITLE) return { error: "the title is longer than " + String(MAX_TITLE) + " characters" };
  const title = record.title.trim();
  if (title.length === 0) return { error: "notify needs a title" };
  const body = record.body === undefined ? "" : record.body;
  if (typeof body !== "string") return { error: "notify's body must be text" };
  if (body.length > MAX_BODY) return { error: "the body is longer than " + String(MAX_BODY) + " characters" };
  return { value: { title, body } };
};

/** The app id pattern `apps.open` and `home.open` take. */
const APP_ID = /^[a-z0-9-]{1,40}$/;
/** A route inside an opened app's origin: a path, with an optional query and hash, never an address. */
const ROUTE = /^\/(?!\/)/;

/**
 * Why the method's arguments are wrong, or null when they are right. Methods other than notify,
 * home.open, apps.open and the keyboard's take none.
 * @param {string} method
 * @param {unknown[]} args
 * @returns {string | null}
 */
export const argumentError = (method, args) => {
  if (method === "notify") {
    const read = readNotify(args);
    return "error" in read ? read.error : null;
  }
  if (method === "home.open")
    return args.length === 1 && typeof args[0] === "string" && APP_ID.test(args[0]) ? null : "home.open takes an app's id";
  if (method === "apps.open") {
    if ((args.length !== 1 && args.length !== 2) || typeof args[0] !== "string" || !APP_ID.test(args[0])) return "apps.open takes an app's id and an optional route";
    if (args.length === 1) return null;
    const route = args[1];
    if (typeof route !== "string" || route.length > MAX_ROUTE || !ROUTE.test(route)) return "apps.open's route is a path of at most " + String(MAX_ROUTE) + " characters";
    return null;
  }
  if (method === "keyboard.type")
    return args.length === 1 && typeof args[0] === "string" && args[0].length > 0 && args[0].length <= MAX_TYPED ? null : "keyboard.type takes text of 1 to " + String(MAX_TYPED) + " characters";
  if (method === "keyboard.key")
    return args.length === 1 && typeof args[0] === "string" && KEYBOARD_KEYS.includes(args[0]) ? null : "keyboard.key takes one of " + KEYBOARD_KEYS.join(", ");
  if (method === "keyboard.height")
    return args.length === 1 && typeof args[0] === "number" && Number.isFinite(args[0]) && args[0] >= 0 && args[0] <= 1000 ? null : "keyboard.height takes its height in pixels, 0 to 1000";
  return args.length === 0 ? null : method + " takes no arguments";
};

/**
 * Code that dispatches one JSON-string CustomEvent in the frame's isolated world.
 * @param {string} name
 * @param {string} detail
 * @returns {string}
 */
export const wireCode = (name, detail) =>
  "window.dispatchEvent(new CustomEvent(" + JSON.stringify(name) + ",{detail:" + JSON.stringify(detail) + "}))";

/**
 * An rpc frame to the app, as `executeScript` code.
 * @param {unknown} frame
 * @returns {string}
 */
export const messageCode = (frame) => wireCode(MESSAGE_EVENT, JSON.stringify(frame));
