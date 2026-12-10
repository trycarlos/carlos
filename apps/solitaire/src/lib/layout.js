/**
 * @file The board's measurements from the window it has: the card width, its height and the two
 * overlaps the tableau fans by. Width sets the seven columns; height lets a desktop window grow the
 * cards to about 110 px, while a phone keeps them in its width. The sizing itself is
 * `@carlos/games`' `fitBoard`; this only names the tableau's effective rows.
 */
import { fitBoard } from "@carlos/games";

/** @typedef {{ card: number, cardHeight: number, fanDown: number, fanUp: number, pad: number, gap: number }} BoardSize */

/**
 * The card and spacing for a window `width` by `height`.
 * @param {number} width
 * @param {number} height
 * @returns {BoardSize}
 */
export const boardSize = (width, height) => {
  const pad = width < 600 ? 10 : 24;
  const gap = width < 600 ? 4 : 8;
  const bar = 56;
  const aspect = 1.4;
  const rows = 2 + 7 * 0.31 + 0.4 / aspect;
  const fit = fitBoard({ width, height: height - bar, cols: 7, rows, gap, aspect, min: 26, max: 110, pad });
  return { card: fit.size, cardHeight: fit.height, fanDown: fit.height * 0.15, fanUp: fit.height * 0.31, pad, gap };
};
