/**
 * @file The board's measurements from the window it has: the card width, its height and the two
 * overlaps the tableau fans by. Width sets the seven columns; height lets a desktop window grow the
 * cards to about 110 px, while a phone keeps them in its width.
 */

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
  const byWidth = (width - pad * 2 - gap * 6) / 7;
  const byHeight = (height - bar - pad * 2 - gap) / (2 * 1.4 + 7 * 0.28 * 1.4 + 0.4);
  const card = Math.max(26, Math.min(byWidth, byHeight, 110));
  const cardHeight = card * 1.4;
  return { card, cardHeight, fanDown: cardHeight * 0.15, fanUp: cardHeight * 0.28, pad, gap };
};
