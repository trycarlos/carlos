/**
 * @file Where the phone's selection bar goes and what it offers, and how the answer of a script
 * run in a frame is read as text. Everything here is pure: no DOM, no signals.
 */

/** @typedef {{ x: number, y: number, h: number }} SelectionPoint */
/** @typedef {{ x: number, y: number, w: number, h: number }} SelectionBox */
/** @typedef {{ start: SelectionPoint, end: SelectionPoint, box: SelectionBox, editable: boolean, collapsed: boolean }} SelectionInfo */
/** @typedef {{ left: number, top: number, width: number, height: number }} FrameRect */
/** @typedef {{ width: number, height: number }} Viewport */
/** @typedef {{ width: number, height: number }} BarSize */
/** @typedef {{ top: number, right: number, bottom: number, left: number } | number} Margins */
/** @typedef {"copy" | "cut" | "paste" | "selectAll" | "share" | "search"} SelectionAction */
/** @typedef {{ x: number, y: number, below: boolean }} BarPlace */

/** The gap between the bar and the selection it sits above. @type {number} */
export const BAR_GAP = 12;

/** The gap below the selection, clearing the drag handles. @type {number} */
export const HANDLE_CLEARANCE = 28;

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
const clamp = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));

/**
 * The sides of a margins value: a number is the same on every side.
 * @param {Margins} margins
 * @returns {{ top: number, right: number, bottom: number, left: number }}
 */
const sidesOf = (margins) =>
  typeof margins === "number"
    ? { top: margins, right: margins, bottom: margins, left: margins }
    : margins;

/**
 * Where the selection bar sits in the shell's viewport: centred over what of the selection's box
 * is on screen; above it when there is room below the top margin (the status bar), else below it
 * clearing the drag handles, else (a selection taller than the screen) in the middle of what of
 * it is on screen; clamped inside the viewport's margins. Every length is in the page's own
 * pixels. Null when the selection is entirely outside the part of the frame that is on screen.
 * @param {SelectionInfo} selection
 * @param {FrameRect} frameRect
 * @param {Viewport} viewport
 * @param {BarSize} barSize
 * @param {Margins} margins
 * @returns {BarPlace | null}
 */
export const barPlace = (selection, frameRect, viewport, barSize, margins) => {
  const side = sidesOf(margins);
  const frameLeft = frameRect.left;
  const frameTop = frameRect.top;
  const frameRight = frameRect.left + frameRect.width;
  const frameBottom = frameRect.top + frameRect.height;
  const viewLeft = Math.max(0, frameLeft);
  const viewTop = Math.max(0, frameTop);
  const viewRight = Math.min(viewport.width, frameRight);
  const viewBottom = Math.min(viewport.height, frameBottom);
  const box = selection.box;
  const boxLeft = frameLeft + box.x;
  const boxTop = frameTop + box.y;
  const boxRight = boxLeft + box.w;
  const boxBottom = boxTop + box.h;
  if (boxRight <= viewLeft || boxLeft >= viewRight || boxBottom <= viewTop || boxTop >= viewBottom) return null;
  const width = barSize.width;
  const height = barSize.height;
  const maxX = Math.max(side.left, viewport.width - side.right - width);
  const centre = (Math.max(boxLeft, viewLeft) + Math.min(boxRight, viewRight)) / 2;
  const x = clamp(centre - width / 2, side.left, maxX);
  const aboveY = boxTop - BAR_GAP - height;
  const belowY = boxBottom + HANDLE_CLEARANCE;
  const maxY = Math.max(side.top, viewport.height - side.bottom - height);
  if (aboveY >= side.top) return { x, y: clamp(aboveY, side.top, maxY), below: false };
  if (belowY <= maxY) return { x, y: belowY, below: true };
  // A selection with no room on either side (Select all, a long passage): the middle of what of it is on screen.
  const shownTop = Math.max(boxTop, viewTop, side.top);
  const shownBottom = Math.min(boxBottom, viewBottom, viewport.height - side.bottom);
  return { x, y: clamp((shownTop + shownBottom - height) / 2, side.top, maxY), below: false };
};

/**
 * The actions a selection offers, in bar order: read-only text copies, selects all, shares and
 * searches; an editable field with text also cuts and pastes; a collapsed field only pastes and
 * selects all.
 * @param {SelectionInfo} selection
 * @returns {SelectionAction[]}
 */
export const barActions = (selection) => {
  if (!selection.editable) return ["copy", "selectAll", "share", "search"];
  if (selection.collapsed) return ["paste", "selectAll"];
  return ["cut", "copy", "paste", "selectAll", "share", "search"];
};

/**
 * The text in the answer of a script run in a frame, reading array answers and Electron's
 * `{ result }` wrappers; "" when it held no text.
 * @param {unknown} answer
 * @returns {string}
 */
export const frameText = (answer) => {
  const list = Array.isArray(answer) ? answer : [answer];
  let empty = "";
  for (const raw of list) {
    const value = typeof raw === "object" && raw !== null && "result" in raw
      ? /** @type {Record<string, unknown>} */ (raw).result
      : raw;
    if (typeof value !== "string") continue;
    if (value.length > 0) return value;
    empty = value;
  }
  return empty;
};
