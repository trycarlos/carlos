/**
 * @file The Music app's pure parts: its two places, how a track's time and an album's year read,
 * and the queue index a step (forward, back or at random) moves to.
 */

/** The app's places, in the order their pivots sit. */
export const PLACES = Object.freeze([
  { id: "now" },
  { id: "collection" },
]);

/** @param {number} value */
const pad = (value) => String(value).padStart(2, "0");

/**
 * A length in seconds as `m:ss`; a missing, infinite or negative number reads `0:00`.
 * @param {unknown} seconds
 * @returns {string}
 */
export const timeText = (seconds) => {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  return String(minutes) + ":" + pad(whole % 60);
};

/**
 * An album's year as text, or "" when it is not a positive number.
 * @param {unknown} year
 * @returns {string}
 */
export const yearText = (year) => (typeof year === "number" && year > 0 ? String(year) : "");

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
