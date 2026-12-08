/**
 * @file Which of an installed app's windows may sleep, and which of them the shell lets go
 * first. A window that is asleep stays open and keeps its place, and its frame is gone until it
 * comes back to the front.
 *
 * No open app reports that it is playing audio while minimised yet, so that longer-lived rule is
 * left out; when there is such a signal it belongs beside the front and asleep checks below.
 */

/** @typedef {{ id: string, z: number, asleep?: boolean }} SleepWindow */

/**
 * The app windows that may sleep now: installed apps' windows (ids `app:*`) that are not in front
 * and are not already asleep.
 * @param {readonly SleepWindow[]} windows
 * @param {string | null} front
 * @returns {SleepWindow[]}
 */
export const sleepable = (windows, front) => windows.filter((win) => win.id.startsWith("app:") && win.id !== front && win.asleep !== true);

/**
 * The least recently used of these windows, by `z`: lower is older. Null when there are none.
 * @param {readonly SleepWindow[]} windows
 * @returns {SleepWindow | null}
 */
export const leastRecent = (windows) =>
  windows.reduce((oldest, win) => (oldest === null || win.z < oldest.z ? win : oldest), /** @type {SleepWindow | null} */ (null));
