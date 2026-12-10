/**
 * @file The generic replay engine: a replay as plain JSON (the app, its version, the seed of a
 * deal, the game's settings and the moves with the milliseconds since the deal). `record` adds a
 * move, `forget` removes the last one (an undo is not a step of its own), and `validate` plays a
 * replay through the game's own `deal` and `apply` and asks its `isWon`. No DOM and no clock.
 */

/** @typedef {{ at: number, move: unknown }} Step */
/** @typedef {{ v: 1, app: string, version: string, seed: number, settings: unknown, steps: Step[] }} Replay */
/** @typedef {{ deal: (seed: number, settings: unknown) => unknown, apply: (state: unknown, move: unknown, settings: unknown) => unknown, isWon: (state: unknown) => boolean, legal?: ((state: unknown, move: unknown) => boolean) | null, isSettings?: ((settings: unknown) => boolean) | null }} Game */

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** @param {unknown} value @returns {value is number} */
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

/** @param {string} text @returns {string} */
const urlSafe = (text) => text.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

/** @param {string} text @returns {string} */
const padded = (text) => {
  const rest = text.length % 4;
  return rest === 0 ? text : text + "=".repeat(4 - rest);
};

/**
 * A replay engine for one game: `deal(seed, settings)` makes its starting state, `apply(state,
 * move, settings)` plays one move, `isWon(state)` says whether the last move won, and `legal`
 * optionally refuses a move before it is played.
 * @param {{ app: string, version: string } & Game} game
 */
export const createReplayEngine = ({ app, version, deal, apply, isWon, legal = null, isSettings = null }) => {
  /**
   * A new replay for `seed` and `settings`, naming `namedVersion`.
   * @param {number} seed
   * @param {unknown} settings
   * @param {string} [namedVersion]
   * @returns {Replay}
   */
  const createReplay = (seed, settings, namedVersion = version) => ({ v: 1, app, version: namedVersion, seed, settings, steps: [] });

  /**
   * `replay` with `move` appended as a step at `at` milliseconds since the deal.
   * @param {Replay} replay
   * @param {unknown} move
   * @param {number} at
   * @returns {Replay}
   */
  const record = (replay, move, at) => ({
    ...replay,
    steps: [...replay.steps, { at: Math.max(0, Math.round(at)), move }],
  });

  /**
   * `replay` without its last step, which is how an undo is recorded: the move it undid disappears.
   * @param {Replay} replay
   * @returns {Replay}
   */
  const forget = (replay) => ({ ...replay, steps: replay.steps.slice(0, -1) });

  /**
   * Whether `value` is a replay this game can play: the right app and version shape, a seed, a
   * settings object, and steps whose times never go back and whose moves are legal. `won` is whether
   * the last move left the game won.
   * @param {unknown} value
   * @returns {{ ok: boolean, reason?: string, won: boolean }}
   */
  const validate = (value) => {
    if (!isRecord(value)) return { ok: false, reason: "not a replay", won: false };
    if (value.v !== 1) return { ok: false, reason: "unknown replay version", won: false };
    if (value.app !== app) return { ok: false, reason: "not a " + app + " replay", won: false };
    if (typeof value.version !== "string" || value.version.length === 0)
      return { ok: false, reason: "unknown app version", won: false };
    if (!isNumber(value.seed) || !Number.isInteger(value.seed) || value.seed < 0)
      return { ok: false, reason: "not a deal seed", won: false };
    if (!isRecord(value.settings)) return { ok: false, reason: "not a settings object", won: false };
    if (isSettings !== null && !isSettings(value.settings))
      return { ok: false, reason: "not a settings object", won: false };
    if (!Array.isArray(value.steps)) return { ok: false, reason: "no moves", won: false };
    const settings = value.settings;
    let state = deal(value.seed, settings);
    let previous = 0;
    for (const [index, step] of value.steps.entries()) {
      if (!isRecord(step) || !isNumber(step.at) || step.at < 0)
        return { ok: false, reason: `move ${index + 1} has no time`, won: false };
      if (step.at < previous)
        return { ok: false, reason: `move ${index + 1} goes back in time`, won: false };
      previous = step.at;
      const move = step.move;
      try {
        if (legal !== null && !legal(state, move))
          return { ok: false, reason: `move ${index + 1} is not legal`, won: false };
        state = apply(state, move, settings);
      } catch {
        return { ok: false, reason: `move ${index + 1} is not legal`, won: false };
      }
    }
    return { ok: true, won: isWon(state) };
  };

  /**
   * The state after every step whose time is `ms` or earlier. A replay is played through `validate`
   * first, so a step that does not fit is where the answer stops.
   * @param {Replay} replay
   * @param {number} ms
   * @returns {unknown}
   */
  const stateAt = (replay, ms) => {
    let state = deal(replay.seed, replay.settings);
    for (const step of replay.steps) {
      if (step.at > ms) break;
      if (legal !== null && !legal(state, step.move)) break;
      state = apply(state, step.move, replay.settings);
    }
    return state;
  };

  /**
   * The replay's deal and each step as it lands, for playback; the first frame is the deal itself.
   * @param {Replay} replay
   * @returns {Generator<{ at: number, move: unknown | null, state: unknown }>}
   */
  function* frames(replay) {
    let state = deal(replay.seed, replay.settings);
    yield { at: 0, move: null, state };
    for (const step of replay.steps) {
      if (legal !== null && !legal(state, step.move)) return;
      state = apply(state, step.move, replay.settings);
      yield { at: step.at, move: step.move, state };
    }
  }

  /**
   * `replay` as URL-safe base64, for a link that carries the whole game.
   * @param {Replay} replay
   * @returns {string}
   */
  const toBase64 = (replay) => {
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
  const fromBase64 = (text) => {
    try {
      const binary = globalThis.atob(padded(text.replace(/-/g, "+").replace(/_/g, "/")));
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
      const value = JSON.parse(new TextDecoder().decode(bytes));
      return /** @type {Replay} */ (value);
    } catch {
      return null;
    }
  };

  return { APP_ID: app, APP_VERSION: version, createReplay, record, forget, validate, stateAt, frames, toBase64, fromBase64 };
};
