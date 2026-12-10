/**
 * @file The arrangements a desktop can give a workspace's windows: a grid, equal columns, one
 * window beside a stack, and a cascade. Pure: it takes the area, the gap and the windows' minimum
 * sizes and answers each window's rectangle in the order it was given (the focused one first where
 * the layout cares). The windows controller writes the rectangles and keeps the restore state.
 */

import { MIN_HEIGHT, MIN_WIDTH } from "./desktop.js";

/** The arrangements, by the name the taskbar, the shortcuts and the state use. */
export const LAYOUTS = Object.freeze(["grid", "columns", "main", "cascade"]);

/**
 * @typedef {{ width: number, height: number }} Area
 * @typedef {{ id?: string, minWidth?: number, minHeight?: number }} ArrangeWindow
 * @typedef {{ id?: string, x: number, y: number, width: number, height: number }} Rect
 */

/** How far each cascade window steps from the one before. */
const CASCADE_STEP = 32;
/** How much of the area each cascade window takes. */
const CASCADE_SHARE = 0.7;

/**
 * @param {ArrangeWindow} win
 * @returns {{ width: number, height: number }}
 */
const minOf = (win) => ({ width: win.minWidth ?? MIN_WIDTH, height: win.minHeight ?? MIN_HEIGHT });

/**
 * The area inside the gap: the windows never touch the edge and the gap also parts each from the
 * next.
 * @param {Area} area
 * @param {number} gap
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
const inner = (area, gap) => ({
  x: gap,
  y: gap,
  width: Math.max(0, area.width - gap * 2),
  height: Math.max(0, area.height - gap * 2),
});

/**
 * A cascade: each window takes most of the area and steps 32 px down and right from the one before,
 * wrapping back to the start when it would leave the area.
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {ArrangeWindow[]} windows
 * @returns {Rect[]}
 */
const cascade = (box, windows) => {
  /** @type {Rect[]} */
  const rects = [];
  if (windows.length === 0) return rects;
  const first = minOf(windows[0]);
  const baseWidth = Math.min(box.width, Math.max(first.width, Math.round(box.width * CASCADE_SHARE)));
  const baseHeight = Math.min(box.height, Math.max(first.height, Math.round(box.height * CASCADE_SHARE)));
  let x = box.x + Math.round((box.width - baseWidth) / 2);
  let y = box.y + Math.round((box.height - baseHeight) / 3);
  const startX = x;
  const startY = y;
  for (const win of windows) {
    const min = minOf(win);
    const width = Math.min(box.width, Math.max(min.width, baseWidth));
    const height = Math.min(box.height, Math.max(min.height, baseHeight));
    if (x + width > box.x + box.width || y + height > box.y + box.height) {
      x = startX;
      y = startY;
    }
    rects.push({ id: win.id, x: Math.round(x), y: Math.round(y), width, height });
    x += CASCADE_STEP;
    y += CASCADE_STEP;
  }
  return rects;
};

/**
 * A grid: `ceil(sqrt(n))` columns and as many rows as it takes. Every row is as tall as the others
 * and its windows share its width; the last row's windows spread across it (3 windows are two on
 * top and one wide below, 5 are three and two wide).
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {number} gap
 * @param {ArrangeWindow[]} windows
 * @returns {Rect[]}
 */
const grid = (box, gap, windows) => {
  const n = windows.length;
  if (n === 0) return [];
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const rowHeight = (box.height - gap * (rows - 1)) / rows;
  /** @type {Rect[]} */
  const rects = [];
  for (let index = 0; index < n; index += 1) {
    const row = Math.floor(index / cols);
    const inRow = Math.min(cols, n - row * cols);
    const column = index % cols;
    const width = (box.width - gap * (inRow - 1)) / inRow;
    rects.push({
      id: windows[index]?.id,
      x: Math.round(box.x + column * (width + gap)),
      y: Math.round(box.y + row * (rowHeight + gap)),
      width: Math.round(width),
      height: Math.round(rowHeight),
    });
  }
  return rects;
};

/**
 * Equal columns, each the full height.
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {number} gap
 * @param {ArrangeWindow[]} windows
 * @returns {Rect[]}
 */
const columns = (box, gap, windows) => {
  const n = windows.length;
  if (n === 0) return [];
  const width = (box.width - gap * (n - 1)) / n;
  return windows.map((win, index) => ({
    id: win.id,
    x: Math.round(box.x + index * (width + gap)),
    y: box.y,
    width: Math.round(width),
    height: box.height,
  }));
};

/**
 * The first window in the left half, the rest stacked equally in the right half; alone, it takes
 * the whole area.
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {number} gap
 * @param {ArrangeWindow[]} windows
 * @returns {Rect[]}
 */
const main = (box, gap, windows) => {
  const n = windows.length;
  if (n === 0) return [];
  if (n === 1) return [{ id: windows[0]?.id, x: box.x, y: box.y, width: box.width, height: box.height }];
  const leftWidth = Math.round((box.width - gap) / 2);
  const rightX = box.x + leftWidth + gap;
  const rightWidth = box.width - leftWidth - gap;
  const stack = n - 1;
  const height = (box.height - gap * (stack - 1)) / stack;
  /** @type {Rect[]} */
  const rects = [{ id: windows[0]?.id, x: box.x, y: box.y, width: leftWidth, height: box.height }];
  for (let index = 1; index < n; index += 1) {
    rects.push({
      id: windows[index]?.id,
      x: rightX,
      y: Math.round(box.y + (index - 1) * (height + gap)),
      width: Math.round(rightWidth),
      height: Math.round(height),
    });
  }
  return rects;
};

/**
 * Arrange windows in the area. A tile is what a tiling window manager gives: it needs no more than
 * the shell's own floor (MIN_WIDTH × MIN_HEIGHT) even when an app asks for more when resized by
 * hand, so Solitaire tiles into a quarter of a laptop's screen, and an app that says it can go
 * smaller may; a cell under that makes the rest cascade instead.
 * @param {"grid" | "columns" | "main" | "cascade"} kind
 * @param {Area} area
 * @param {number} [gap]
 * @param {ArrangeWindow[]} [windows]
 * @returns {Rect[]}
 */
export const arrange = (kind, area, gap = 8, windows = []) => {
  const box = inner(area, gap);
  if (windows.length === 0) return [];
  if (kind === "cascade") return cascade(box, windows);
  const rects = kind === "grid" ? grid(box, gap, windows) : kind === "columns" ? columns(box, gap, windows) : main(box, gap, windows);
  const first = rects.findIndex((rect, index) => {
    const min = minOf(windows[index] ?? {});
    return rect.width < Math.min(min.width, MIN_WIDTH) || rect.height < Math.min(min.height, MIN_HEIGHT);
  });
  if (first === -1) return rects;
  const kept = rects.slice(0, first);
  const rest = cascade(box, windows.slice(first));
  return [...kept, ...rest];
};

/**
 * Whether a name is an arrangement this file draws.
 * @param {unknown} kind
 * @returns {kind is "grid" | "columns" | "main" | "cascade"}
 */
export const isLayout = (kind) => typeof kind === "string" && LAYOUTS.includes(kind);

/**
 * The gap choices the taskbar offers, in pixels; the stored value is the number itself.
 * @type {ReadonlyArray<{ id: "none" | "small" | "large", gap: number }>}
 */
export const GAPS = Object.freeze([
  { id: "none", gap: 0 },
  { id: "small", gap: 8 },
  { id: "large", gap: 16 },
]);

/**
 * @param {unknown} value
 * @returns {number} the stored gap, else the small one
 */
export const gapOf = (value) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : 8);
