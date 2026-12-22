/**
 * @file The address an installed app's window keeps: where its frame was sent, and the route it
 * was at when the app navigated by itself. A top-level load of its own origin becomes the
 * window's route, so a window that wakes loads where the person left it; a load on another
 * origin keeps no route, and the window wakes at its start address. The last address sent is held
 * per window view, so a route the app's own load produced is not sent back to it.
 */
import windows from "../controllers/windows.js";
import { addressOf, windowId } from "../lib/installed.js";
import { originOfUrl } from "../lib/frame.js";
import { frameRoute } from "./frame.js";
import { findFrame, frameHandle } from "./frame-handle.js";

/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */

/** @type {WeakMap<object, string>} */
const sent = new WeakMap();

/** @param {object} view @returns {string} */
const lastOf = (view) => sent.get(view) ?? "";

/**
 * Whether this window has been at an address before: its frame is a waking, not a fresh open.
 * @param {object} view
 * @returns {boolean}
 */
export const hasAddress = (view) => sent.has(view);

/**
 * The URL of a top-level load, or null for another frame's.
 * @param {Event} event
 * @returns {string | null}
 */
const topLevelUrl = (event) => {
  const detail = /** @type {{ isTopLevel?: unknown, url?: unknown }} */ (/** @type {unknown} */ (event));
  return detail.isTopLevel === true && typeof detail.url === "string" ? detail.url : null;
};

/**
 * Where a window opens its frame: its entry, or its route within the entry's origin.
 * @param {string} entry
 * @param {string | null | undefined} route
 * @returns {string}
 */
export const wakeAddress = (entry, route) => (route === null || route === undefined || route.length === 0 ? entry : addressOf(originOfUrl(entry), route));

/**
 * Follows a window's route in a mounted frame, unless it is already there; a forced follow sends it
 * again even when it is the route last sent.
 * @param {object} view
 * @param {FrameElement} frame
 * @param {string} origin
 * @param {string | null} route
 * @param {boolean} [force]
 */
export const followRoute = (view, frame, origin, route, force = false) => {
  if (force) sent.delete(view);
  sent.set(view, frameRoute(frame, origin, route, lastOf(view)));
};

/**
 * Whether a frame can say it is at an address: its own window's location, when the frame is an
 * iframe on the same origin. A controlled frame cannot be read this way.
 * @param {FrameElement} frame
 * @param {string} address
 * @returns {boolean}
 */
const isAt = (frame, address) => {
  const win = frameHandle(frame).window();
  if (win === null) return false;
  try {
    const at = new URL(address, win.location.href);
    return win.location.pathname + win.location.search === at.pathname + at.search;
  } catch {
    return false;
  }
};

/**
 * Sends a frame back to the root of its origin, keeping the window's route with it. A frame that
 * can read its own address and is already at the root stays put; a controlled frame cannot say, so
 * it is sent again.
 * @param {object} view
 * @param {FrameElement} frame
 * @param {string} origin
 * @param {string} id the window's id
 */
export const homeRoute = (view, frame, origin, id) => {
  const address = addressOf(origin, null);
  const atHome = isAt(frame, address);
  sent.set(view, address);
  windows.setRoute(id, null);
  if (!atHome) frame.setAttribute("src", address);
};

/**
 * Sends an installed app's window back to its first page. A frame that is not mounted, or a
 * window that is asleep, keeps no route instead, so it wakes at the root.
 * @param {{ querySelector: (selectors: string) => Element | null }} view
 * @param {Installed} record
 * @param {string} origin
 */
export const homeWindow = (view, record, origin) => {
  const id = windowId(record.id);
  const frame = findFrame(view);
  if (frame !== null && origin.length > 0) homeRoute(view, frame, origin, id);
  else windows.setRoute(id, null);
};

/**
 * A frame's top-level load: keeps the window's route, none on another origin, and the address the
 * frame is at now, so the route effect does not send it back.
 * @param {object} view
 * @param {Event} event
 * @param {Installed} record
 * @param {string | null} origin the Light app's origin, null for a site
 */
export const commitRoute = (view, event, record, origin) => {
  const url = topLevelUrl(event);
  if (url === null) return;
  const entry = origin ?? record.entry;
  const own = originOfUrl(entry);
  let route = null;
  try {
    const at = new URL(url);
    route = at.origin === own ? at.pathname + at.search : null;
  } catch {}
  sent.set(view, route === null ? entry : addressOf(own, route));
  windows.setRoute(windowId(record.id), route);
};
