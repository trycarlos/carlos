/**
 * @file A seeded pseudo-random source, so a board can be named by a seed and built again. Mines are
 * placed from a seed mixed with the first cell, which makes a replay of the same first click land
 * on the same board on every phone.
 */

/**
 * A deterministic number source (mulberry32) for `seed`.
 * @param {number} seed
 * @returns {() => number}
 */
export const seededRandom = (seed) => {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * A seed of the game's seed and its first cell, so each first click deals its own board.
 * @param {number} seed
 * @param {number} first
 * @param {number} [salt]
 * @returns {number}
 */
export const mixSeed = (seed, first, salt = 0) => {
  let value = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
  value = (value ^ Math.imul(first + 1, 0x85ebca6b)) >>> 0;
  value = (value ^ (value >>> 16)) >>> 0;
  value = Math.imul(value, 0x7feb352d) >>> 0;
  value = (value ^ (value >>> 15)) >>> 0;
  return value === 0 ? 0x9e3779b9 : value;
};
