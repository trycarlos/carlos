/**
 * @file The few words a game's numbers need: a clock as minutes and seconds, and a best time as
 * the tile and the progress show it.
 */

/**
 * Seconds as `m:ss`, the way the top bar and a best time show them.
 * @param {number} seconds
 * @returns {string}
 */
export const clock = (seconds) => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return minutes + ":" + String(whole % 60).padStart(2, "0");
};
