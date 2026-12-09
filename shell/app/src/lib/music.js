/**
 * @file The player's pure parts: the queue index a step (forward, back or at random) moves to.
 */

/**
 * The queue index a step moves to, wrapping at either end.
 * @param {number} index
 * @param {number} length
 * @param {number} delta
 * @returns {number}
 */
export const stepIndex = (index, length, delta) => {
  if (length <= 0) return -1;
  return (index + delta + length) % length;
};

/**
 * The queue index a random step moves to. With more than one track it never answers the one it
 * starts on; with one it stays there, and with none it answers -1.
 * @param {number} index
 * @param {number} length
 * @param {() => number} [random]
 * @returns {number}
 */
export const randomIndex = (index, length, random = Math.random) => {
  if (length <= 0) return -1;
  if (length === 1) return 0;
  let next = index;
  while (next === index) next = Math.floor(random() * length);
  return next;
};
