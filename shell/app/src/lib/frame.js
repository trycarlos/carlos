/**
 * @file What the Browser and an installed app do with a web frame: a permission request answered
 * (a download allowed, the rest denied), a new-window request read, an installed app's adapter
 * written as content scripts, and the script by which a frame says a field took the focus. What the page itself answers is in attach/frame.js.
 */
/** @import { AdapterCode } from "../../../contract.ts" */

/**
 * A frame element as the controlled-frame APIs see it.
 * @typedef {Element & {
 *   setZoom?: (zoom: number) => unknown,
 *   reload?: () => void,
 *   addContentScripts?: (scripts: unknown[]) => unknown,
 *   executeScript?: (details: { code: string, allFrames?: boolean }) => unknown,
 *   canGoBack?: () => boolean,
 *   back?: () => unknown,
 *   goBack?: () => unknown,
 *   request?: { createWebRequestInterceptor?: (options: unknown) => { addEventListener: (name: string, fn: (event: unknown) => void) => void } },
 * }} FrameElement
 */

export const FRAME_READY = "__carlos_frame_ready__";

/**
 * A frame's permission request: a download is allowed, everything else denied, and it is logged.
 * @param {Event} event
 * @param {(level: string, text: string) => void} log
 */
export const handlePermission = (event, log) => {
  const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
  const nested = typeof ev.permissionRequest === "object" && ev.permissionRequest !== null ? /** @type {Record<string, unknown>} */ (ev.permissionRequest) : {};
  const permission = typeof ev.permission === "string" ? ev.permission : typeof nested.permission === "string" ? nested.permission : "";
  const raw = ev.request ?? nested.request;
  const request = typeof raw === "object" && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : null;
  const url = request !== null && typeof request.url === "string" ? request.url : typeof ev.url === "string" ? ev.url : "";
  if (permission === "download" && request !== null && typeof request.allow === "function")
    try {
      /** @type {() => void} */ (request.allow)();
      log("info", "permission allowed download " + url);
      return;
    } catch (error) {
      log("warn", "could not allow download: " + String(error));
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
 * An installed app's adapter as the scripts `addContentScripts` takes, matching its entry's origin.
 * @param {string} entry
 * @param {AdapterCode | null} adapter
 * @returns {unknown[]}
 */
export const adapterScripts = (entry, adapter) => {
  if (adapter === null) return [];
  let origin = "";
  try {
    origin = new URL(entry).origin;
  } catch {
    return [];
  }
  const urlPatterns = [origin + "/*"];
  const runAt = adapter.runAt === "document-start" ? "document-start" : "document-idle";
  /** @type {unknown[]} */
  const scripts = [];
  if (adapter.css.length > 0) scripts.push({ name: "carlos-app-adapter-css", css: { code: adapter.css }, urlPatterns, runAt });
  if (adapter.js.length > 0) scripts.push({ name: "carlos-app-adapter-js", js: { code: adapter.js }, urlPatterns, runAt });
  return scripts;
};

/**
 * Keeps a frame at its own size (zoom 1) inside the shell's zoomed page: Chromium remembers a zoom
 * per site, so a frame once given another keeps it across restarts unless told otherwise.
 * @param {FrameElement} frame
 */
export const resetZoom = (frame) => {
  if (typeof frame.setZoom !== "function") return;
  try {
    Promise.resolve(frame.setZoom(1)).catch(() => undefined);
  } catch {}
};

/**
 * The script that tells the shell when a field in a frame takes or loses the focus (and takes it
 * again when the page comes back into view): a console line carrying the frame's token and
 * `{ "edit": true, "field": { its attributes } }` or `{ "edit": false }`, which the shell's frame
 * hears as a console message. It runs in the
 * content scripts' own world, so the page cannot read the token to speak for it.
 * @param {string} token
 * @returns {string}
 */
export const fieldScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const editable = (node) => node instanceof Element && (node.isContentEditable || node.matches("input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=password], input[type=number], input[type=tel], textarea"));
  const attrs = (node) => ({ tag: node.tagName.toLowerCase(), type: node.getAttribute("type") || "", inputmode: node.getAttribute("inputmode") || "", enterkeyhint: node.getAttribute("enterkeyhint") || "", autocapitalize: node.getAttribute("autocapitalize") || "", autocorrect: node.getAttribute("autocorrect") || "", spellcheck: node.getAttribute("spellcheck") || "", multiline: node instanceof HTMLTextAreaElement || node.isContentEditable });
  addEventListener("focusin", (event) => {
    if (editable(event.target)) console.log(token + JSON.stringify({ edit: true, field: attrs(event.target) }));
  }, true);
  addEventListener("focusout", (event) => {
    if (editable(event.target)) console.log(token + JSON.stringify({ edit: false }));
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && editable(document.activeElement)) console.log(token + JSON.stringify({ edit: true, field: attrs(document.activeElement) }));
  });
})();`;

/**
 * Whether a frame's `executeScript` answer says a field took what was typed (one answer a frame).
 * @param {unknown} answer
 * @returns {boolean}
 */
export const typedInFrame = (answer) => Array.isArray(answer) ? answer.some((one) => one === true) : answer === true;

/**
 * `fieldScript` as the content script a controlled frame is given before it navigates.
 * @param {string} token
 * @param {string[]} [urlPatterns]
 * @returns {unknown[]}
 */
export const fieldScripts = (token, urlPatterns = ["http://*/*", "https://*/*"]) => [{
  name: "carlos-fields",
  js: { code: fieldScript(token) },
  urlPatterns,
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
}];

/**
 * What a frame's console line says about its fields: a field took the focus (with its attributes)
 * or one lost it; null when the line is not the frame's token's.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ edit: boolean, field: import("./keyboard.js").FieldAttrs | null } | null}
 */
export const fieldEdit = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  try {
    const value = JSON.parse(message.slice(token.length));
    if (typeof value !== "object" || value === null || typeof value.edit !== "boolean") return null;
    const field = typeof value.field === "object" && value.field !== null ? value.field : null;
    return { edit: value.edit, field };
  } catch {
    return null;
  }
};
