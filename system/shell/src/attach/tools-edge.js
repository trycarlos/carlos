/**
 * @file The right-edge swipe over the shell, wired to the tools controller: a primary pointer down
 * in the outer 16 px of the window follows left into the tools pane, updating `tools.pull` as it
 * goes, and opens it when lifted past a third. It stays out of the way while the device is locked or
 * Carlos's face is up, and on an expanded desktop the key opens the docked pane instead.
 */
import tools from "../controllers/tools.js";
import system from "../controllers/system.js";
import lock from "../controllers/lock.js";
import carlos from "../controllers/carlos.js";
import { edgeSwipeStep, idleEdgeSwipe } from "../lib/edge-swipe.js";

/** @typedef {{ blocked?: () => boolean, width?: () => number }} ToolsEdgeOptions */

/**
 * Wires the document's pointer events; answers the function that takes them away.
 * @param {Document} document
 * @param {ToolsEdgeOptions} [options]
 * @returns {() => void}
 */
export const attachToolsEdge = (document, options = {}) => {
  /** @type {import("../lib/edge-swipe.js").EdgeSwipeState} */
  let state = idleEdgeSwipe();
  const isBlocked = () => {
    if (options.blocked !== undefined) return options.blocked();
    if (lock.locked.peek()) return true;
    if (carlos.phase.peek() !== "idle" || carlos.typed.peek()) return true;
    return document.querySelector("carlos-face .face.open") !== null;
  };
  const width = () => (options.width !== undefined ? options.width() : globalThis.innerWidth);

  /** @param {PointerEvent} event */
  const onDown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (system.size.peek() === "expanded") return;
    if (tools.paneOpen.peek()) return;
    if (isBlocked()) return;
    state = edgeSwipeStep(state, { type: "down", x: event.clientX, y: event.clientY, width: width() }).state;
  };
  /** @param {PointerEvent} event */
  const onMove = (event) => {
    if (!event.isPrimary || state.stage === "idle") return;
    const result = edgeSwipeStep(state, { type: "move", x: event.clientX, y: event.clientY });
    state = result.state;
    if (result.action?.type === "pull") tools.pull.value = result.action.progress;
    else if (result.action?.type === "cancel") tools.pull.value = 0;
  };
  /** @param {PointerEvent} event */
  const onUp = (event) => {
    if (!event.isPrimary || state.stage === "idle") return;
    const result = edgeSwipeStep(state, { type: "up", x: event.clientX, y: event.clientY });
    state = result.state;
    if (result.action?.type === "release" && result.action.open) tools.openPane();
    else tools.pull.value = 0;
  };
  /** @param {PointerEvent} event */
  const onCancel = (event) => {
    if (!event.isPrimary || state.stage === "idle") return;
    state = edgeSwipeStep(state, { type: "cancel", x: event.clientX, y: event.clientY }).state;
    tools.pull.value = 0;
  };

  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("pointermove", onMove, true);
  document.addEventListener("pointerup", onUp, true);
  document.addEventListener("pointercancel", onCancel, true);
  return () => {
    if (state.stage !== "idle") tools.pull.value = 0;
    state = idleEdgeSwipe();
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("pointermove", onMove, true);
    document.removeEventListener("pointerup", onUp, true);
    document.removeEventListener("pointercancel", onCancel, true);
  };
};
