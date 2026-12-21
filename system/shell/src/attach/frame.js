/**
 * @file What the page itself answers about a web frame: whether it has a controlled frame at all,
 * the script it gets on a phone so a long press opens no desktop menu, and the one helper that
 * opens a host session on a frame and its transport, and the frame as the keyboard's target for a
 * field in its page. The frame's data, the permission and window requests and the adapter scripts
 * are in lib/frame.js.
 */
import host from "../controllers/host-api.js";
import { MESSAGE_EVENT, REQUEST_EVENT } from "../lib/host-api.js";
import { CLIENT_CODE } from "../lib/host-scripts.js";
import { addressOf } from "../lib/installed.js";
import { attachLightFrame } from "../lib/light-frame.js";
import { typeCode } from "./type.js";
import { TAG_CODE, tagOf } from "../lib/frame-tag.js";
import { selectionScript } from "../lib/selection-script.js";

/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */

/** @returns {boolean} */
export const hasControlledFrame = () => {
  const globals = /** @type {{ HTMLControlledFrameElement?: unknown }} */ (globalThis);
  if (typeof globals.HTMLControlledFrameElement === "function") return true;
  try {
    return "src" in document.createElement("controlledframe");
  } catch {
    return false;
  }
};

/** Holds back Chromium's desktop menu, which a long press opens on a touch screen, except in text fields (copy and paste). @type {string} */
const NO_MENU_CODE = "document.addEventListener('contextmenu',function(e){var t=e.target;if(t&&t.closest&&t.closest('input,textarea,[contenteditable]:not([contenteditable=\"false\"])'))return;e.preventDefault();},true);";

/**
 * On a phone, the script every controlled frame gets so a long press opens no desktop menu (the
 * shell's own page does the same, controllers/system.js); none on a larger screen, where the
 * menu is the right click's, nor while Settings › About's developer switch keeps the menu (and
 * its Inspect) on. A frame takes the switch when it next opens. With a frame's token the script is
 * the selection script that hands a touch long press's selection to carlOS with the theme's accent
 * and a 22 px handle.
 * @param {string} [token]
 * @returns {unknown[]}
 */
export const noMenuScripts = (token = "") => {
  if (!(typeof document !== "undefined" && document.documentElement.dataset.size === "compact" && document.documentElement.dataset.devmenu !== "on")) return [];
  if (token.length > 0) {
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim() || "#4c8dff";
    return [{ name: "carlos-selection", js: { code: selectionScript(token, { accent, handle: 22 }) }, urlPatterns: ["http://*/*", "https://*/*"], runAt: "document-start", allFrames: true, matchAboutBlank: true }];
  }
  return [{ name: "carlos-no-menu", js: { code: NO_MENU_CODE }, urlPatterns: ["http://*/*", "https://*/*"], runAt: "document-start", allFrames: true, matchAboutBlank: true }];
};


/** @type {WeakSet<Element>} */
const marked = new WeakSet();

/**
 * Writes the frame element's marker into its main document now, when the frame can run scripts.
 * @param {FrameElement} frame
 * @returns {void}
 */
export const markFrame = (frame) => {
  const run = frame.executeScript;
  if (typeof run !== "function") return;
  try {
    Promise.resolve(run.call(frame, { code: TAG_CODE(tagOf(frame)) })).catch(() => undefined);
  } catch {}
};

/** @param {FrameElement} frame */
const markOnLoad = (frame) => {
  if (marked.has(frame)) return;
  marked.add(frame);
  frame.addEventListener("loadstop", () => markFrame(frame));
};

/** @type {WeakSet<Element>} */
const followed = new WeakSet();

/** Tells the host when the frame moves to a new top-level document. @param {FrameElement} frame */
const followNavigation = (frame) => {
  if (followed.has(frame)) return;
  followed.add(frame);
  if (typeof frame.executeScript !== "function") {
    frame.addEventListener("load", () => host.navigated(frame));
    return;
  }
  frame.addEventListener("loadcommit", (event) => {
    if (/** @type {{ isTopLevel?: unknown }} */ (/** @type {unknown} */ (event)).isTopLevel === true) host.navigated(frame);
  });
};

/**
 * Sends a mounted frame to a route inside its origin, unless it is already there; answers the
 * address the frame is now at.
 * @param {FrameElement} frame
 * @param {string} origin
 * @param {string | null} route
 * @param {string} last
 * @returns {string}
 */
export const frameRoute = (frame, origin, route, last) => {
  if (origin.length === 0) return last;
  const address = addressOf(origin, route);
  if (address !== last) frame.setAttribute("src", address);
  return address;
};

