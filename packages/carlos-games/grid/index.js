/**
 * @file A grid of cells as plain numbers: a cell's row and column, its index, its neighbours, a
 * flood fill over the open ones, a focus cell the arrow keys walk, and sizing the cells to the
 * window. The pure part a board game builds its look and rules on; no DOM.
 */

/** @typedef {{ rows: number, cols: number }} Shape */
/** @typedef {{ row: number, col: number }} Point */

/**
 * The row and column of `index` on a grid `cols` wide.
 * @param {number} index
 * @param {number} cols
 * @returns {Point}
 */
export const coordsOf = (index, cols) => ({ row: Math.floor(index / cols), col: index % cols });

/**
 * The index of the cell at `row` and `col`.
 * @param {number} row
 * @param {number} col
 * @param {number} cols
 * @returns {number}
 */
export const indexOf = (row, col, cols) => row * cols + col;

/**
 * Whether a cell is on the grid.
 * @param {number} index
 * @param {Shape} shape
 * @returns {boolean}
 */
export const inGrid = (index, { rows, cols }) => Number.isInteger(index) && index >= 0 && index < rows * cols;

/**
 * The cells around `index`: up to eight, sides and diagonals, in reading order.
 * @param {number} index
 * @param {Shape} shape
 * @returns {number[]}
 */
export const neighboursOf = (index, { rows, cols }) => {
  const { row, col } = coordsOf(index, cols);
  /** @type {number[]} */
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1)
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      out.push(indexOf(r, c, cols));
    }
  return out;
};

/**
 * The cells reachable from `start` through `open` cells, the start included when it is open. The
 * fill visits a cell's neighbours in reading order and never visits a cell twice.
 * @param {number} start
 * @param {Shape} shape
 * @param {(index: number) => boolean} open
 * @returns {number[]}
 */
export const floodFill = (start, shape, open) => {
  if (!inGrid(start, shape) || !open(start)) return [];
  const seen = new Set([start]);
  const queue = [start];
  /** @type {number[]} */
  const out = [];
  while (queue.length > 0) {
    const index = /** @type {number} */ (queue.shift());
    out.push(index);
    for (const neighbour of neighboursOf(index, shape)) {
      if (seen.has(neighbour) || !open(neighbour)) continue;
      seen.add(neighbour);
      queue.push(neighbour);
    }
  }
  return out;
};

/**
 * A focus cell the arrow keys walk, kept on the grid.
 * @param {Shape & { index?: number }} grid
 */
export const createFocusGrid = ({ rows, cols, index = 0 }) => {
  let current = Math.max(0, Math.min(rows * cols - 1, index));

  return {
    shape: { rows, cols },
    /** @returns {number} */
    get index() {
      return current;
    },
    /** @returns {Point} */
    get point() {
      return coordsOf(current, cols);
    },
    /** @param {number} value @returns {number} */
    set: (value) => {
      if (inGrid(value, { rows, cols })) current = value;
      return current;
    },
    /**
     * Move by `dx` columns and `dy` rows, stopping at the edge.
     * @param {number} dx
     * @param {number} dy
     * @returns {number}
     */
    move: (dx, dy) => {
      const { row, col } = coordsOf(current, cols);
      const nextRow = Math.max(0, Math.min(rows - 1, row + dy));
      const nextCol = Math.max(0, Math.min(cols - 1, col + dx));
      current = indexOf(nextRow, nextCol, cols);
      return current;
    },
  };
};

/**
 * The cell for `cols` by `rows` cells in a window `width` by `height`, with a gap between them and
 * the padding already taken from the window. `scrollX` says the width is overrun at `min`.
 * @param {{ width: number, height: number, cols: number, rows: number, gap?: number, min?: number, max?: number, pad?: number }} board
 * @returns {{ cell: number, gap: number, pad: number, boardWidth: number, boardHeight: number, scrollX: boolean }}
 */
export const fitGrid = ({ width, height, cols, rows, gap = 3, min = 16, max = 46, pad = 16 }) => {
  const availableWidth = Math.max(1, width - pad * 2);
  const availableHeight = Math.max(1, height - pad * 2);
  const byWidth = (availableWidth - gap * Math.max(0, cols - 1)) / Math.max(1, cols);
  const byHeight = (availableHeight - gap * Math.max(0, rows - 1)) / Math.max(1, rows);
  const cell = Math.max(min, Math.min(byWidth, byHeight, max));
  const boardWidth = cell * cols + gap * Math.max(0, cols - 1);
  const boardHeight = cell * rows + gap * Math.max(0, rows - 1);
  return { cell, gap, pad, boardWidth, boardHeight, scrollX: boardWidth > availableWidth + 0.5 };
};
