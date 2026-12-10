/**
 * @file Attaching a Light app's controlled frame to the host API: the frame gets a token and a
 * content script before it navigates, then its origin as `src`. The app's window and the lock
 * screen's host both use this one path.
 */
import { noMenuScripts } from "../attach/frame.js";
import { resetZoom } from "./frame.js";
import host from "../controllers/host-api.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { FrameElement } from "./frame.js" */

/**
 * @param {FrameElement} frame
 * @param {Installed} record
 * @param {string} origin
 * @param {WeakSet<Element>} attached
 * @param {(level: string, text: string) => void} log
 * @param {unknown[]} [extra] more content scripts, given before it navigates too
 * @param {boolean} [resumed] the window was asleep and this frame is its waking
 * @param {boolean} [preview] the frame plays a game's preview: it changes nothing
 * @returns {Promise<void>}
 */
export const attachLightFrame = async (frame, record, origin, attached, log, extra = [], resumed = false, preview = false) => {
  if (attached.has(frame)) return;
  attached.add(frame);
  const session = host.open(record, frame, origin, undefined, resumed, preview);
  const scripts = [...session.scripts, ...extra, ...noMenuScripts()];
  if (typeof frame.addContentScripts === "function" && scripts.length > 0)
    try {
      await Promise.resolve(frame.addContentScripts(scripts));
    } catch (error) {
      log("warn", "could not install the host API: " + String(error));
    }
  if (frame.isConnected && !frame.hasAttribute("src")) frame.setAttribute("src", origin);
  resetZoom(frame);
};
