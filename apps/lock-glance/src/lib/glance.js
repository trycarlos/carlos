/**
 * @file Glance's pure parts: how far Today is done, when a released swipe opens the lock, and
 * where a file of the shell's is (on the package's origin on carlOS, in the page's own folders in
 * a tab). The words and the clock are in words.js.
 */

/** The swipe: how far up a finger lifts the face before it lets go (a share of the height), the peek a touch gives, and how far a finger moves before it is a drag. */
export const SWIPE = 0.4;
export const PEEK = 24;
export const TAP = 10;

/**
 * Today's bar, 0 to 100.
 * @param {number} done
 * @param {number} total
 * @returns {number}
 */
export const donePercent = (done, total) => (total > 0 ? Math.round((Math.min(done, total) / total) * 100) : 0);

/**
 * Whether a released swipe opens the lock: past half its distance, or flicked up faster than
 * `flick` distances a second; flicked back down, it stays whatever the distance.
 * @param {number} progress 0..1
 * @param {number} velocity distances per second, positive upwards
 * @param {number} [flick]
 * @returns {boolean}
 */
export const releaseDecision = (progress, velocity, flick = 1.5) => {
  if (velocity > flick) return true;
  if (velocity < -flick) return false;
  return progress > 0.5;
};

/**
 * A CSS image list for one of the shell's files: carlOS's path first (on this package's origin),
 * then where a tab finds it in the page's own build, so whichever exists shows.
 * @param {string} url a "/.carlos/..." path, or any other URL used as it is
 * @returns {string}
 */
export const shellImage = (url) => {
  if (url.length === 0) return "none";
  if (!url.startsWith("/.carlos/")) return "url(\"" + url + "\")";
  const tab = url.startsWith("/.carlos/wallpapers/") ? "/assets/wallpapers/" + url.slice("/.carlos/wallpapers/".length) : "/" + url.slice("/.carlos/".length);
  return "url(\"" + url + "\"), url(\"" + tab + "\")";
};
