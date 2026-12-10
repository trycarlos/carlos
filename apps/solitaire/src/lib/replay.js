/**
 * @file A replay as plain JSON: the app, its version, the seed of a deal, the draw setting and the
 * moves with the milliseconds since the deal. `record` adds a move, `forget` removes the last one
 * (an undo is not a step of its own), and `validate` plays a replay through the same rules the game
 * uses. No DOM and no clock.
 */
import { applyMove, deal, isWon, legalMove } from "./klondike.js";

/** @typedef {import("./klondike.js").Move} Move */
/** @typedef {{ at: number, move: Move }} Step */
/** @typedef {{ v: 1, app: "solitaire", version: string, seed: number, settings: { draw: 1 | 3 }, steps: Step[] }} Replay */

/** The app id a replay names. */
export const APP_ID = "solitaire";

/** The version a replay written now names. */
export const APP_VERSION = "1.2.0";

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** @param {unknown} value @returns {value is number} */
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

/** @param {unknown} value @returns {value is 1 | 3} */
const isDraw = (value) => value === 1 || value === 3;

/**
 * A new replay for `seed` with `draw`, naming `version`.
 * @param {number} seed
 * @param {1 | 3} draw
 * @param {string} [version]
 * @returns {Replay}
 */
export const createReplay = (seed, draw, version = APP_VERSION) => ({
  v: 1,
  app: "solitaire",
  version,
  seed,
  settings: { draw },
  steps: [],
});

/**
 * `replay` with `move` appended as a step at `at` milliseconds since the deal.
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
 * `replay` without its last step, which is how an undo is recorded: the move it undid disappears.
 * @param {Replay} replay
 * @returns {Replay}
 */
export const forget = (replay) => ({ ...replay, steps: replay.steps.slice(0, -1) });

/**
 * Whether `value` is a replay this app can play: the right app and version shape, a seed, a draw
 * setting, and steps whose times never go back and whose moves are legal. `won` is whether the
 * last move left every card home.
 * @param {unknown} value
 * @returns {{ ok: boolean, reason?: string, won: boolean }}
 */
export const validate = (value) => {
  if (!isRecord(value)) return { ok: false, reason: "not a replay", won: false };
  if (value.v !== 1) return { ok: false, reason: "unknown replay version", won: false };
  if (value.app !== APP_ID) return { ok: false, reason: "not a solitaire replay", won: false };
  if (typeof value.version !== "string" || value.version.length === 0)
    return { ok: false, reason: "unknown app version", won: false };
  if (!isNumber(value.seed) || !Number.isInteger(value.seed) || value.seed < 0)
    return { ok: false, reason: "not a deal seed", won: false };
  if (!isRecord(value.settings) || !isDraw(value.settings.draw))
    return { ok: false, reason: "not a draw setting", won: false };
  if (!Array.isArray(value.steps)) return { ok: false, reason: "no moves", won: false };
  const draw = value.settings.draw;
  let state = deal(value.seed);
  let previous = 0;
  for (const [index, step] of value.steps.entries()) {
    if (!isRecord(step) || !isNumber(step.at) || step.at < 0)
      return { ok: false, reason: `move ${index + 1} has no time`, won: false };
    if (step.at < previous)
      return { ok: false, reason: `move ${index + 1} goes back in time`, won: false };
    previous = step.at;
    const move = step.move;
    if (!isRecord(move)) return { ok: false, reason: `move ${index + 1} is not a move`, won: false };
    try {
      if (!legalMove(state, /** @type {Move} */ (move)))
        return { ok: false, reason: `move ${index + 1} is not legal`, won: false };
      state = applyMove(state, /** @type {Move} */ (move), draw);
    } catch {
      return { ok: false, reason: `move ${index + 1} is not legal`, won: false };
    }
  }
  return { ok: true, won: isWon(state) };
};

/**
 * The deal after every step whose time is `ms` or earlier. A replay is played through `validate`
 * first, so a step that does not fit is where the answer stops.
 * @param {Replay} replay
 * @param {number} ms
 * @returns {import("./klondike.js").GameState}
 */
export const stateAt = (replay, ms) => {
  let state = deal(replay.seed);
  for (const step of replay.steps) {
    if (step.at > ms) break;
    if (!legalMove(state, step.move)) break;
    state = applyMove(state, step.move, replay.settings.draw);
  }
  return state;
};

/**
 * The replay's deal and each step as it lands, for playback; the first frame is the deal itself.
 * @param {Replay} replay
 * @returns {Generator<{ at: number, move: Move | null, state: import("./klondike.js").GameState }>}
 */
export function* frames(replay) {
  let state = deal(replay.seed);
  yield { at: 0, move: null, state };
  for (const step of replay.steps) {
    if (!legalMove(state, step.move)) return;
    state = applyMove(state, step.move, replay.settings.draw);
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
