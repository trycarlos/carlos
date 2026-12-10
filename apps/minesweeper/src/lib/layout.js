/**
 * @file The board's measurements from the window it has: the cell, the gap and the padding, sized
 * from both the width and the height so an Expert board fits a desktop window and a phone scrolls
 * its Beginner board not at all.
 */

/** @typedef {import("./minesweeper.js").Level} Level */
/** @typedef {{ cell: number, gap: number, pad: number, boardWidth: number, boardHeight: number, scrollX: boolean }} BoardMetrics */

/**
 * The cell and spacing for `level` in a window `width` by `height`.
 * @param {number} width
 * @param {number} height
 * @param {Level} level
 * @returns {BoardMetrics}
 */
export const boardMetrics = (width, height, level) => {
  const compact = width < 520;
  const gap = compact ? 2 : 3;
  const pad = compact ? 8 : 16;
  const bar = 56;
  const max = 46;
  const min = 16;
  const availableW = Math.max(1, width - pad * 2);
  const availableH = Math.max(1, height - bar - pad * 2);
  const byWidth = (availableW - gap * (level.cols - 1)) / level.cols;
  const byHeight = (availableH - gap * (level.rows - 1)) / level.rows;
  const fitted = Math.min(byWidth, byHeight, max);
  const cell = Math.max(min, Math.floor(fitted * 100) / 100);
  const boardWidth = cell * level.cols + gap * (level.cols - 1);
  const boardHeight = cell * level.rows + gap * (level.rows - 1);
  return { cell, gap, pad, boardWidth, boardHeight, scrollX: boardWidth > availableW + 0.5 };
};
