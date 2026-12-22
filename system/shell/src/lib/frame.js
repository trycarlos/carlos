/**
 * @file What the Browser and an installed app do with a web frame: a permission request answered
 * (a download allowed, the rest denied), a new-window request read, an installed app's adapter
 * written as content scripts, and the script by which a frame says a field took the focus. What the page itself answers is in attach/frame.js.
 */
/** @import { AdapterCode } from "../../../backend/contract.ts" */
import { descriptorsFor } from "../attach/frame-layers.js";
import { adapter as adapterLayer } from "./layers/adapter.js";
import { fields as fieldsLayer } from "./layers/fields.js";
import { accessRelay as accessRelayLayer, ACCESS_STOP, ACCESS_WANT } from "./layers/access.js";

export { linkScript } from "./layers/links.js";
export { fieldScript } from "./layers/fields.js";
export { accessScript } from "./layers/access.js";

/** @typedef {import("../attach/frame-handle.js").FrameElement} FrameElement */

export const FRAME_READY = "__carlos_frame_ready__";

/**
 * What a frame's console line says about a scheme link it stopped; null when the line is not the
 * frame's token's.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ link: string } | null}
 */
export const schemeLine = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  let value;
  try {
    value = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const link = /** @type {Record<string, unknown>} */ (value).link;
  if (typeof link !== "string" || link.length === 0 || link.length > 4096) return null;
  return { link };
};

/**
 * A URL's origin, or "" when it does not parse.
 * @param {string} url
 * @returns {string}
 */
export const originOfUrl = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};

/**
 * A frame's permission request: a download is allowed, media when the broker allowed that frame
 * recently, everything else denied, and it is logged.
 * @param {Event} event
 * @param {(level: string, text: string) => void} log
 * @param {() => boolean} [allowMedia]
 */
export const handlePermission = (event, log, allowMedia = () => false) => {
  const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
  const nested = typeof ev.permissionRequest === "object" && ev.permissionRequest !== null ? /** @type {Record<string, unknown>} */ (ev.permissionRequest) : {};
  const permission = typeof ev.permission === "string" ? ev.permission : typeof nested.permission === "string" ? nested.permission : "";
  const raw = ev.request ?? nested.request;
  const request = typeof raw === "object" && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : null;
  const url = request !== null && typeof request.url === "string" ? request.url : typeof ev.url === "string" ? ev.url : "";
  const wanted = permission === "download" || (permission === "media" && allowMedia());
  if (wanted && request !== null && typeof request.allow === "function")
    try {
      /** @type {() => void} */ (request.allow)();
      log("info", "permission allowed " + permission + " " + url);
      return;
    } catch (error) {
      log("warn", "could not allow " + permission + ": " + String(error));
    }
  try {
    if (request !== null && typeof request.deny === "function") /** @type {() => void} */ (request.deny)();
    else if (request !== null && typeof request.cancel === "function") /** @type {() => void} */ (request.cancel)();
    else if (typeof ev.preventDefault === "function") /** @type {() => void} */ (ev.preventDefault)();
  } catch (error) {
    log("warn", "could not deny " + permission + ": " + String(error));
  }
  log("info", "permission denied " + permission + " " + url);
};

/**
 * A frame's new-window request: where it wants to go and, when the frame can take it, its attach.
 * @param {Event} event
 * @returns {{ url: string, attach: ((frame: Element) => unknown) | null }}
 */
export const newWindowRequest = (event) => {
  const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
  const popup = typeof ev.window === "object" && ev.window !== null ? /** @type {Record<string, unknown>} */ (ev.window) : null;
  const url = popup !== null && typeof popup.targetUrl === "string" ? popup.targetUrl : typeof ev.targetUrl === "string" ? ev.targetUrl : "";
  const attach = popup !== null && typeof popup.attach === "function" ? /** @type {(frame: Element) => unknown} */ (popup.attach) : null;
  return { url, attach };
};

/**
 * An installed app's adapter as the content scripts a frame takes, matching its entry's origin.
 * @param {string} entry
 * @param {AdapterCode | null} adapter
 * @returns {unknown[]}
 */
export const adapterScripts = (entry, adapter) => descriptorsFor([adapterLayer], { entry, adapter });

/**
 * Whether a frame has not been sent to a page yet: no `src`, or only the about:blank its identity
 * was given on (attach/identity.js).
 * @param {{ getAttribute: (name: string) => string | null }} frame
 * @returns {boolean}
 */
export const unnavigated = (frame) => {
  const src = frame.getAttribute("src");
  return src === null || src.length === 0 || src === "about:blank";
};

