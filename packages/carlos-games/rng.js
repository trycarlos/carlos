/**
 * @file A deterministic pseudo-random source (mulberry32), so a deal or a board can be named by its
 * seed and made again on every phone. `randomSeed` makes a fresh seed for a new game.
 */

/**
 * A deterministic number source for `seed`, answering a number from 0 to 1.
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
 * A fresh seed from the clock and the random source.
 * @returns {number}
 */
export const randomSeed = () => (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
