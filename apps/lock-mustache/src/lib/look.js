/**
 * @file The Mustache lock's pure parts: the clock as the face writes it, where the mustache is
 * along the foot while it slides, and colour contrast for the presets (carlOS's, shared).
 */

import { localeOf } from "./words.js";

export { contrast } from "@carlos/ui/theme/colour.js";

/** The last stretch before the lock, in pixels, where the lock pulls the mustache in. */
export const PULL = 24;

/** The mustache's width on the foot, in pixels. */
export const MARK_WIDTH = 76;

/**
 * The machine the lock draws for, from what carlOS sends; one that says nothing keeps the phone's
 * face, as it had before carlOS knew the difference.
 * @param {unknown} value
 * @returns {"phone" | "desktop"}
 */
export const modeOf = (value) => (value === "desktop" ? "desktop" : "phone");

/**
 * The face a mode picks.
 * @param {"phone" | "desktop"} mode
 * @returns {"lock-face" | "lock-face-desktop"}
 */
export const faceOf = (mode) => (mode === "desktop" ? "lock-face-desktop" : "lock-face");

/**
 * Whether a key raises the desktop face: any key but Tab and the modifiers, and none typed into a
 * music control.
 * @param {string} key
 * @param {{ defaultPrevented?: boolean, inControls?: boolean }} [options]
 * @returns {boolean}
 */
export const unlockKey = (key, options = {}) => {
  if (options.defaultPrevented === true || options.inControls === true) return false;
  return !["Tab", "Shift", "Control", "Alt", "Meta"].includes(key);
};

/**
 * The hours and the minutes, stacked: ["14", "32"].
 * @param {Date} date
 * @param {"en" | "pt"} [language]
 * @returns {[string, string]}
 */
export const clockParts = (date, language = "en") => {
  const parts = new Intl.DateTimeFormat(localeOf(language), { hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(date);
  const value = (/** @type {string} */ type) => parts.find((part) => part.type === type)?.value ?? "";
  return [value("hour"), value("minute")];
};

/**
 * How far the mustache is along its track, 0 at home and 1 at the lock.
 * @param {number} dx the finger's travel from where it landed, in pixels
 * @param {number} travel the track's length, in pixels
 * @returns {number}
 */
export const progressOf = (dx, travel) => (travel <= 0 ? 0 : Math.min(1, Math.max(0, dx / travel)));

/**
 * Whether the mustache is close enough for the lock to pull it in.
 * @param {number} dx
 * @param {number} travel
 * @returns {boolean}
 */
export const pulled = (dx, travel) => travel > 0 && travel - Math.min(dx, travel) <= PULL;

/**
 * The tilt into the slide, in degrees: none at rest, -7 once it moves.
 * @param {number} dx
 * @returns {number}
 */
export const tiltOf = (dx) => (dx <= 0 ? 0 : -7 * Math.min(1, dx / 40));

/**
 * The lines the face shows beside the music block: while a song is there, its plain line and the
 * weather give way, so the foot stays where it is.
 * @template {{ kind: string }} T
 * @param {T[]} lines
 * @param {boolean} music
 * @returns {T[]}
 */
export const linesBeside = (lines, music) => (music ? lines.filter((line) => line.kind !== "playing" && line.kind !== "weather") : lines);
