/**
 * @file The one helper that writes a frame element's marker into its main document, shared by the
 * identity step before navigation and the load marker.
 */
import { TAG_CODE, tagOf } from "../lib/frame-tag.js";
import { frameHandle } from "./frame-handle.js";

/** @import { FrameElement } from "../lib/frame.js" */

/**
 * Writes the frame element's marker into its main document now, when the frame can run scripts;
 * returns what the run returned, or undefined when it cannot.
 * @param {FrameElement} frame
 * @returns {unknown}
 */
export const writeFrameTag = (frame) => {
  const handle = frameHandle(frame);
  if (!handle.canRun()) return undefined;
  return handle.run(TAG_CODE(tagOf(frame)));
};
