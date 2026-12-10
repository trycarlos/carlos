/**
 * @file A replay as plain JSON: the app, its version, the seed of a board, the level and question
 * setting, and the moves with the milliseconds since the board was dealt. `record` adds a move,
 * `forget` removes the last one, and `validate` plays a replay through the same rules the game
 * uses. No DOM and no clock.
 */
import { applyMove, isWon, legalMove, newGame } from "./minesweeper.js";

/** @typedef {import("./minesweeper.js").LevelId} LevelId */
/** @typedef {import("./minesweeper.js").Move} Move */
/** @typedef {import("./minesweeper.js").GameState} GameState */
/** @typedef {{ at: number, move: Move }} Step */
/** @typedef {{ v: 1, app: "minesweeper", version: string, seed: number, settings: { level: LevelId, questions: boolean }, steps: Step[] }} Replay */

/** The app id a replay names. */
export const APP_ID = "minesweeper";

/** The version a replay written now names. */
export const APP_VERSION = "1.0.0";

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** @param {unknown} value @returns {value is number} */
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

/** @param {unknown} value @returns {value is LevelId} */
const isLevel = (value) => value === "beginner" || value === "intermediate" || value === "expert";

/** @param {unknown} value @returns {value is Move} */
const isMove = (value) => {
  if (!isRecord(value)) return false;
  if (value.type !== "reveal" && value.type !== "flag" && value.type !== "chord") return false;
  return Number.isInteger(value.index);
};

/**
 * A new replay for `seed`, `level` and `questions`, naming `version`.
 * @param {number} seed
 * @param {LevelId} level
 * @param {boolean} questions
 * @param {string} [version]
 * @returns {Replay}
 */
export const createReplay = (seed, level, questions, version = APP_VERSION) => ({
  v: 1,
  app: "minesweeper",
  version,
  seed,
  settings: { level, questions },
  steps: [],
});

/**
 * `replay` with `move` appended as a step at `at` milliseconds since the board was dealt.
 * @param {Replay} replay
 * @param {Move} move
 * @param {number} at
 * @returns {Replay}
 */
export const record = (replay, move, at) => ({
  ...replay,
  steps: [...replay.steps, { at: Math.max(0, Math.round(at)), move }],
});

/**
 * `replay` without its last step.
 * @param {Replay} replay
 * @returns {Replay}
 */
export const forget = (replay) => ({ ...replay, steps: replay.steps.slice(0, -1) });

/**
 * Whether `value` is a replay this app can play: the right app and version shape, a seed, a level
 * and question setting, and steps whose times never go back and whose moves are legal. `won` is
 * whether the last move cleared the board.
 * @param {unknown} value
 * @returns {{ ok: boolean, reason?: string, won: boolean }}
 */
export const validate = (value) => {
  if (!isRecord(value)) return { ok: false, reason: "not a replay", won: false };
  if (value.v !== 1) return { ok: false, reason: "unknown replay version", won: false };
  if (value.app !== APP_ID) return { ok: false, reason: "not a minesweeper replay", won: false };
  if (typeof value.version !== "string" || value.version.length === 0)
    return { ok: false, reason: "unknown app version", won: false };
  if (!isNumber(value.seed) || !Number.isInteger(value.seed) || value.seed < 0)
    return { ok: false, reason: "not a board seed", won: false };
  if (!isRecord(value.settings) || !isLevel(value.settings.level) || typeof value.settings.questions !== "boolean")
    return { ok: false, reason: "not a level setting", won: false };
  if (!Array.isArray(value.steps)) return { ok: false, reason: "no moves", won: false };
  const level = value.settings.level;
  const questions = value.settings.questions;
  let state = newGame(level, value.seed);
  let previous = 0;
  for (const [index, step] of value.steps.entries()) {
    if (!isRecord(step) || !isNumber(step.at) || step.at < 0)
      return { ok: false, reason: `move ${index + 1} has no time`, won: false };
    if (step.at < previous)
      return { ok: false, reason: `move ${index + 1} goes back in time`, won: false };
    previous = step.at;
    const move = step.move;
    if (!isMove(move)) return { ok: false, reason: `move ${index + 1} is not a move`, won: false };
    try {
      if (!legalMove(state, move)) return { ok: false, reason: `move ${index + 1} is not legal`, won: false };
      state = applyMove(state, move, questions);
    } catch {
      return { ok: false, reason: `move ${index + 1} is not legal`, won: false };
    }
  }
  return { ok: true, won: isWon(state) };
};

/**
 * The board after every step whose time is `ms` or earlier. A replay is played through `validate`
 * first, so a step that does not fit is where the answer stops.
 * @param {Replay} replay
 * @param {number} ms
 * @returns {GameState}
 */
export const stateAt = (replay, ms) => {
  let state = newGame(replay.settings.level, replay.seed);
  for (const step of replay.steps) {
    if (step.at > ms) break;
    if (!legalMove(state, step.move)) break;
    state = applyMove(state, step.move, replay.settings.questions);
  }
  return state;
};

/**
 * The replay's board and each step as it lands, for playback; the first frame is the board itself.
 * @param {Replay} replay
 * @returns {Generator<{ at: number, move: Move | null, state: GameState }>}
 */
export function* frames(replay) {
  let state = newGame(replay.settings.level, replay.seed);
  yield { at: 0, move: null, state };
  for (const step of replay.steps) {
    if (!legalMove(state, step.move)) return;
    state = applyMove(state, step.move, replay.settings.questions);
    yield { at: step.at, move: step.move, state };
  }
}

/** @param {string} text @returns {string} */
const urlSafe = (text) => text.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

/** @param {string} text @returns {string} */
const padded = (text) => {
  const rest = text.length % 4;
  return rest === 0 ? text : text + "=".repeat(4 - rest);
};

/**
 * `replay` as URL-safe base64, for a link that carries the whole game.
 * @param {Replay} replay
 * @returns {string}
 */
export const toBase64 = (replay) => {
  const bytes = new TextEncoder().encode(JSON.stringify(replay));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return urlSafe(globalThis.btoa(binary));
};

/**
 * The replay a URL-safe base64 string carries, or null when it does not hold one.
 * @param {string} text
 * @returns {Replay | null}
 */
export const fromBase64 = (text) => {
  try {
    const binary = globalThis.atob(padded(text.replace(/-/g, "+").replace(/_/g, "/")));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const value = JSON.parse(new TextDecoder().decode(bytes));
    return /** @type {Replay} */ (value);
  } catch {
    return null;
  }
};
