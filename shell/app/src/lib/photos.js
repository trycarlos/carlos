/**
 * @file The Photos app's pure parts: a photo's day and time as the app writes them, its size and
 * file size, and the day groups the grid draws. Labels take the day "now" so a test can pin it.
 */

/** @import { PhotoEntry } from "../../../contract.ts" */

import { dayWord, longDay } from "./locale.js";

/** @param {number} value */
const pad = (value) => String(value).padStart(2, "0");

/**
 * The midnight starting the day `ms` falls in, in local time.
 * @param {number} ms
 * @returns {number}
 */
export const dayStart = (ms) => {
  const then = new Date(ms);
  return new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime();
};

/**
 * A photo's day as the grid's heading: "Today", "Yesterday", or the weekday and date.
 * @param {number} ms
 * @param {number} [now]
 * @returns {string}
 */
export const dayLabel = (ms, now = Date.now()) => {
  const current = new Date(now);
  const today = new Date(current.getFullYear(), current.getMonth(), current.getDate()).getTime();
  const day = dayStart(ms);
  if (day === today) return dayWord(0);
  if (day === today - 86400000) return dayWord(-1);
  return longDay(new Date(ms));
};

/**
 * A photo's time as `HH:MM`, or "" when its date is invalid.
 * @param {number} ms
 * @returns {string}
 */
export const timeLabel = (ms) => {
  const then = new Date(ms);
  if (Number.isNaN(then.getTime())) return "";
  return pad(then.getHours()) + ":" + pad(then.getMinutes());
};

/**
 * A photo's whole date, as the Info sheet writes it.
 * @param {number} ms
 * @returns {string}
 */
export const fullDate = (ms) => {
  const then = new Date(ms);
  if (Number.isNaN(then.getTime())) return "";
  return longDay(then, true) + ", " + timeLabel(ms);
};

/**
 * A file's size in megabytes with one decimal, as text.
 * @param {unknown} bytes
 * @returns {string}
 */
export const megabytes = (bytes) => (typeof bytes === "number" && Number.isFinite(bytes) ? (bytes / (1024 * 1024)).toFixed(1) : "0.0");

/**
 * A photo's pixel size as text.
 * @param {PhotoEntry} photo
 * @returns {string}
 */
export const sizeText = (photo) => String(photo.width) + " × " + String(photo.height);

/**
 * The line under the viewer's day: the camera that took the photo and its size, or just the size.
 * @param {PhotoEntry} photo
 * @returns {string}
 */
export const photoCaption = (photo) => {
  const camera = typeof photo.camera === "string" ? photo.camera : "";
  const size = sizeText(photo);
  return camera.length > 0 ? camera + " · " + size : size;
};

/**
 * Keep `value` between `low` and `high`.
 * @param {number} value
 * @param {number} low
 * @param {number} high
 * @returns {number}
 */
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/**
 * @typedef {{ day: number, label: string, photos: PhotoEntry[] }} PhotoDay
 */

/**
 * The photos newest first, gathered into the days their headings name.
 * @param {PhotoEntry[]} photos
 * @param {number} [now]
 * @returns {PhotoDay[]}
 */
export const groupByDay = (photos, now = Date.now()) => {
  /** @type {PhotoDay[]} */
  const groups = [];
  for (const photo of photos) {
    const day = dayStart(photo.takenAt);
    let group = groups[groups.length - 1];
    if (group === undefined || group.day !== day) {
      group = { day, label: dayLabel(photo.takenAt, now), photos: [] };
      groups.push(group);
    }
    group.photos.push(photo);
  }
  return groups;
};
