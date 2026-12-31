/**
 * @file Snapping a window: which half a pointer at an edge of the area previews, the rectangle that
 * half takes, and where a restored window sits under the pointer when a snapped or maximised one is
 * dragged away. Pure: the view keeps the pointer and the preview, the windows controller the state.
 */

/** How near an edge, in pixels, the pointer must come to snap. */
export const SNAP_EDGE = 6;

/** Half a title bar (`--layout-titlebar`): where the pointer holds a window it drags away. */
const BAR_MIDDLE = 16;

/** How much of the area a restored window takes when the size it had filled all of it. */
const RESTORED_SHARE = 0.8;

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
 * The rectangle a maximised window goes back to: the one it had, or, when that one fills the area
 * too (an app that opens maximised, or a small screen), a smaller one in the middle, so restoring
 * a window always shows.
 * @param {Rect} restore
 * @param {{ width: number, height: number }} area
 * @param {{ minWidth: number, minHeight: number }} min
 * @returns {Rect}
 */
export const restoredRect = (restore, area, min) => {
  if (restore.width < area.width || restore.height < area.height) return restore;
  const width = Math.min(area.width, Math.max(min.minWidth, Math.round(area.width * RESTORED_SHARE)));
  const height = Math.min(area.height, Math.max(min.minHeight, Math.round(area.height * RESTORED_SHARE)));
  return { x: Math.round((area.width - width) / 2), y: Math.round((area.height - height) / 2), width, height };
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
  y: Math.max(0, Math.round(pointer.y - BAR_MIDDLE)),
  width: restore.width,
  height: restore.height,
});
