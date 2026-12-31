/**
 * @file The page's size class (design/GUIDELINES.md: Compact under 600 px, Medium to 1199, Expanded
 * from 1200) and the phone's zoom. Chromium won't make an installed app's window narrower than
 * 500 px, so the phone session gives the shell a 540 px logical screen and the page zooms itself
 * back to 360, the width the design draws a phone at. The person's text size lays the phone out
 * narrower (larger) or wider (smaller).
 */

export const PHONE_WIDTH = 360;

/** The phone's text sizes, as the width the page lays itself out at: narrower is larger. */
export const TEXT_SIZES = Object.freeze([
  { id: "small", name: "Small", width: 400 },
  { id: "default", name: "Default", width: PHONE_WIDTH },
  { id: "large", name: "Large", width: 330 },
  { id: "larger", name: "Larger", width: 300 },
]);

/**
 * The layout width for a text size, the default's for an unknown one.
 * @param {unknown} id
 * @returns {number}
 */
export const layoutWidthOf = (id) => TEXT_SIZES.find((size) => size.id === id)?.width ?? PHONE_WIDTH;

/**
 * @param {number} width the window's width in CSS pixels
 * @returns {"compact" | "medium" | "expanded"}
 */
export const sizeOf = (width) => (width < 600 ? "compact" : width < 1200 ? "medium" : "expanded");

/**
 * Whether the interface is a phone's or a desktop's: the person's pin wins, then the machine's
 * own form, then (a tab, the demo) the window's width.
 * @param {string | undefined} choice "auto", "phone", "desktop", or nothing
 * @param {string | undefined} detected the machine's "phone" or "desktop", or nothing
 * @param {number} width the window's width in CSS pixels
 * @returns {"phone" | "desktop"}
 */
export const modeOf = (choice, detected, width) => {
  if (choice === "phone" || choice === "desktop") return choice;
  if (detected === "phone" || detected === "desktop") return detected;
  return width < 600 ? "phone" : "desktop";
};

/**
 * The input a tab has when no machine reading is available: touch from the page, and a fine or
 * hovering pointer from its media queries. A fine or hovering pointer means a pointer and a
 * keyboard are present even when the page also reports touch.
 * @param {{ touch: boolean, fine: boolean }} reading
 * @returns {{ touch: boolean, keyboard: boolean, pointer: boolean }}
 */
export const inputOf = ({ touch, fine }) => {
  const full = fine || !touch;
  return { touch, keyboard: full, pointer: full };
};

/**
 * The size class a mode lays out at: a phone is always Compact; a desktop is its width's class,
 * never Compact.
 * @param {"phone" | "desktop"} mode
 * @param {number} width the window's width in CSS pixels
 * @returns {"compact" | "medium" | "expanded"}
 */
export const sizeIn = (mode, width) => {
  if (mode === "phone") return "compact";
  const size = sizeOf(width);
  return size === "compact" ? "medium" : size;
};

/** The most a phone's layout is enlarged when the cap applies: a tablet, or a desktop pinned to the phone's mode, is a big phone whose layout grows wider past twice the phone's rather than larger. A handset is not capped, so a panel the session did not scale does not shrink the interface. */
export const MAX_PHONE_ZOOM = 2;

/**
 * @param {"compact" | "medium" | "expanded"} size
 * @param {number} width the window's width in CSS pixels
 * @param {number} [layout] the width the page lays itself out at (the text size's)
 * @param {boolean} [capped] whether the enlargement stops at MAX_PHONE_ZOOM (anything but a handset, and nothing known about the machine)
 * @returns {number}
 */
export const zoomFor = (size, width, layout = PHONE_WIDTH, capped = true) => {
  if (size !== "compact" || width <= 430) return 1;
  const zoom = width / layout;
  return capped ? Math.min(zoom, MAX_PHONE_ZOOM) : zoom;
};
