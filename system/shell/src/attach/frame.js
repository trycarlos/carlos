/**
 * @file What the page itself answers about a web frame: whether it has a controlled frame at all,
 * the script it gets on a phone so a long press opens no desktop menu, and the one helper that
 * opens a host session on a frame and its transport, and the frame as the keyboard's target for a
 * field in its page. The frame's data, the permission and window requests and the adapter scripts
 * are in lib/frame.js.
 */
import { env } from "@lightstart/light/env";
import host from "../controllers/host-api.js";
import { MESSAGE_EVENT, REQUEST_EVENT, messageCode } from "../lib/host-api.js";
import { clientCode } from "../lib/layers/host-client.js";
import { noMenu } from "../lib/layers/no-menu.js";
import { addressOf } from "../lib/installed.js";
import { attachLightFrame } from "../lib/light-frame.js";
import { LEAVE_CODE, readCode, typeCode } from "./type.js";
import { descriptorsFor } from "./frame-layers.js";
import { frameHandle } from "./frame-handle.js";
import { writeFrameTag } from "./frame-tag.js";
import { reaches } from "../lib/companion.js";
import { capabilitiesFor } from "../lib/frame-capabilities.js";

/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */
/** @import { FrameCapabilities } from "../lib/frame-capabilities.js" */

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

/** @returns {FrameCapabilities} */
export const frameCapabilities = () => capabilitiesFor(hasControlledFrame());

/**
 * Whether a frame opening now should get the no-menu script: on a phone, unless Settings › About's
 * developer switch keeps the menu (and its Inspect) on.
 * @returns {boolean}
 */
export const noMenuOn = () => typeof document !== "undefined" && document.documentElement.dataset.size === "compact" && document.documentElement.dataset.devmenu !== "on";

/**
 * On a phone, the script every controlled frame gets so a long press opens no desktop menu (the
 * shell's own page does the same, controllers/system.js); none on a larger screen, where the
 * menu is the right click's, nor while Settings › About's developer switch keeps the menu (and
 * its Inspect) on. A frame takes the switch when it next opens. A frame with a token gets the
 * `selection` layer in its place (lib/layers/selection.js, lib/frame-kinds.js).
 * @returns {unknown[]}
 */
export const noMenuScripts = () => descriptorsFor([noMenu], { noMenu: noMenuOn() });

/**
 * The accent a frame's selection handles take: the theme's, or the system blue before it is known.
 * @returns {string}
 */
export const selectionAccent = () =>
  (typeof document !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim() : "") || "#4c8dff";

/**
 * A controlled frame's host-channel sender: code run in its main document, answering nothing.
 * @param {FrameElement} frame
 * @returns {(message: unknown) => void}
 */
export const frameSender = (frame) => {
  const handle = frameHandle(frame);
  return (message) => {
    if (!handle.canRun()) return;
    try {
      Promise.resolve(handle.run(messageCode(message))).catch(() => {});
    } catch {}
  };
};

/** @type {WeakSet<Element>} */
const marked = new WeakSet();

/**
 * Writes the frame element's marker into its main document now, when the frame can run scripts.
 * @param {FrameElement} frame
 * @returns {void}
 */
export const markFrame = (frame) => {
  try {
    Promise.resolve(writeFrameTag(frame)).catch(() => undefined);
  } catch {}
};

/** @param {FrameElement} frame */
const markOnLoad = (frame) => {
  if (marked.has(frame)) return;
  marked.add(frame);
  frameHandle(frame).on("load", () => markFrame(frame));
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
 *   kind?: import("../lib/frame-kinds.js").FrameKind,
 *   fieldToken?: string,
 *   origin?: string,
 *   attached: WeakSet<Element>,
 *   tabs?: WeakSet<Document>,
 *   log?: (level: string, text: string) => void,
 *   urlPatterns?: string[],
 *   filters?: import("../lib/filters.js").Filters,
 *   resumed?: boolean,
 *   preview?: boolean,
 *   token?: string,
 * }} options
 * @returns {Promise<void>}
 */
