/**
 * @file Whether a finger (or the mouse) is down on the page, and work held until the press ends:
 * a field that loses the focus to a tap closes the keyboard only after the tap's click, since
 * closing it moves what sits above it and the click would land where the button no longer is.
 */

/**
 * Watches the page's primary pointer; `later(fn)` runs `fn` once the press is done (after its
 * click), or at once when nothing is pressed.
 * @param {Document} document
 * @returns {{ pressing: () => boolean, later: (fn: () => void) => void, detach: () => void }}
 */
export const watchPresses = (document) => {
  let down = false;
  /** @type {Array<() => void>} */
  let waiting = [];
  /** @param {PointerEvent} event */
  const onDown = (event) => {
    if (event.isPrimary) down = true;
  };
  /** @param {PointerEvent} event */
  const onUp = (event) => {
    if (!event.isPrimary) return;
    down = false;
    const due = waiting;
    waiting = [];
    if (due.length > 0) setTimeout(() => due.forEach((fn) => fn()), 0);
  };
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("pointerup", onUp, true);
  document.addEventListener("pointercancel", onUp, true);
  return {
    pressing: () => down,
    later: (fn) => {
      if (down) waiting.push(fn);
      else fn();
    },
    detach: () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
      waiting = [];
    },
  };
};
