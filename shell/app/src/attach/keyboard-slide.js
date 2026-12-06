/**
 * @file The keyboard's rise and fall: it slides up from the bottom edge as it is shown, and down
 * and out (then hidden) as it goes. One slide at a time; a new one cancels the last.
 */
import { animate } from "./motion.js";

/**
 * A keyboard's slides, for the view that draws it.
 * @param {HTMLElement} element
 * @returns {{ to: (shown: boolean) => void, stop: () => void }}
 */
export const attachKeyboardSlide = (element) => {
  /** @type {Animation | null} */
  let slide = null;
  const stop = () => {
    slide?.cancel();
    slide = null;
  };
  /** @param {boolean} shown */
  const to = (shown) => {
    stop();
    if (shown) {
      element.hidden = false;
      const rise = animate(element, [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { easing: "spring:snappy", fill: "backwards" });
      slide = rise;
      rise.finished.then(() => {
        if (slide === rise) slide = null;
      }, () => undefined);
      return;
    }
    const fall = animate(element, [{ transform: "translateY(0)" }, { transform: "translateY(100%)" }], { duration: "leave", easing: "ease-in", fill: "forwards" });
    slide = fall;
    fall.finished.then(() => {
      if (slide !== fall) return;
      slide = null;
      element.hidden = true;
      fall.cancel();
    }, () => undefined);
  };
  return { to, stop };
};
