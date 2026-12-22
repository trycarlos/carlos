/**
 * @file The interceptor an installed site's or PWA's controlled frame gets so requests to a host
 * on the person's blocklist are cancelled, the same match the Browser uses
 * (`isBlockedHost`, lib/browser.js). Each blocked host is reported once per frame session, never
 * with its URL.
 */
import { hostOf } from "../lib/browser.js";
import { frameHandle } from "./frame-handle.js";

/** @import { FrameElement } from "../lib/frame.js" */

/**
 * @param {FrameElement} frame
 * @param {(host: string, url: string, type: string) => boolean} isBlocked
 * @param {(host: string) => void} blocked
 * @returns {boolean} whether the frame has a request interceptor
 */
export const attachFrameBlocking = (frame, isBlocked, blocked) => {
  const handle = frameHandle(frame);
  if (!handle.canIntercept()) return false;
  /** @type {Set<string>} */
  const told = new Set();
  try {
    handle.intercept({ urlPatterns: ["http://*/*", "https://*/*"], blocking: true }, (event) => {
      const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
      const value = ev.request;
      if (typeof value !== "object" || value === null) return;
      const request = /** @type {Record<string, unknown>} */ (value);
      if (request.type === "main-frame") return;
      const url = typeof request.url === "string" ? request.url : "";
      const type = typeof request.type === "string" ? request.type : "";
      const host = hostOf(url);
      if (host.length === 0 || !isBlocked(host, url, type)) return;
      if (typeof ev.preventDefault === "function") /** @type {() => void} */ (ev.preventDefault)();
      if (told.has(host)) return;
      told.add(host);
      blocked(host);
    });
    return true;
  } catch {
    return false;
  }
};
