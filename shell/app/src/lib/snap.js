/**
 * @file Snapping a window: which half a pointer at an edge of the area previews, the rectangle that
 * half takes, and where a restored window sits under the pointer when a snapped or maximised one is
 * dragged away. Pure: the view keeps the pointer and the preview, the windows controller the state.
 */

/** How near an edge, in pixels, the pointer must come to snap. */
export const SNAP_EDGE = 12;

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ x: number, y: number, width: number, height: number }} Rect
 */

/**
 * The half a pointer at an edge of the area asks for: the left or right half, or "top" for the
 * whole area (maximise), or null in the middle.
 * @param {Point} pointer
 * @param {{ width: number, height: number }} area
 * @param {number} [edge]
 * @returns {"left" | "right" | "top" | null}
 */
export const snapTarget = (pointer, area, edge = SNAP_EDGE) => {
  if (pointer.x <= edge) return "left";
  if (pointer.x >= area.width - edge) return "right";
  if (pointer.y <= edge) return "top";
  return null;
};

/**
 * The half a dragged window asks for, from where the window itself sits: its left or right edge at
 * the area's edge, or its top at the top. A pointer grabs the title bar a little inside the window,
 * so the window's edge reaching the area's edge is what the person sees.
 * @param {Rect} rect
 * @param {{ width: number, height: number }} area
 * @param {number} [edge]
 * @returns {"left" | "right" | "top" | null}
 */
export const snapWindow = (rect, area, edge = SNAP_EDGE) => {
  if (rect.x <= edge) return "left";
  if (rect.x + rect.width >= area.width - edge) return "right";
  if (rect.y <= edge) return "top";
  return null;
};

/**
 * The rectangle a snap target takes in the area.
 * @param {"left" | "right" | "top"} target
 * @param {{ width: number, height: number }} area
 * @returns {Rect}
 */
export const snapRect = (target, area) => {
  const half = Math.round(area.width / 2);
  if (target === "left") return { x: 0, y: 0, width: half, height: area.height };
  if (target === "right") return { x: half, y: 0, width: area.width - half, height: area.height };
  return { x: 0, y: 0, width: area.width, height: area.height };
};

/**
 * Where a snapped or maximised window's saved rectangle sits when the pointer drags it away: the
 * same size, its title bar under the pointer so it can be moved on from there.
 * @param {Rect} restore the rectangle saved before the window snapped or maximised
 * @param {Point} pointer
 * @returns {Rect}
 */
export const restorePlace = (restore, pointer) => ({
  x: Math.round(pointer.x - restore.width / 2),
  y: Math.max(0, Math.round(pointer.y - 20)),
  width: restore.width,
  height: restore.height,
});
