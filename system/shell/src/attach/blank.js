/**
 * @file A controlled frame given an empty document, so it can be marked and prepared (its identity,
 * its scripts) before the page it is for.
 */
import { frameHandle } from "./frame-handle.js";

/** @import { FrameElement } from "../lib/frame.js" */

const SETTLES_MS = 1500;

/**
 * Loads about:blank in a frame that has no address yet, and resolves when it is there.
 * @param {FrameElement} frame
 * @returns {Promise<void>}
 */
export const settleBlank = async (frame) => {
  const hasSrc = typeof frame.getAttribute === "function" && (frame.getAttribute("src") ?? "").length > 0;
  if (hasSrc || typeof frame.setAttribute !== "function") return;
  const handle = frameHandle(frame);
  await new Promise((resolve) => {
    let settled = false;
    /** @type {Array<() => void>} */
    const offs = [];
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      for (const off of offs) off();
      resolve(undefined);
    };
    const timer = setTimeout(finish, SETTLES_MS);
    try {
      offs.push(handle.on("load", finish, { once: true }));
      offs.push(handle.on("abort", finish, { once: true }));
      frame.setAttribute("src", "about:blank");
    } catch {
      finish();
    }
  });
};
