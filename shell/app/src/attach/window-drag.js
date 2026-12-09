/**
 * @file A window's drag and resize, attached to a frame the windows view draws. The title bar
 * drags the window, from every edge and corner a handle resizes it (the pointer is captured, so a
 * fast drag does not leave the bar), a drag near an edge previews a snap and takes it on release,
 * and dragging a snapped or maximised window away restores it under the pointer. Every move reports
 * the new rectangle to `onPlace`, which the view writes into the windows controller, and the
 * returned function takes the listeners away. Double-click to maximise is attached only when
 * `onMaximize` is given, so a view that already handles it does not get two toggles.
 */

import { dragPlace, resizeRect } from "../lib/desktop.js";

/**
 * @typedef {"l" | "t" | "r" | "b" | "tl" | "tr" | "bl" | "br"} Edge
 * @typedef {"left" | "right" | "top" | null} SnapTarget
 * @typedef {{
 *   area?: () => { width: number, height: number },
 *   min?: () => { width: number, height: number },
 *   isMaximized?: () => boolean,
 *   onPlace: (rect: { x?: number, y?: number, width?: number, height?: number }) => void,
 *   onMaximize?: () => void,
 *   onGrab?: (pointer: { x: number, y: number }) => { x: number, y: number, width: number, height: number } | null,
 *   snap?: (pointer: { x: number, y: number }, rect: { x: number, y: number, width: number, height: number }) => SnapTarget,
 *   onSnapPreview?: (target: SnapTarget) => void,
 *   onSnap?: (target: "left" | "right" | "top") => void,
 * }} DragOptions
 */

/** @param {EventTarget | null} target */
const isControl = (target) =>
  target instanceof Element && target.closest(".caption, .tab, .tab-close, button, input") !== null;

/** @type {Array<[string, Edge]>} */
const EDGES = [
  ["rz-l", "l"],
  ["rz-t", "t"],
  ["rz-r", "r"],
  ["rz-b", "b"],
  ["rz-tl", "tl"],
  ["rz-tr", "tr"],
  ["rz-bl", "bl"],
  ["rz-br", "br"],
];

/**
 * Wires a window frame's title bar and resize handles; answers the function that unwires them.
 * @param {HTMLElement} frame
 * @param {DragOptions} options
 * @returns {() => void}
 */
export const attachWindowDrag = (frame, options) => {
  const bar = /** @type {HTMLElement | null} */ (frame.querySelector(".titlebar"));

  /** @returns {{ width: number, height: number }} */
  const area = () => {
    if (options.area !== undefined) return options.area();
    const root = frame.parentElement;
    return { width: root === null ? frame.clientWidth : root.clientWidth, height: root === null ? frame.clientHeight : root.clientHeight };
  };

  /** @type {(() => void) | null} */
  let active = null;
  /** @type {Array<() => void>} */
  const attached = [];

  /**
   * @param {HTMLElement} target
   * @param {string} type
   * @param {EventListener} fn
   */
  const listen = (target, type, fn) => {
    target.addEventListener(type, fn);
    attached.push(() => target.removeEventListener(type, fn));
  };

  /**
   * @param {HTMLElement} target
   * @param {PointerEvent} event
   * @param {(move: PointerEvent) => void} move
   * @param {() => void} [end]
   */
  const track = (target, event, move, end) => {
    const id = event.pointerId;
    target.setPointerCapture(id);
    document.body.classList.add("dragging");
    /** @param {Event} upEvent */
    const up = (upEvent) => {
      if (!(upEvent instanceof PointerEvent) || upEvent.pointerId !== id) return;
      end?.();
      stop();
    };
    /** @param {Event} moveEvent */
    const moved = (moveEvent) => {
      if (!(moveEvent instanceof PointerEvent) || moveEvent.pointerId !== id) return;
      move(moveEvent);
    };
    const stop = () => {
      target.removeEventListener("pointermove", moved);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
      document.body.classList.remove("dragging");
      active = null;
    };
    target.addEventListener("pointermove", moved);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
    active = stop;
  };

  /** @param {PointerEvent} event */
  const drag = (event) => {
    if (event.button !== 0 || isControl(event.target)) return;
    let startX = event.clientX;
    let startY = event.clientY;
    /** @type {{ x: number, y: number, width: number, height: number }} */
    let start = { x: frame.offsetLeft, y: frame.offsetTop, width: frame.offsetWidth, height: frame.offsetHeight };
    let grabbed = false;
    const size = area();
    const target = /** @type {HTMLElement} */ (event.currentTarget);
    /** @type {SnapTarget} */
    let pending = null;
    track(target, event, (move) => {
      if (!grabbed) {
        grabbed = true;
        const restored = options.onGrab?.({ x: move.clientX, y: move.clientY }) ?? null;
        if (restored !== null) {
          start = restored;
          startX = move.clientX;
          startY = move.clientY;
        }
      }
      const pointer = { x: move.clientX, y: move.clientY };
      const place = dragPlace(start, move.clientX - startX, move.clientY - startY, size);
      const next = options.snap?.(pointer, { x: place.x, y: place.y, width: start.width, height: start.height }) ?? null;
      if (next !== pending) {
        pending = next;
        options.onSnapPreview?.(next);
      }
      if (next !== null) return;
      options.onPlace({ x: place.x, y: place.y });
    }, () => {
      const taken = pending;
      pending = null;
      options.onSnapPreview?.(null);
      if (taken !== null && taken !== undefined) options.onSnap?.(taken);
    });
  };

  /**
   * @param {Edge} edge
   * @param {PointerEvent} event
   */
  const resize = (edge, event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const start = { x: frame.offsetLeft, y: frame.offsetTop, width: frame.offsetWidth, height: frame.offsetHeight };
    const size = area();
    const min = options.min?.();
    const target = /** @type {HTMLElement} */ (event.currentTarget);
    track(target, event, (move) => {
      const next = resizeRect(start, move.clientX - startX, move.clientY - startY, edge, size, min);
      options.onPlace(next);
    });
  };

  if (bar !== null) {
    listen(bar, "pointerdown", /** @type {EventListener} */ (drag));
    if (options.onMaximize !== undefined) {
      const maximize = options.onMaximize;
      listen(bar, "dblclick", /** @type {EventListener} */ ((event) => {
        if (event instanceof MouseEvent && isControl(event.target)) return;
        maximize();
      }));
    }
  }
  for (const [name, edge] of EDGES) {
    const handle = /** @type {HTMLElement | null} */ (frame.querySelector("." + name));
    if (handle !== null) listen(handle, "pointerdown", /** @type {EventListener} */ ((event) => resize(edge, /** @type {PointerEvent} */ (event))));
  }

  return () => {
    active?.();
    for (const remove of attached) remove();
    attached.length = 0;
  };
};
