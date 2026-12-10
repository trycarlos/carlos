/**
 * @file The board's measurements from the window it has: the cell, the gap and the panel's padding,
 * sized from both the width and the height so a desktop window grows the squares and a phone keeps
 * a Beginner board in its width. The sizing itself is `@carlos/games`' `fitGrid`.
 */
import { fitGrid } from "@carlos/games/grid";

/** @import { Level } from "./minesweeper.js" */

/** @typedef {{ cell: number, gap: number, pad: number, boardWidth: number, boardHeight: number, scrollX: boolean }} BoardMetrics */

/**
 * The cell and spacing for `level` in a window `width` by `height`, under the 56 px bar.
 * @param {number} width
 * @param {number} height
 * @param {Level} level
 * @returns {BoardMetrics}
 */
export const boardMetrics = (width, height, level) => {
  const compact = width < 520;
  const outer = compact ? 8 : 16;
  const bar = 56;
  return fitGrid({
    width: Math.max(1, width - outer * 2),
    height: Math.max(1, height - bar - outer * 2),
    cols: level.cols,
    rows: level.rows,
    gap: 2,
    min: 24,
    max: 56,
    pad: 12,
  });
};
