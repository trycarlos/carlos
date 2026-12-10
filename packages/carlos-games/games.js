/**
 * @file The small calls a game makes to carlOS's Games API, each guarded so an absent, refused or
 * failed request never interrupts play: the live tile, the progress on the game's page, and the
 * short vibrations.
 */

import { call } from "./saves.js";

/**
 * The game's tile on Start: what it says now.
 * @param {unknown} carlos
 * @param {{ eyebrow: string, text: string, sub?: string }} value
 * @returns {Promise<unknown>}
 */
export const tile = (carlos, value) => call(carlos, "tile.set", [value]);

/**
 * What the game's page in Games shows as progress.
 * @param {unknown} carlos
 * @param {{ done: number, total: number, best?: string, names?: string[] }} value
 * @returns {Promise<unknown>}
 */
export const progress = (carlos, value) => call(carlos, "games.progress", [value]);

/**
 * A named haptic effect: `tap`, `drop` or `win`.
 * @param {unknown} carlos
 * @param {"tap" | "drop" | "win"} effect
 * @returns {Promise<unknown>}
 */
export const vibrate = (carlos, effect) => call(carlos, "system.vibrate", [effect]);

/**
 * Ask carlOS to share a replay; a host without the call answers null.
 * @param {unknown} carlos
 * @param {unknown} replay
 * @returns {Promise<unknown>}
 */
export const share = (carlos, replay) => call(carlos, "games.share", [replay]);
