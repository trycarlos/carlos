/** @file Times as the shell writes them: 24-hour, zero-padded, through lib/locale.js. */
import { clockText as clockOf } from "./locale.js";

/** @param {number} value */
export const pad = (value) => String(value).padStart(2, "0");

/**
 * @param {Date} date
 * @returns {string}
 */
export const clockText = (date) => clockOf(date);
