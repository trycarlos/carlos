/**
 * @file Minesweeper's replay engine, configured on `@carlos/games`' generic one: the same plain
 * JSON shape earlier versions wrote, so old saves and previews still play, with the board's own
 * deal, apply, win and legality.
 */
import { createReplayEngine } from "@carlos/games";
import { applyMove, isWon, legalMove, newGame } from "./minesweeper.js";

/** @import { GameState, LevelId, Move } from "./minesweeper.js" */

/** @typedef {{ at: number, move: Move }} Step */
/** @typedef {{ v: 1, app: "minesweeper", version: string, seed: number, settings: { level: LevelId, questions: boolean, attempt?: number, guess?: boolean }, steps: Step[] }} Replay */

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** @param {unknown} value @returns {value is LevelId} */
const isLevel = (value) => value === "beginner" || value === "intermediate" || value === "expert";

/** @param {unknown} value @returns {value is Move} */
const isMove = (value) => {
  if (!isRecord(value)) return false;
  if (value.type !== "reveal" && value.type !== "flag" && value.type !== "chord") return false;
  return Number.isInteger(value.index);
};

/** @param {unknown} settings @returns {{ level: LevelId, questions: boolean, attempt: number, guess: boolean }} */
const settingsOf = (settings) => {
  const record = isRecord(settings) ? settings : {};
  return {
    level: isLevel(record.level) ? record.level : "beginner",
    questions: record.questions === true,
    attempt: Number.isInteger(record.attempt) && Number(record.attempt) >= 0 ? Number(record.attempt) : 0,
    guess: record.guess === true,
  };
};

/** @param {unknown} settings @returns {boolean} */
const isSettings = (settings) => {
  if (!isRecord(settings) || !isLevel(settings.level) || typeof settings.questions !== "boolean") return false;
  if (Object.hasOwn(settings, "attempt") && (!Number.isInteger(settings.attempt) || Number(settings.attempt) < 0)) return false;
  if (Object.hasOwn(settings, "guess") && typeof settings.guess !== "boolean") return false;
  return true;
};

const engine = createReplayEngine({
  app: "minesweeper",
  version: "1.2.0",
  deal: (seed, settings) => {
    const value = settingsOf(settings);
    const state = newGame(value.level, seed, value.attempt);
    return value.guess ? { ...state, guess: true } : state;
  },
  legal: (state, move) => isMove(move) && legalMove(/** @type {GameState} */ (state), move),
  apply: (state, move, settings) => applyMove(/** @type {GameState} */ (state), /** @type {Move} */ (move), settingsOf(settings).questions),
  isWon: (state) => isWon(/** @type {GameState} */ (state)),
  isSettings,
});

export const APP_ID = engine.APP_ID;
export const APP_VERSION = engine.APP_VERSION;

/**
 * A new replay for `seed`, `level` and `questions`, naming `version`.
 * @param {number} seed
 * @param {LevelId} level
 * @param {boolean} questions
 * @param {string} [version]
 * @returns {Replay}
 */
export const createReplay = (seed, level, questions, version) =>
  /** @type {Replay} */ (engine.createReplay(seed, { level, questions, attempt: 0, guess: false }, version));

/**
 * `replay` with `move` appended as a step at `at` milliseconds since the board was dealt.
 * @param {Replay} replay
 * @param {Move} move
 * @param {number} at
 * @returns {Replay}
 */
export const record = (replay, move, at) => /** @type {Replay} */ (engine.record(replay, move, at));

/**
 * `replay` without its last step.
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
 * The board after every step whose time is `ms` or earlier.
 * @param {Replay} replay
 * @param {number} ms
 * @returns {GameState}
 */
export const stateAt = (replay, ms) => /** @type {GameState} */ (engine.stateAt(replay, ms));

/**
 * The replay's board and each step as it lands, for playback.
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
