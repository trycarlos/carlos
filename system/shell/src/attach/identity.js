/**
 * @file Giving a controlled frame its site's Chrome identity before it navigates: the frame is
 * marked with the shell's tag, the backend is told which identity its session takes (by that
 * tag), and the frame is ready on about:blank first when it had no document yet. A frame whose
 * identity is already the one its site wants (the machine's own, set by the backend when the frame
 * attaches, or the last one given here) is left alone. The mode and the person's per-site choice
 * are the identity controller's. Light apps are carlOS's own pages and keep the machine's identity.
 */
import identity from "../controllers/identity.js";
import { backend } from "../lib/backend/index.js";
import { tagOf } from "../lib/frame-tag.js";
import { settleBlank } from "./blank.js";
import { frameHandle } from "./frame-handle.js";
import { writeFrameTag } from "./frame-tag.js";

/** @import { FrameElement } from "../lib/frame.js" */

/** The identity each frame was last given here; a frame not in it has the machine's own. @type {WeakMap<object, "mobile" | "desktop">} */
const given = new WeakMap();

/**
 * @param {FrameElement | null} frame
 * @param {string} host
 * @returns {Promise<"mobile" | "desktop">}
 */
export const applyFrameIdentity = async (frame, host) => {
  const all = identity.identities.peek() ?? (await identity.load());
  const mode = identity.modeFor(host);
  if (frame === null || all === null) return mode;
  const handle = frameHandle(frame);
  if (!handle.canRun()) return mode;
  if ((given.get(frame) ?? all.default) === mode) return mode;
  await settleBlank(frame);
  const tag = tagOf(frame);
  try {
    await Promise.resolve(writeFrameTag(frame));
    if (await Promise.resolve(backend().call.setFrameAgent(tag, mode))) given.set(frame, mode);
  } catch {
    // A frame that refuses the marker keeps the machine's default identity; the page still loads.
  }
  return mode;
};
