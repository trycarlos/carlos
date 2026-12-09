/**
 * @file The Music app's pure parts, kept outside the views and the controller so they can be tested
 * under node: a length in seconds and an album's year as text, an album's tracks in track order,
 * where the shown time is from `media.now` and the app's own clock, and the batches covers are
 * asked for in.
 */

/** @import { TrackRow } from "../models/track.js" */

/**
 * What carlOS's player mirrors as `media.now`: the track that is loaded, its album, and the queue
 * around it. The position is in seconds as of `at`, in milliseconds since the epoch.
 * @typedef {{
 *   trackId: string,
 *   albumId: string,
 *   title: string,
 *   artist: string,
 *   album: string,
 *   year: number,
 *   cover: string,
 *   playing: boolean,
 *   position: number,
 *   duration: number,
 *   at: number,
 *   shuffle: boolean,
 *   repeat: boolean,
 *   index: number,
 *   queue: string[],
 * }} MediaNow
 */

/**
 * An album with its tracks, as the collection and the album route draw it.
 * @typedef {{ id: string, name: string, artist: string, year: number, tracks: TrackRow[] }} Album
 */

/** The most album ids one `music.covers` call may carry. */
export const MAX_COVER_BATCH = 60;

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
 * Keep `value` between `low` and `high`.
 * @param {number} value
 * @param {number} low
 * @param {number} high
 * @returns {number}
 */
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/**
 * An album's tracks in track order: the numbered ones first, then the rest by title.
 * @param {TrackRow[]} tracks
 * @param {string} albumId
 * @returns {TrackRow[]}
 */
export const tracksOf = (tracks, albumId) =>
  tracks
    .filter((track) => track.album === albumId)
    .sort((left, right) => (left.track > 0 ? left.track : 9999) - (right.track > 0 ? right.track : 9999) || left.title.localeCompare(right.title));

/**
 * The position the app shows, in seconds: the value carlOS sent, advanced by the app's own clock
 * while the track plays, and kept inside its length. With nothing loaded it is 0.
 * @param {MediaNow | null} now
 * @param {number} clock
 * @returns {number}
 */
export const shownPosition = (now, clock) => {
  if (now === null) return 0;
  const elapsed = now.playing && Number.isFinite(now.at) ? Math.max(0, (clock - now.at) / 1000) : 0;
  const position = now.position + elapsed;
  if (now.duration > 0) return clamp(position, 0, now.duration);
  return Math.max(0, position);
};

/**
 * Split `ids` into batches of at most `size`, so each `music.covers` call stays within the API's
 * limit of 60 album ids.
 * @param {string[]} ids
 * @param {number} [size]
 * @returns {string[][]}
 */
export const batchIds = (ids, size = MAX_COVER_BATCH) => {
  const width = Math.max(1, Math.min(size, MAX_COVER_BATCH));
  const batches = [];
  for (let index = 0; index < ids.length; index += width) batches.push(ids.slice(index, index + width));
  return batches;
};

/**
 * Where Music opens an album: its route, with the album id encoded.
 * @param {string} id
 * @returns {string}
 */
export const albumRoute = (id) => "/album/" + encodeURIComponent(id);

/**
 * The album id a `/album/:id` route carries, decoded; the text as it is when it is not well-formed.
 * @param {string} param
 * @returns {string}
 */
export const albumIdFromParam = (param) => {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
};
