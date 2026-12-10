/**
 * @file Sizing a board to the window it has: the largest square-ish cell that lets `cols` by `rows`
 * fit the width and the height, between `min` and `max`, with a gap between cells and the padding
 * the game has already taken from the window.
 */

/**
 * The cell for a window `width` by `height` holding `cols` by `rows` cells.
 * @param {{ width: number, height: number, cols: number, rows: number, gap?: number, aspect?: number, min?: number, max?: number, pad?: number }} board
 * @returns {{ size: number, width: number, height: number, gap: number, pad: number, cols: number, rows: number }}
 */
export const fitBoard = ({ width, height, cols, rows, gap = 8, aspect = 1.4, min = 26, max = 110, pad = 0 }) => {
  const usableWidth = Math.max(1, width - pad * 2 - gap * Math.max(0, cols - 1));
  const usableHeight = Math.max(1, height - pad * 2 - gap * Math.max(0, rows - 1));
  const byWidth = usableWidth / Math.max(1, cols);
  const byHeight = usableHeight / Math.max(0.0001, rows * aspect);
  const size = Math.max(min, Math.min(byWidth, byHeight, max));
  return { size, width: size, height: size * aspect, gap, pad, cols, rows };
};