/**
 * Opens a host session on a frame and its transport. A controlled frame gets its token, content
 * script and origin before it navigates; a browser tab's iframe gets the client, its listener and a
 * session that posts frames into the page. The same path serves the lock, the home and an app.
 * @param {FrameElement} frame
 * @param {Installed} record
 * @param {{
 *   origin?: string,
 *   attached: WeakSet<Element>,
 *   tabs?: WeakSet<Document>,
 *   log?: (level: string, text: string) => void,
 *   extra?: unknown[],
 *   resumed?: boolean,
 *   preview?: boolean,
 *   token?: string,
 * }} options
 * @returns {Promise<void>}
 */
export const attachFrame = async (frame, record, options) => {
  const log = options.log ?? (() => undefined);
  markOnLoad(frame);
  followNavigation(frame);
  if (typeof frame.executeScript === "function") {
    await attachLightFrame(frame, record, options.origin ?? "", options.attached, log, options.extra ?? [], options.resumed ?? false, options.preview ?? false, options.token ?? "");
    return;
  }
  const tabs = options.tabs ?? new WeakSet();
  if (!options.attached.has(frame)) {
    options.attached.add(frame);
    host.open(record, frame, "", (message) => {
      const win = /** @type {HTMLIFrameElement} */ (frame).contentWindow;
      if (win === null) return;
      win.dispatchEvent(new CustomEvent(MESSAGE_EVENT, { detail: JSON.stringify(message) }));
    }, false, options.preview ?? false);
  }
  const tab = /** @type {HTMLIFrameElement} */ (frame);
  const doc = tab.contentDocument;
  const win = tab.contentWindow;
  if (doc === null || win === null || tabs.has(doc)) return;
  tabs.add(doc);
  win.addEventListener(REQUEST_EVENT, (event) => {
    const detail = /** @type {CustomEvent} */ (event).detail;
    if (typeof detail !== "string") return;
    let data;
    try {
      data = JSON.parse(detail);
    } catch {
      return;
    }
    host.receive(record.id, data);
  }, true);
  const script = doc.createElement("script");
  script.textContent = CLIENT_CODE;
  (doc.head ?? doc.documentElement).append(script);
  script.remove();
};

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
 * One step back or forward in a frame's own history, which holds a page's in-page moves (a site
 * that changes its address without loading a page) as well as its loads. A controlled frame answers
 * `canGoBack` with a promise, so it is awaited; answers whether the frame went.
 * @param {FrameElement} frame
 * @param {"back" | "forward"} direction
 * @returns {Promise<boolean>}
 */
export const frameGo = async (frame, direction) => {
  const can = direction === "back" ? frame.canGoBack : frame.canGoForward;
  let able = false;
  try {
    able = typeof can === "function" ? (await can.call(frame)) === true : false;
  } catch {
    able = false;
  }
  if (!able) return false;
  const go = direction === "back" ? frame.back ?? frame.goBack : frame.forward;
  if (typeof go !== "function") return false;
  try {
    await go.call(frame);
  } catch {
    return false;
  }
  return true;
};

/**
 * A frame element as the keyboard's target for a field in its page: its focus given back, and each
 * key typed in its frames (`typeCode`).
 * @param {FrameElement & HTMLElement} frame
 * @returns {import("../controllers/keyboard.js").KeyTarget}
 */
export const frameTarget = (frame) => ({ focus: () => frame.focus(), type: (op) => runInFrames(frame, typeCode(op)) });

/**
 * A component's frame kept to its own origin (ARCHITECTURE.md, "Components", "Trust"): every request to
 * anywhere else, a page's or its parts', a socket's, is refused before it leaves, so a keyboard that
 * sees every character typed, or a lock that sees what waits, has no way to send them out. Each host
 * refused is logged once. False where the frame has no request interceptor (a tab's iframe).
 * @param {FrameElement} frame
 * @param {string} origin the package's own origin, "http://<id>.apps.localhost:<port>/"
 * @param {(host: string) => void} refused
 * @returns {boolean}
 */
export const confineToOrigin = (frame, origin, refused) => {
  const request = frame.request;
  if (request === undefined || typeof request.createWebRequestInterceptor !== "function") return false;
  const own = origin.endsWith("/") ? origin : origin + "/";
  /** @type {Set<string>} */
  const told = new Set();
  try {
    const interceptor = request.createWebRequestInterceptor({ urlPatterns: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"], blocking: true });
    interceptor.addEventListener("beforerequest", (event) => {
      const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
      const value = ev.request;
      if (typeof value !== "object" || value === null) return;
      const url = /** @type {Record<string, unknown>} */ (value).url;
      if (typeof url !== "string" || url.startsWith(own)) return;
      if (typeof ev.preventDefault === "function") /** @type {() => void} */ (ev.preventDefault)();
      let host = url;
      try {
        host = new URL(url).host;
      } catch {}
      if (told.has(host)) return;
      told.add(host);
      refused(host);
    });
    return true;
  } catch {
    return false;
  }
};
