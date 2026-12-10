/**
 * @file Klondike's replay engine, configured on `@carlos/games`' generic one: the same plain JSON
 * shape version 1.2.0 wrote, so old saves and previews still play, with the app's own deal, apply,
 * win and legality.
 */
import { createReplayEngine } from "@carlos/games";
import { applyMove, deal, isWon, legalMove } from "./klondike.js";

/** @import { GameState, Move } from "./klondike.js" */

/** @typedef {{ at: number, move: Move }} Step */
/** @typedef {{ v: 1, app: "solitaire", version: string, seed: number, settings: { draw: 1 | 3 }, steps: Step[] }} Replay */

/** @param {unknown} settings @returns {1 | 3} */
const drawOf = (settings) => (typeof settings === "object" && settings !== null && Reflect.get(settings, "draw") === 1 ? 1 : 3);

const engine = createReplayEngine({
  app: "solitaire",
  version: "1.3.0",
  deal: (seed) => deal(seed),
  legal: (state, move) => legalMove(/** @type {GameState} */ (state), /** @type {Move} */ (move)),
  apply: (state, move, settings) => applyMove(/** @type {GameState} */ (state), /** @type {Move} */ (move), drawOf(settings)),
  isWon: (state) => isWon(/** @type {GameState} */ (state)),
  isSettings: (settings) => typeof settings === "object" && settings !== null && (Reflect.get(settings, "draw") === 1 || Reflect.get(settings, "draw") === 3),
});

export const APP_ID = engine.APP_ID;
export const APP_VERSION = engine.APP_VERSION;

/**
 * A new replay for `seed` with `draw`, naming `version`.
 * @param {number} seed
 * @param {1 | 3} draw
 * @param {string} [version]
 * @returns {Replay}
 */
export const createReplay = (seed, draw, version) => /** @type {Replay} */ (engine.createReplay(seed, { draw }, version));

/**
 * `replay` with `move` appended as a step at `at` milliseconds since the deal.
 * @param {Replay} replay
 * @param {Move} move
 * @param {number} at
 * @returns {Replay}
 */
export const record = (replay, move, at) => /** @type {Replay} */ (engine.record(replay, move, at));

/**
 * `replay` without its last step, which is how an undo is recorded.
 * @param {Replay} replay
 * @returns {Replay}
 */
export const forget = (replay) => /** @type {Replay} */ (engine.forget(replay));

/**
 * Whether `value` is a replay this app can play.
 * @param {unknown} value
 * @returns {{ ok: boolean, reason?: string, won: boolean }}
 */
export const validate = (value) => engine.validate(value);

/**
 * The deal after every step whose time is `ms` or earlier.
 * @param {Replay} replay
 * @param {number} ms
 * @returns {GameState}
 */
export const stateAt = (replay, ms) => /** @type {GameState} */ (engine.stateAt(replay, ms));

/**
 * The replay's deal and each step as it lands, for playback.
 * @param {Replay} replay
 * @returns {Generator<{ at: number, move: Move | null, state: GameState }>}
 */
export function* frames(replay) {
  for (const frame of engine.frames(replay)) yield /** @type {{ at: number, move: Move | null, state: GameState }} */ (frame);
}

/**
 * `replay` as URL-safe base64.
 * @param {Replay} replay
 * @returns {string}
 */
export const toBase64 = (replay) => engine.toBase64(replay);

/**
 * The replay a URL-safe base64 string carries, or null.
 * @param {string} text
 * @returns {Replay | null}
 */
export const fromBase64 = (text) => /** @type {Replay | null} */ (engine.fromBase64(text));
