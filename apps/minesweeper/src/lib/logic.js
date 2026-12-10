/**
 * @file A Minesweeper logic solver: from the opening a board deals, it applies the deductions a
 * careful player can make without guessing, only ever using the numbers on opened cells. A number
 * whose unknown neighbours all must be mines flags them; one whose flags already match opens the
 * rest; and between two numbers sharing unknown cells, the difference is a fact. A board is
 * no-guess when this opens every safe cell.
 */
import { findFair } from "@carlos/games";
import { isWon, levelOf, neighboursOf, newGame, revealCell } from "./minesweeper.js";

/** @import { GameState } from "./minesweeper.js" */

/** @typedef {{ cells: number[], remaining: number }} Constraint */

/** @param {GameState} state @returns {GameState} */
const clone = (state) => ({
  level: state.level,
  seed: state.seed,
  first: state.first,
  placed: state.placed,
  attempt: state.attempt,
  guess: state.guess,
  mines: [...state.mines],
  counts: [...state.counts],
  revealed: [...state.revealed],
  marks: [...state.marks],
  status: state.status,
  exploded: state.exploded,
});

/**
 * Every opened number as a constraint: its unknown neighbours and the mines still to find there.
 * @param {GameState} state
 * @returns {Constraint[]}
 */
const constraintsOf = (state) => {
  const level = levelOf(state.level);
  /** @type {Constraint[]} */
  const out = [];
  for (let index = 0; index < state.revealed.length; index += 1) {
    if (!state.revealed[index]) continue;
    const around = neighboursOf(level, index);
    let flags = 0;
    /** @type {number[]} */
    const unknown = [];
    for (const neighbour of around)
      if (state.marks[neighbour] === 1) flags += 1;
      else if (!state.revealed[neighbour]) unknown.push(neighbour);
    if (unknown.length === 0) continue;
    out.push({ cells: unknown, remaining: state.counts[index] - flags });
  }
  return out;
};

/** @param {number[]} a @param {number[]} b @returns {boolean} */
const subset = (a, b) => {
  const set = new Set(b);
  return a.every((cell) => set.has(cell));
};

/**
 * Flag `cells` on `state`, keeping a clone.
 * @param {GameState} state
 * @param {number[]} cells
 * @returns {GameState}
 */
const flag = (state, cells) => {
  const next = clone(state);
  for (const cell of cells) if (!next.revealed[cell]) next.marks[cell] = 1;
  return next;
};

/**
 * Open `cells` on `state` with the board's own reveal (so zeros flood), keeping a clone.
 * @param {GameState} state
 * @param {number[]} cells
 * @returns {GameState}
 */
const open = (state, cells) => {
  let next = clone(state);
  for (const cell of cells) {
    if (next.revealed[cell] || next.marks[cell] === 1) continue;
    next = revealCell(next, cell);
    if (next.status === "lost") return next;
  }
  return next;
};

/**
 * Play the board out with logic alone. `state` is the board after its opening; `solved` is whether
 * every safe cell is open.
 * @param {GameState} state
 * @returns {{ state: GameState, solved: boolean }}
 */
export const solveBoard = (state) => {
  let current = clone(state);
  if (!current.placed) return { state: current, solved: false };
  let changed = true;
  while (changed && !isWon(current) && current.status === "playing") {
    changed = false;
    const constraints = constraintsOf(current);
    /** @type {Set<number>} */
    const mines = new Set();
    /** @type {Set<number>} */
    const safe = new Set();
    for (const constraint of constraints)
      if (constraint.remaining === constraint.cells.length) for (const cell of constraint.cells) mines.add(cell);
      else if (constraint.remaining === 0) for (const cell of constraint.cells) safe.add(cell);
    for (let a = 0; a < constraints.length; a += 1)
      for (let b = 0; b < constraints.length; b += 1) {
        if (a === b) continue;
        const first = constraints[a];
        const second = constraints[b];
        if (first.cells.length >= second.cells.length) continue;
        if (!subset(first.cells, second.cells)) continue;
        const rest = second.cells.filter((cell) => !first.cells.includes(cell));
        const need = second.remaining - first.remaining;
        if (need === 0) for (const cell of rest) safe.add(cell);
        else if (need === rest.length) for (const cell of rest) mines.add(cell);
      }
    if (mines.size > 0) {
      current = flag(current, [...mines]);
      changed = true;
    }
    if (safe.size > 0) {
      const before = current;
      current = open(current, [...safe]);
      if (current !== before) changed = true;
    }
  }
  return { state: current, solved: isWon(current) };
};

/**
 * Whether the logic solver opens every safe cell from the board's opening.
 * @param {GameState} state
 * @returns {boolean}
 */
export const isNoGuess = (state) => solveBoard(state).solved;

/**
 * A board for `level` and `seed` whose opening on `first` logic can finish, or the last candidate
 * when the budget runs out (with `guess` set, so the game can say so). `tries` is how many boards
 * were made.
 * @param {{ level: import("./minesweeper.js").LevelId, seed: number, first: number, budgetMs?: number, now?: () => number }} options
 * @returns {{ state: GameState, fair: boolean, tries: number }}
 */
export const makeNoGuess = ({ level, seed, first, budgetMs = 400, now }) => {
  const search = findFair({
    make: (attempt) => revealCell(newGame(level, seed, attempt), first),
    isFair: (state) => isNoGuess(/** @type {GameState} */ (state)),
    budgetMs,
    now,
  });
  let state = /** @type {GameState | undefined} */ (search.value);
  if (state === undefined) state = revealCell(newGame(level, seed, 0), first);
  if (!search.fair) state = { ...state, guess: true };
  return { state, fair: search.fair, tries: search.tries };
};
