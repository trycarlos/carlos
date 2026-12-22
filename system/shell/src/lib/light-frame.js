/**
 * @file Attaching a Light app's controlled frame to the host API: the frame gets a token and its
 * kind's content scripts before it navigates, then its origin as `src`. The app's window and the lock
 * screen's host both use this one path.
 */
import { frameSender, noMenuOn, selectionAccent } from "../attach/frame.js";
import { addLayers } from "../attach/frame-layers.js";
import { frameHandle } from "../attach/frame-handle.js";
import host from "../controllers/host-api.js";
import { layersFor } from "./frame-kinds.js";

/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "./frame.js" */
/** @import { FrameKind } from "./frame-kinds.js" */

/**
 * @typedef {{
 *   kind?: FrameKind,
 *   fieldToken?: string,
 *   urlPatterns?: string[],
 *   filters?: import("./filters.js").Filters,
 *   resumed?: boolean,
 *   preview?: boolean,
 * }} LightFrameOptions
 */

/**
 * @param {FrameElement} frame
 * @param {Installed} record
 * @param {string} origin
 * @param {WeakSet<Element>} attached
 * @param {(level: string, text: string) => void} log
 * @param {LightFrameOptions} [options]
 * @returns {Promise<void>}
 */
export const attachLightFrame = async (frame, record, origin, attached, log, options = {}) => {
  if (attached.has(frame)) return;
  attached.add(frame);
  const handle = frameHandle(frame);
  const session = host.open(record, frame, origin, frameSender(frame), options.resumed ?? false, options.preview ?? false);
  const kind = options.kind ?? (options.preview === true ? "preview" : "app");
  const context = {
    token: session.token,
    origin,
    uses: Array.isArray(record.uses) ? record.uses : [],
    noMenu: noMenuOn(),
    ...(options.fieldToken !== undefined ? { selectionToken: options.fieldToken, accent: selectionAccent() } : {}),
    ...(options.fieldToken !== undefined ? { fieldToken: options.fieldToken } : {}),
    ...(options.urlPatterns !== undefined ? { urlPatterns: options.urlPatterns } : {}),
    ...(options.filters !== undefined ? { filters: options.filters } : {}),
  };
  try {
    await Promise.resolve(addLayers(handle, layersFor(kind, context), context));
  } catch (error) {
    log("warn", "could not install the host API: " + String(error));
  }
  if (frame.isConnected && !frame.hasAttribute("src")) frame.setAttribute("src", origin);
  handle.resetZoom();
};
