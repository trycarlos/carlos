/**
 * @file The input a game shares: a pointer drag that captures the pointer and only starts after a
 * threshold, a long press that answers once and then forgets the tap, and a focus cursor over a list
 * of named targets that the keyboard walks. Each helper returns the function that unhooks it.
 */

/**
 * Watch `element` for one pointer's drag. `onStart(event)` runs on the press, `onMove(event, drag)`
 * once the pointer has moved past `threshold`, and `onEnd(event, drag)` on the release, where
 * `drag.moved` says whether it was a drag or a tap.
 * @param {HTMLElement} element
 * @param {{ threshold?: number, onStart?: ((event: PointerEvent) => void) | null, onMove?: ((event: PointerEvent, drag: { moved: boolean }) => void) | null, onEnd?: ((event: PointerEvent, drag: { moved: boolean }) => void) | null, onCancel?: ((event: PointerEvent) => void) | null }} [handlers]
 * @returns {() => void}
 */
export const pointerDrag = (element, { threshold = 5, onStart = null, onMove = null, onEnd = null, onCancel = null } = {}) => {
  /** @type {{ pointerId: number, x: number, y: number, moved: boolean } | null} */
  let drag = null;

  /** @param {PointerEvent} event @returns {void} */
  const down = (event) => {
    if (event.button !== 0) return;
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    element.setPointerCapture?.(event.pointerId);
    onStart?.(event);
  };

  /** @param {PointerEvent} event @returns {void} */
  const move = (event) => {
    if (drag === null || event.pointerId !== drag.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < threshold) return;
    drag.moved = true;
    onMove?.(event, drag);
  };

  /** @param {PointerEvent} event @returns {void} */
  const up = (event) => {
    if (drag === null || event.pointerId !== drag.pointerId) return;
    const finished = drag;
    drag = null;
    onEnd?.(event, finished);
  };

  /** @param {PointerEvent} event @returns {void} */
  const cancel = (event) => {
    if (drag === null) return;
    drag = null;
    onCancel?.(event);
  };

  element.addEventListener("pointerdown", down);
  element.addEventListener("pointermove", move);
  element.addEventListener("pointerup", up);
  element.addEventListener("pointercancel", cancel);
  return () => {
    element.removeEventListener("pointerdown", down);
    element.removeEventListener("pointermove", move);
    element.removeEventListener("pointerup", up);
    element.removeEventListener("pointercancel", cancel);
  };
};

/**
 * Watch `element` for a long press: `onLongPress` answers when the pointer has stayed down for
 * `duration` without moving, and the release after it does not also answer `onTap`.
 * @param {HTMLElement} element
 * @param {{ duration?: number, moveLimit?: number, onLongPress?: ((event: PointerEvent) => void) | null, onTap?: ((event: PointerEvent) => void) | null }} [handlers]
 * @returns {() => void}
 */
export const longPress = (element, { duration = 350, moveLimit = 8, onLongPress = null, onTap = null } = {}) => {
  /** @type {{ pointerId: number, x: number, y: number, long: boolean } | null} */
  let press = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let timer = null;

  /** @returns {void} */
  const stop = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  /** @param {PointerEvent} event @returns {void} */
  const down = (event) => {
    stop();
    press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, long: false };
    timer = setTimeout(() => {
      timer = null;
      if (press === null) return;
      press.long = true;
      onLongPress?.(event);
    }, duration);
  };

  /** @param {PointerEvent} event @returns {void} */
  const move = (event) => {
    if (press === null || event.pointerId !== press.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) <= moveLimit) return;
    stop();
    press = null;
  };

  /** @param {PointerEvent} event @returns {void} */
  const up = (event) => {
    if (press === null || event.pointerId !== press.pointerId) return;
    const finished = press;
    press = null;
    stop();
    if (!finished.long) onTap?.(event);
  };

  element.addEventListener("pointerdown", down);
  element.addEventListener("pointermove", move);
  element.addEventListener("pointerup", up);
  element.addEventListener("pointercancel", stop);
  return () => {
    stop();
    element.removeEventListener("pointerdown", down);
    element.removeEventListener("pointermove", move);
    element.removeEventListener("pointerup", up);
    element.removeEventListener("pointercancel", stop);
  };
};

/**
 * A cursor over a list of named targets: `move(delta)` walks it in a ring, `set` puts it on one,
 * `current` answers the name under it. A game draws the focus ring on the target it names.
 * @param {readonly string[]} targets
 * @param {number} [initial]
 */
export const createFocusCursor = (targets, initial = 0) => {
  let index = Math.max(0, Math.min(targets.length - 1, initial));

  return {
    targets,
    /** @returns {string | null} */
    current: () => targets[index] ?? null,
    /** @returns {number} */
    get index() {
      return index;
    },
    /** @param {string} name @returns {void} */
    set: (name) => {
      const next = targets.indexOf(name);
      if (next >= 0) index = next;
    },
    /** @param {number} delta @returns {string | null} */
    move: (delta) => {
      if (targets.length === 0) return null;
      index = (index + delta + targets.length) % targets.length;
      return targets[index] ?? null;
    },
  };
};
