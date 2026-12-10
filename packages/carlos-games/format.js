/**
 * @file The few words a game's numbers need: a time as minutes and seconds, the way the bar, the
 * win panel and a best time show it.
 */

/**
 * Seconds as `m:ss`.
 * @param {number} seconds
 * @returns {string}
 */
export const formatClock = (seconds) => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return minutes + ":" + String(whole % 60).padStart(2, "0");
};
