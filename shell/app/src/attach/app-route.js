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

/** @import { Installed } from "../../../contract.ts" */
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
 * Follows a window's route in a mounted frame, unless it is already there.
 * @param {object} view
 * @param {FrameElement} frame
 * @param {string} origin
 * @param {string | null} route
 */
export const followRoute = (view, frame, origin, route) => {
  sent.set(view, frameRoute(frame, origin, route, lastOf(view)));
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