export const attachFrame = async (frame, record, options) => {
  const log = options.log ?? (() => undefined);
  const handle = frameHandle(frame);
  markOnLoad(frame);
  if (handle.canRun()) {
    await attachLightFrame(frame, record, options.origin ?? "", options.attached, log, {
      kind: options.kind,
      fieldToken: options.fieldToken,
      urlPatterns: options.urlPatterns,
      filters: options.filters,
      resumed: options.resumed ?? false,
      preview: options.preview ?? false,
    });
    return;
  }
  const tabs = options.tabs ?? new WeakSet();
  if (!options.attached.has(frame)) {
    options.attached.add(frame);
    host.open(record, frame, "", (message) => {
      const win = handle.window();
      if (win === null) return;
      win.dispatchEvent(new CustomEvent(MESSAGE_EVENT, { detail: JSON.stringify(message) }));
    }, false, options.preview ?? false);
  }
  let doc = null;
  let win = null;
  try {
    doc = handle.document();
    win = handle.window();
  } catch {
    return;
  }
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
  /** @type {Set<string>} */
  const forwarded = new Set();
  /** @param {KeyboardEvent} event */
  const idOf = (event) => event.code || event.key;
  /** @param {KeyboardEvent} event */
  const shellKey = (event) =>
    event.key === "F11" || event.key === "Meta" || event.key === "Alt" || event.metaKey || (event.altKey && (event.key === "Tab" || event.key === "F4"));
  // On a Mac, Command moves and edits in a text field: the shell hears only that a key was pressed,
  // so Command alone is still told from Command with a key, and the field keeps it.
  /** @param {KeyboardEvent} event */
  const editing = (event) => {
    if (env.os !== "macos" || !event.metaKey || event.key === "Meta") return false;
    const field = /** @type {{ closest?: (selector: string) => unknown } | undefined} */ (event.composedPath()[0]);
    return typeof field?.closest === "function" && field.closest("input, textarea, select, [contenteditable]") !== null;
  };
  /** @param {KeyboardEvent} event */
  const passKey = (event) => {
    if (editing(event)) {
      document.dispatchEvent(new KeyboardEvent(event.type, { key: "Unidentified", bubbles: true }));
      return;
    }
    const copy = new KeyboardEvent(event.type, {
      key: event.key,
      code: event.code,
      location: event.location,
      repeat: event.repeat,
      isComposing: event.isComposing,
      ctrlKey: event.ctrlKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      metaKey: event.metaKey,
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    document.dispatchEvent(copy);
    if (copy.defaultPrevented) event.preventDefault();
  };
  /** @param {KeyboardEvent} event */
  const onKeyDown = (event) => {
    if (!shellKey(event)) return;
    forwarded.add(idOf(event));
    passKey(event);
  };
  /** @param {KeyboardEvent} event */
  const onKeyUp = (event) => {
    const id = idOf(event);
    if (!shellKey(event) && !forwarded.has(id)) return;
    forwarded.delete(id);
    passKey(event);
  };
  win.addEventListener("keydown", onKeyDown, true);
  win.addEventListener("keyup", onKeyUp, true);
  const script = doc.createElement("script");
  script.textContent = clientCode(record.uses);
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
  const handle = frameHandle(frame);
  return handle.canRun() ? handle.run(code, { allFrames: true }) : false;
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
  const handle = frameHandle(frame);
  const able = direction === "back" ? await handle.canGoBack() : await handle.canGoForward();
  if (!able) return false;
  return direction === "back" ? handle.back() : handle.forward();
};

/**
 * The focus given back to the page in a frame. A touch on the shell takes it from that page before
 * any event says so, with the frame still the shell's active element, so the frame is left first
 * for its focus to count; nothing is done while the page has it.
 * @param {HTMLElement} frame
 */
export const focusInto = (frame) => {
  if (document.activeElement === frame) {
    if (!document.hasFocus()) return;
    frame.blur();
  }
  frame.focus();
};

/**
 * A frame element as the keyboard's target for a field in its page: its focus given back, each key
 * typed in its frames (`typeCode`), and its field let go when the keyboard is done with it.
 * @param {FrameElement & HTMLElement} frame
 * @returns {import("../controllers/keyboard.js").KeyTarget}
 */
export const frameTarget = (frame) => ({ focus: () => focusInto(frame), type: (op) => runInFrames(frame, typeCode(op)), read: (max) => runInFrames(frame, readCode(max)), leave: () => runInFrames(frame, LEAVE_CODE) });

/**
 * Refuses, before it leaves, every request of a frame that `allowed` does not answer true for; each
 * host refused is told once. False where the frame has no request interceptor (a tab's iframe).
 * @param {FrameElement} frame
 * @param {(url: string) => boolean} allowed
 * @param {(host: string) => void} refused
 * @returns {boolean}
 */
const confine = (frame, allowed, refused) => {
  const handle = frameHandle(frame);
  if (!handle.canIntercept()) return false;
  /** @type {Set<string>} */
  const told = new Set();
  try {
    handle.intercept({ urlPatterns: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"], blocking: true }, (event) => {
      const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
      const value = ev.request;
      if (typeof value !== "object" || value === null) return;
      const url = /** @type {Record<string, unknown>} */ (value).url;
      if (typeof url !== "string" || allowed(url)) return;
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

/**
 * A component's frame kept to its own origin (ARCHITECTURE.md, "Components", "Trust"): every request to
 * anywhere else, a page's or its parts', a socket's, is refused before it leaves, so a keyboard that
 * sees every character typed, or a lock that sees what waits, has no way to send them out.
 * @param {FrameElement} frame
 * @param {string} origin the package's own origin, "http://<id>.apps.localhost:<port>/"
 * @param {(host: string) => void} refused
 * @returns {boolean}
 */
export const confineToOrigin = (frame, origin, refused) => {
  const own = origin.endsWith("/") ? origin : origin + "/";
  return confine(frame, (url) => url.startsWith(own), refused);
};

/**
 * A companion page's frame kept to the hosts its app's record names, over https and wss only.
 * @param {FrameElement} frame
 * @param {readonly string[]} hosts
 * @param {(host: string) => void} refused
 * @returns {boolean}
 */
export const confineToHosts = (frame, hosts, refused) => confine(frame, (url) => {
  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === "https:" || protocol === "wss:") && reaches(hostname, hosts);
  } catch {
    return false;
  }
}, refused);
