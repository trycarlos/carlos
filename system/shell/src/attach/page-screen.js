/**
 * @file The DOM side of the page's full screen: the Fullscreen API on `document.documentElement`,
 * `navigator.keyboard.lock()` while it is held, the `fullscreenchange` state, and F11 anywhere in
 * the page (a focused field too), taken from the browser so the keyboard lock applies. Failures are
 * dropped: full screen is an offer, not a promise.
 */

/**
 * @param {unknown} value
 */
const quiet = (value) => {
  const promise = /** @type {{ catch?: (onError: () => void) => unknown } | null} */ (typeof value === "object" && value !== null ? value : null);
  if (promise !== null && typeof promise.catch === "function") promise.catch(() => {});
};

/**
 * @param {import("../controllers/page-screen.js").default} screen
 * @returns {() => void}
 */
export const attachPageScreen = (screen) => {
  const doc = document;
  const root = doc.documentElement;
  const keyboard = /** @type {{ lock?: () => unknown, unlock?: () => void } | undefined} */ (
    /** @type {{ keyboard?: unknown }} */ (navigator).keyboard
  );
  screen.setAllowed(doc.fullscreenEnabled === true);

  const leaveLock = () => {
    try {
      keyboard?.unlock?.();
    } catch {}
  };

  const onChange = () => {
    const active = doc.fullscreenElement === root;
    screen.setActive(active);
    if (!active) {
      leaveLock();
      screen.setKeyboardLocked(false);
      return;
    }
    screen.setKeyboardLocked(false);
    const lock = keyboard?.lock;
    if (keyboard === undefined || typeof lock !== "function") return;
    try {
      const result = lock.call(keyboard);
      if (result !== null && typeof result === "object" && "then" in result && typeof /** @type {{ then?: unknown }} */ (result).then === "function") {
        void /** @type {Promise<unknown>} */ (result).then(() => {
          if (doc.fullscreenElement === root) screen.setKeyboardLocked(true);
        }, () => {});
      } else if (doc.fullscreenElement === root) screen.setKeyboardLocked(true);
    } catch {}
  };

  screen.useActions({
    enter: () => {
      try {
        quiet(root.requestFullscreen());
      } catch {}
    },
    leave: () => {
      if (doc.fullscreenElement === null) return;
      try {
        quiet(doc.exitFullscreen());
      } catch {}
    },
  });

  /** @param {KeyboardEvent} event */
  const onKeyDown = (event) => {
    if (event.key !== "F11" || !screen.offered.peek()) return;
    event.preventDefault();
    if (event.repeat) return;
    screen.toggle();
  };

  doc.addEventListener("fullscreenchange", onChange);
  doc.addEventListener("keydown", onKeyDown, true);
  return () => {
    doc.removeEventListener("fullscreenchange", onChange);
    doc.removeEventListener("keydown", onKeyDown, true);
    screen.useActions(null);
    if (doc.fullscreenElement === root) {
      try {
        quiet(doc.exitFullscreen());
      } catch {}
    }
    leaveLock();
    screen.setActive(false);
    screen.setKeyboardLocked(false);
  };
};
