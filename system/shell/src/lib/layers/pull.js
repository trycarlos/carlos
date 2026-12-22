/**
 * @file The page script behind the Browser's pull to refresh. It runs in the top frame at document
 * start, watches a single touch that starts at the top of an unzoomed page, holds the page's own
 * scrolling only while it is a downward pull, and reports the raw distance, its release and its
 * cancels through the tab's token. The shell draws the indicator and decides what a release means.
 */
import { pullStep } from "../pull.js";

/** Elements that pan or act on their own, or hold a map, never start a pull. @type {string} */
const STOP = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), canvas, video, iframe, [role="slider"], .gm-style, .leaflet-container, .mapboxgl-map, .maplibregl-map, [data-map], img[usemap]';

/**
 * The pull listener as content-script code for a tab's token: a page with its own overscroll
 * behaviour, a zoomed visual viewport, a scrolled document, a stopped touch target or a nested
 * scroller that is not at its top never arms it. Reports are one console line each, at most one
 * per animation frame while pulling, so a still page costs nothing.
 * @param {string} token
 * @returns {string}
 */
export const pullScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const decide = ${pullStep.toString()};
  const STOP = ${JSON.stringify(STOP)};
  const start = { armed: false, startX: 0, startY: 0 };
  let state = start;
  let distance = 0;
  let frame = 0;

  const report = (value) => console.log(token + JSON.stringify(value));

  const atTop = () => {
    const root = document.scrollingElement || document.documentElement;
    if (root instanceof Element && root.scrollTop > 0) return false;
    if (typeof window.scrollY === "number" && window.scrollY > 0) return false;
    const view = window.visualViewport;
    if (view !== null && (Math.abs(view.scale - 1) > 0.01 || view.offsetTop !== 0)) return false;
    return true;
  };

  const ownOverscroll = () => {
    for (const node of [document.documentElement, document.body]) {
      if (!(node instanceof Element)) continue;
      const value = getComputedStyle(node).overscrollBehaviorY;
      if (value === "contain" || value === "none") return true;
    }
    return false;
  };

  const nestedScroll = (target) => {
    let node = target instanceof Element ? target : null;
    while (node !== null && node !== document.body && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if ((style.overflowY === "auto" || style.overflowY === "scroll") && node.scrollHeight > node.clientHeight && node.scrollTop > 0) return true;
      node = node.parentElement;
    }
    return false;
  };

  const canArm = (target) => {
    if (!(target instanceof Element)) return false;
    if (!atTop() || ownOverscroll()) return false;
    if (target.closest(STOP) !== null) return false;
    if (nestedScroll(target)) return false;
    return true;
  };

  const cancel = () => {
    if (frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    state = start;
    report({ pull: "cancel" });
  };

  addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
      if (state.armed) cancel();
      return;
    }
    const touch = event.touches[0];
    state = decide(state, { type: "start", touches: 1, canArm: canArm(event.target), x: touch.clientX, y: touch.clientY }).state;
  }, { capture: true, passive: true });

  addEventListener("touchmove", (event) => {
    if (!state.armed) return;
    if (event.touches.length !== 1) {
      cancel();
      return;
    }
    const touch = event.touches[0];
    const next = decide(state, { type: "move", touches: 1, x: touch.clientX, y: touch.clientY });
    state = next.state;
    if (next.action === null) return;
    if (next.action.type === "cancel") {
      cancel();
      return;
    }
    if (next.action.type !== "pull") return;
    if (event.cancelable) event.preventDefault();
    distance = next.action.distance;
    if (frame === 0) frame = requestAnimationFrame(() => {
      frame = 0;
      report({ pull: distance });
    });
  }, { capture: true, passive: false });

  const end = (cancelled) => {
    if (!state.armed) return;
    const action = decide(state, { type: cancelled ? "cancel" : "end", touches: 0 }).action;
    state = start;
    if (frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    if (action !== null) report({ pull: action.type === "release" ? "release" : "cancel" });
  };

  addEventListener("touchend", () => end(false), { capture: true, passive: true });
  addEventListener("touchcancel", () => end(true), { capture: true, passive: true });
})();`;

/** @type {import("./index.js").Layer} */
export const pull = {
  name: "pull",
  descriptorName: "carlos-pull",
  world: "isolated",
  runAt: "document-start",
  allFrames: false,
  matchAboutBlank: true,
  kinds: ["tab", "private"],
  replaces: [],
  wraps: [],
  listens: ["touchstart", "touchmove", "touchend", "touchcancel"],
  answers: "console line",
  urlPatterns: () => ["http://*/*", "https://*/*"],
  source: ({ token }) => pullScript(token ?? ""),
};
