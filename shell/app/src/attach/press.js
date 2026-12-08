/**
 * @file Whether a tap is under way on the page, and work held until it is done: a field that loses
 * the focus to a tap closes the keyboard only after the tap's click, since closing it moves what
 * sits above it and the click would land where the button no longer is. On a touch screen the
 * focus moves at the tap's mouse down, which comes after the finger lifts, and the click after
 * that, so a tap lasts from the finger's down to its click.
 */

/** How long after a press ends its click may still come. */
const CLICK_MS = 400;
/** How long after the click the held work waits, so what the click opened (the PIN sheet's next
 * step, which focuses its own field) takes the focus first and the keyboard stays up. */
const SETTLE_MS = 100;

/**
 * Watches the page's primary pointer; `later(fn)` runs `fn` once the tap is done (after its click,
 * or CLICK_MS after the finger lifts when no click comes), or at once when none is under way.
 * @param {Document} document
 * @returns {{ pressing: () => boolean, later: (fn: () => void) => void, detach: () => void }}
 */
export const watchPresses = (document) => {
  let tapping = false;
  /** @type {Array<() => void>} */
  let waiting = [];
  /** @type {ReturnType<typeof setTimeout> | null} */
  let fallback = null;
  const clear = () => {
    if (fallback !== null) clearTimeout(fallback);
    fallback = null;
  };
  const done = () => {
    clear();
    tapping = false;
    const due = waiting;
    waiting = [];
    if (due.length > 0) setTimeout(() => due.forEach((fn) => fn()), SETTLE_MS);
  };
  /** @param {PointerEvent} event */
  const onDown = (event) => {
    if (!event.isPrimary) return;
    clear();
    tapping = true;
  };
  /** @param {PointerEvent} event */
  const onUp = (event) => {
    if (!event.isPrimary) return;
    clear();
    fallback = setTimeout(done, event.type === "pointercancel" ? 0 : CLICK_MS);
  };
  const onClick = () => {
    if (tapping) done();
  };
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("pointerup", onUp, true);
  document.addEventListener("pointercancel", onUp, true);
  document.addEventListener("click", onClick, true);
  return {
    pressing: () => tapping,
    later: (fn) => {
      if (tapping) waiting.push(fn);
      else fn();
    },
    detach: () => {
      clear();
      waiting = [];
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
      document.removeEventListener("click", onClick, true);
    },
  };
};
