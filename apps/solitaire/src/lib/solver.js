/**
 * @file A deterministic Klondike solver: a depth-first search over the deals' legal moves, best
 * first, sending every safe card home as it goes and finishing automatically when it can. A solved
 * deal is a proof that the seed is winnable; the search is capped by nodes (and optionally time) so
 * an unwinnable or stubborn deal cannot hold the build. The same seed, draw and limits answer the
 * same moves on every run.
 */
import {
  applyMove, autoFinishMoves, autoFoundation, canAutoFinish,
  deal, isWon, legalMove, runFrom,
} from "./klondike.js";

/** @import { GameState, Move } from "./klondike.js" */

/** @typedef {{ nodeLimit?: number, timeLimitMs?: number, now?: () => number }} Limits */
/** @typedef {{ state: GameState, parent: Node | null, move: Move | null }} Node */

/** @param {GameState} state @returns {string} */
export const stateKey = (state) => JSON.stringify([state.stock, state.waste, state.foundations, state.tableau]);

/**
 * The next moves to try, best first: waste to a pile, then a run to a pile, and a draw last.
 * @param {GameState} state
 * @returns {{ move: Move, score: number }[]}
 */
export const candidates = (state) => {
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
        const exposes = index === firstUp && firstUp > 0;
        if (empty && index === 0) continue;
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
 * The moves from the root to `node`, in play order.
 * @param {Node} node
 * @returns {Move[]}
 */
const pathOf = (node) => {
  /** @type {Move[]} */
  const moves = [];
  let current = node;
  while (current.move !== null) {
    moves.push(current.move);
    current = /** @type {Node} */ (current.parent);
  }
  return moves.reverse();
};

/**
 * A won game from `seed` at `draw`, or null when the search runs out. `nodeLimit` caps the search
 * and `timeLimitMs` stops it after that many milliseconds (0 means no time cap).
 * @param {number} seed
 * @param {1 | 3} [draw]
 * @param {Limits} [limits]
 * @returns {Move[] | null}
 */
export const solve = (seed, draw = 1, { nodeLimit = 20000, timeLimitMs = 0, now = Date.now } = {}) => {
  const start = now();
  const seen = new Set();
  let nodes = 0;
  /** @type {Node[]} */
  const stack = [{ state: deal(seed), parent: null, move: null }];
  while (stack.length > 0) {
    nodes += 1;
    if (nodes > nodeLimit) return null;
    if (timeLimitMs > 0 && nodes % 64 === 0 && now() - start > timeLimitMs) return null;
    const frame = /** @type {Node} */ (stack.pop());
    if (isWon(frame.state)) return pathOf(frame);
    if (canAutoFinish(frame.state)) {
      const finish = autoFinishMoves(frame.state);
      if (finish !== null) return pathOf(frame).concat(finish);
    }
    const safe = autoFoundation(frame.state, draw);
    let base = frame;
    for (const move of safe.moves) base = { state: safe.state, parent: base, move };
    const state = base.state;
    if (isWon(state)) return pathOf(base);
    if (canAutoFinish(state)) {
      const finish = autoFinishMoves(state);
      if (finish !== null) return pathOf(base).concat(finish);
    }
    const key = stateKey(state);
    if (seen.has(key)) continue;
    seen.add(key);
    const moves = candidates(state);
    let room = nodeLimit - nodes - stack.length;
    for (let index = moves.length - 1; index >= 0 && room > 0; index -= 1) {
      stack.push({ state: applyMove(state, moves[index].move, draw), parent: base, move: moves[index].move });
      room -= 1;
    }
  }
  return null;
};
