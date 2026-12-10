/**
 * @file Records the two previews the bundle ships: `previews/opening.json` is the first moves of a
 * won deal and `previews/finish.json` is that whole game ending in the automatic finish. It finds a
 * winning seed with the app's own rules and a small depth-first autoplay, then gives every move a
 * plausible human pause. The same seed, search and timings on every run make the files identical.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { seededRandom } from "../src/lib/cards.js";
import {
  applyMove, autoFinishMoves, autoFoundation, canAutoFinish,
  deal, isWon, legalMove, runFrom,
} from "../src/lib/klondike.js";
import { createReplay, record, validate } from "../src/lib/replay.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DRAW = 1;
const NODE_LIMIT = 10000;
const MOVE_LIMIT = 200;
const OPENING_MOVES = 25;
const PACE_SEED = 0x51ed270b;

/** @typedef {import("../src/lib/klondike.js").GameState} GameState */
/** @typedef {import("../src/lib/klondike.js").Move} Move */

/** @param {GameState} state @returns {string} */
const keyOf = (state) => JSON.stringify([state.stock, state.waste, state.foundations, state.tableau]);

/**
 * The next moves to try, best first: waste to a pile, then a run to a pile, and a draw last.
 * @param {GameState} state
 * @returns {{ move: Move, score: number }[]}
 */
const candidates = (state) => {
  /** @type {{ move: Move, score: number }[]} */
  const out = [];
  if (state.waste.length > 0)
    for (let pile = 0; pile < 7; pile += 1) {
      const move = /** @type {Move} */ ({ type: "move", from: { zone: "waste" }, to: { zone: "tableau", pile } });
      if (legalMove(state, move)) out.push({ move, score: 6 });
    }
  for (let fromPile = 0; fromPile < 7; fromPile += 1) {
    const entry = state.tableau[fromPile];
    const firstUp = entry.cards.length - entry.up;
    for (let index = firstUp; index < entry.cards.length; index += 1) {
      const run = runFrom(state, fromPile, index);
      if (run === null) continue;
      for (let toPile = 0; toPile < 7; toPile += 1) {
        if (toPile === fromPile) continue;
        const move = /** @type {Move} */ ({ type: "move", from: { zone: "tableau", pile: fromPile, index }, to: { zone: "tableau", pile: toPile } });
        if (!legalMove(state, move)) continue;
        const empty = state.tableau[toPile].cards.length === 0;
        if (empty && index === firstUp && firstUp === 0) continue;
        const exposes = index === firstUp && firstUp > 0;
        let score = run.length;
        if (exposes) score += 15;
        if (!empty) score += 8;
        if (empty) score -= 4;
        out.push({ move, score });
      }
    }
  }
  if (state.stock.length > 0 || state.waste.length > 0)
    out.push({ move: /** @type {Move} */ ({ type: "draw" }), score: state.stock.length > 0 ? -8 : -25 });
  out.sort((a, b) => b.score - a.score);
  return out;
};

/**
 * A won game from `seed`, or null when the search runs out.
 * @param {number} seed
 * @returns {Move[] | null}
 */
const solve = (seed) => {
  const seen = new Set();
  let nodes = 0;
  /** @type {{ state: GameState, path: Move[] }[]} */
  const stack = [{ state: deal(seed), path: [] }];
  while (stack.length > 0) {
    nodes += 1;
    if (nodes > NODE_LIMIT) return null;
    const frame = /** @type {{ state: GameState, path: Move[] }} */ (stack.pop());
    let state = frame.state;
    let path = frame.path;
    if (isWon(state)) return path;
    if (canAutoFinish(state)) {
      const finish = autoFinishMoves(state);
      if (finish !== null) return path.concat(finish);
    }
    const safe = autoFoundation(state, DRAW);
    if (safe.moves.length > 0) {
      state = safe.state;
      path = path.concat(safe.moves);
      if (isWon(state)) return path;
      if (canAutoFinish(state)) {
        const finish = autoFinishMoves(state);
        if (finish !== null) return path.concat(finish);
      }
    }
    const key = keyOf(state);
    if (seen.has(key)) continue;
    seen.add(key);
    const moves = candidates(state);
    for (let index = moves.length - 1; index >= 0; index -= 1)
      stack.push({ state: applyMove(state, moves[index].move, DRAW), path: path.concat([moves[index].move]) });
  }
  return null;
};

/**
 * The first seed whose winning game is short enough to watch.
 * @returns {{ seed: number, moves: Move[] }}
 */
const findGame = () => {
  for (let seed = 1; seed <= 500; seed += 1) {
    const moves = solve(seed);
    if (moves !== null && moves.length <= MOVE_LIMIT) return { seed, moves };
  }
  throw new Error("no winning deal found");
};

/**
 * `moves` as a replay with a deterministic 400-1200 ms pause after each one.
 * @param {number} seed
 * @param {Move[]} moves
 * @param {string} version
 * @returns {import("../src/lib/replay.js").Replay}
 */
const timed = (seed, moves, version) => {
  const random = seededRandom(PACE_SEED);
  let replay = createReplay(seed, DRAW, version);
  let at = 0;
  for (const move of moves) {
    at += 400 + Math.floor(random() * 801);
    replay = record(replay, move, at);
  }
  return replay;
};

const app = JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8"));
const version = String(app.version);
const game = findGame();
const opening = timed(game.seed, game.moves.slice(0, OPENING_MOVES), version);
const finish = timed(game.seed, game.moves, version);
for (const [name, replay] of [["opening", opening], ["finish", finish]]) {
  const result = validate(replay);
  if (!result.ok) throw new Error(`${name} does not validate: ${result.reason ?? ""}`);
  const folder = join(ROOT, "public", "previews");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, `${name}.json`), JSON.stringify(replay, null, 2) + "\n");
}
if (!validate(finish).won) throw new Error("finish replay does not win");
console.log(`seed ${game.seed}: ${game.moves.length} moves, opening ${opening.steps.length}, finish ${finish.steps.length}`);
