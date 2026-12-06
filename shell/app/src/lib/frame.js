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
 * `{ "edit": true | false }`, which the shell's frame hears as a console message. It runs in the
 * content scripts' own world, so the page cannot read the token to speak for it.
 * @param {string} token
 * @returns {string}
 */
export const fieldScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const editable = (node) => node instanceof Element && (node.isContentEditable || node.matches("input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=password], input[type=number], input[type=tel], textarea"));
  addEventListener("focusin", (event) => {
    if (editable(event.target)) console.log(token + JSON.stringify({ edit: true }));
  }, true);
  addEventListener("focusout", (event) => {
    if (editable(event.target)) console.log(token + JSON.stringify({ edit: false }));
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && editable(document.activeElement)) console.log(token + JSON.stringify({ edit: true }));
  });
})();`;

/**
 * What carlOS's keyboard does in a frame's focused field, as `executeScript` code run in each of
 * its frames: a key's events (a page that cancels the keydown handles the key itself), then the
 * edit at the caret and the input event, so the text lands whether or not the frame has the focus
 * (a tap on the keyboard takes it, and giving it back by focusing the frame element does not reach
 * the page inside: text sent to the shell's own page then went nowhere after the first key).
 * Enter submits a one-line field's form and breaks the line in a text area or an editable element.
 * The script answers true where a field took it, false where none is focused.
 * @param {{ text: string } | { key: "Backspace" | "Enter" }} op
 * @returns {string}
 */
export const typeCode = (op) => `(() => {
  const op = ${JSON.stringify(op)};
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
  const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
  if (!el || (!field && !el.isContentEditable) || el.readOnly || el.disabled) return false;
  const name = "key" in op ? op.key : op.text;
  const single = "key" in op || [...op.text].length === 1;
  const codes = { Backspace: 8, Enter: 13 };
  const keyEvent = (type) => el.dispatchEvent(new KeyboardEvent(type, { key: name, code: "key" in op ? name : "", keyCode: codes[name] ?? 0, which: codes[name] ?? 0, bubbles: true, cancelable: true, composed: true }));
  if (single && !keyEvent("keydown")) {
    keyEvent("keyup");
    return true;
  }
  if (op.key === "Enter" && el instanceof HTMLInputElement) {
    keyEvent("keypress");
    keyEvent("keyup");
    const form = el.form;
    if (form) {
      if (typeof form.requestSubmit === "function") form.requestSubmit();
      else form.submit();
    }
    return true;
  }
  const text = op.key === "Enter" ? "\\n" : "text" in op ? op.text : "";
  const inputType = op.key === "Backspace" ? "deleteContentBackward" : op.key === "Enter" ? "insertLineBreak" : "insertText";
  const data = op.key === "Backspace" ? null : text;
  const before = el.dispatchEvent(new InputEvent("beforeinput", { inputType, data, bubbles: true, cancelable: true, composed: true }));
  if (before) {
    if (field) {
      let start = null;
      let end = null;
      try {
        start = el.selectionStart;
        end = el.selectionEnd;
      } catch {}
      if (start === null || end === null) {
        el.value = op.key === "Backspace" ? el.value.slice(0, -1) : el.value + text;
      } else if (op.key === "Backspace") {
        if (start === end && start > 0) el.setRangeText("", start - 1, end, "end");
        else if (start !== end) el.setRangeText("", start, end, "end");
      } else el.setRangeText(text, start, end, "end");
    } else {
      const selection = el.ownerDocument.getSelection();
      if (selection && selection.rangeCount > 0) {
        if (op.key === "Backspace" && selection.isCollapsed) selection.modify("extend", "backward", "character");
        const range = selection.getRangeAt(0);
        range.deleteContents();
        if (text.length > 0) {
          const node = el.ownerDocument.createTextNode(text);
          range.insertNode(node);
          range.setStartAfter(node);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    }
    el.dispatchEvent(new InputEvent("input", { inputType, data, bubbles: true, composed: true }));
  }
  if (single) keyEvent("keyup");
  return true;
})()`;

/**
 * Code run in each of a frame element's frames (`executeScript` with allFrames), answering what
 * they returned; false where the element cannot run code.
 * @param {FrameElement} frame
 * @param {string} code
 * @returns {Promise<unknown>}
 */
export const runInFrames = async (frame, code) => {
  const run = frame.executeScript;
  return typeof run === "function" ? run.call(frame, { code, allFrames: true }) : false;
};

/**
 * A frame element as the keyboard's target for a field in its page: its focus given back, and the
 * keys' code run in its frames.
 * @param {FrameElement & HTMLElement} frame
 * @returns {{ focus: () => void, run: (code: string) => Promise<unknown> }}
 */
export const frameTarget = (frame) => ({ focus: () => frame.focus(), run: (code) => runInFrames(frame, code) });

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
 * What a frame's console line says about its fields: true when one took the focus, false when it
 * lost it, null when the line is not the frame's (another token, or not about a field).
 * @param {string} token
 * @param {unknown} message
 * @returns {boolean | null}
 */
export const fieldEdit = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  try {
    const value = JSON.parse(message.slice(token.length));
    return typeof value === "object" && value !== null && typeof value.edit === "boolean" ? value.edit : null;
  } catch {
    return null;
  }
};
