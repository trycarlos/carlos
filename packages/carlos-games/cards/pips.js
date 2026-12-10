/**
 * @file The standard pip positions of a number card, as percentages of the face, shared by the DOM
 * card and the canvas the cascade draws, kept clear of the corner indices. Pips in the lower half
 * are turned upside down.
 */

/** @typedef {{ x: number, y: number }} Pip */

/** @type {Readonly<Record<number, readonly Pip[]>>} */
export const PIPS = Object.freeze({
  2: Object.freeze([{ x: 50, y: 22 }, { x: 50, y: 78 }]),
  3: Object.freeze([{ x: 50, y: 22 }, { x: 50, y: 50 }, { x: 50, y: 78 }]),
  4: Object.freeze([{ x: 34, y: 22 }, { x: 66, y: 22 }, { x: 34, y: 78 }, { x: 66, y: 78 }]),
  5: Object.freeze([{ x: 34, y: 22 }, { x: 66, y: 22 }, { x: 50, y: 50 }, { x: 34, y: 78 }, { x: 66, y: 78 }]),
  6: Object.freeze([{ x: 34, y: 22 }, { x: 66, y: 22 }, { x: 34, y: 50 }, { x: 66, y: 50 }, { x: 34, y: 78 }, { x: 66, y: 78 }]),
  7: Object.freeze([{ x: 34, y: 22 }, { x: 66, y: 22 }, { x: 50, y: 35 }, { x: 34, y: 50 }, { x: 66, y: 50 }, { x: 34, y: 78 }, { x: 66, y: 78 }]),
  8: Object.freeze([{ x: 34, y: 22 }, { x: 66, y: 22 }, { x: 50, y: 35 }, { x: 34, y: 50 }, { x: 66, y: 50 }, { x: 50, y: 65 }, { x: 34, y: 78 }, { x: 66, y: 78 }]),
  9: Object.freeze([{ x: 34, y: 21 }, { x: 66, y: 21 }, { x: 34, y: 40 }, { x: 66, y: 40 }, { x: 50, y: 50 }, { x: 34, y: 60 }, { x: 66, y: 60 }, { x: 34, y: 79 }, { x: 66, y: 79 }]),
  10: Object.freeze([{ x: 34, y: 21 }, { x: 66, y: 21 }, { x: 50, y: 30 }, { x: 34, y: 40 }, { x: 66, y: 40 }, { x: 34, y: 60 }, { x: 66, y: 60 }, { x: 50, y: 70 }, { x: 34, y: 79 }, { x: 66, y: 79 }]),
});

/**
 * The pips of `rank`, or an empty list for a card that is not a number card.
 * @param {number} rank
 * @returns {readonly Pip[]}
 */
export const pipLayout = (rank) => PIPS[rank] ?? [];

/**
 * Whether a pip at `y` percent is in the lower half and so drawn upside down.
 * @param {number} y
 * @returns {boolean}
 */
export const pipFlipped = (y) => y > 50;