/**
 * `fieldScript` as the content script a controlled frame is given before it navigates.
 * @param {string} token
 * @param {string[]} [urlPatterns]
 * @returns {unknown[]}
 */
export const fieldScripts = (token, urlPatterns = ["http://*/*", "https://*/*"]) => descriptorsFor([fieldsLayer], { token, urlPatterns });

/**
 * Whether a frame's script answer says a field took what was typed (one answer a frame).
 * @param {unknown} answer
 * @returns {boolean}
 */
export const typedInFrame = (answer) => Array.isArray(answer) ? answer.some((one) => one === true) : answer === true;

/**
 * `accessScript` as the content script a controlled frame is given before it navigates.
 * @param {string} token
 * @param {string[]} [urlPatterns]
 * @returns {unknown[]}
 */
export const accessScripts = (token, urlPatterns = ["http://*/*", "https://*/*"]) => descriptorsFor([accessRelayLayer], { token, urlPatterns });

/**
 * What a frame's console line says about its access: an ask (`want`) or a use that ended
 * (`stopped`), with the frame's real origin; null when the line is not the frame's token's or
 * does not follow the shim's protocol.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ origin: string, ask: { id: string, want: string[] } } | { origin: string, stopped: { id: string, permission: string } } | null}
 */
export const accessLine = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  let value;
  try {
    value = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  const origin = record.origin;
  if (typeof origin !== "string" || origin.length === 0 || origin.length > 2048) return null;
  const access = record.access;
  if (typeof access !== "object" || access === null || Array.isArray(access)) return null;
  const detail = /** @type {Record<string, unknown>} */ (access);
  if (JSON.stringify(detail).length > 2000) return null;
  const id = detail.id;
  if (typeof id !== "string" || id.length < 1 || id.length > 64) return null;
  const want = detail.want;
  const stopped = detail.stopped;
  if (Array.isArray(want) && stopped === undefined) {
    if (want.length === 0) return null;
    /** @type {string[]} */
    const list = [];
    for (const item of want) {
      if (typeof item !== "string" || !ACCESS_WANT.includes(item) || list.includes(item)) return null;
      list.push(item);
    }
    return { origin, ask: { id, want: list } };
  }
  if (typeof stopped === "string" && want === undefined) {
    if (!ACCESS_STOP.includes(stopped)) return null;
    return { origin, stopped: { id, permission: stopped } };
  }
  return null;
};

/**
 * The code that answers a frame's access ask with `carlos-access-answer`.
 * @param {string} id
 * @param {boolean} allowed
 * @returns {string}
 */
export const answerCode = (id, allowed) =>
  `(() => { window.dispatchEvent(new CustomEvent("carlos-access-answer", { detail: JSON.stringify({ id: ${JSON.stringify(id)}, allowed: ${allowed === true ? "true" : "false"} }) })); })();`;

/**
 * What a frame's console line says about its fields: a field took the focus (with its attributes)
 * or one lost it; null when the line is not the frame's token's.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ edit: boolean, field: import("./keyboard.js").FieldAttrs | null, origin: string, role: import("./passwords.js").LoginRole } | null}
 */
export const fieldEdit = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  try {
    const value = JSON.parse(message.slice(token.length));
    if (typeof value !== "object" || value === null || typeof value.edit !== "boolean") return null;
    const field = typeof value.field === "object" && value.field !== null ? value.field : null;
    const origin = typeof value.origin === "string" && value.origin.length <= 2048 ? value.origin : "";
    const roles = ["password", "new-password", "username"];
    const role = typeof value.role === "string" && roles.includes(value.role) ? value.role : "";
    return { edit: value.edit, field, origin, role };
  } catch {
    return null;
  }
};

/**
 * What a frame's console line says about a login it sent: its origin and the username and password
 * the form held, with none of it logged; null when the line is not the frame's token's or malformed.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ origin: string, login: { username: string, password: string } } | null}
 */
export const sentLogin = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  try {
    const value = JSON.parse(message.slice(token.length));
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const origin = value.origin;
    const login = value.login;
    if (typeof origin !== "string" || origin.length === 0 || origin.length > 2048) return null;
    if (typeof login !== "object" || login === null || Array.isArray(login)) return null;
    const username = login.username;
    const password = login.password;
    if (typeof username !== "string" || username.length > 512) return null;
    if (typeof password !== "string" || password.length === 0 || password.length > 4096) return null;
    return { origin, login: { username, password } };
  } catch {
    return null;
  }
};
