/**
 * @file Minesweeper's rules as plain functions over a plain state: the three levels, the board the
 * first click seeds, revealing with its flood fill, flags and questions, chord, the win and the
 * loss, and the state a save keeps. No DOM, no clock.
 */
import { seededRandom } from "@carlos/games";
import { floodFill, neighboursOf as gridNeighbours } from "@carlos/games/grid";

/** @typedef {"beginner" | "intermediate" | "expert"} LevelId */
/** @typedef {{ id: LevelId, name: string, rows: number, cols: number, mines: number }} Level */
/** @typedef {0 | 1 | 2} Mark */
/** @typedef {{ level: LevelId, seed: number, first: number, placed: boolean, attempt: number, guess: boolean, mines: boolean[], counts: number[], revealed: boolean[], marks: Mark[], status: "playing" | "won" | "lost", exploded: number }} GameState */
/** @typedef {{ type: "reveal", index: number } | { type: "flag", index: number } | { type: "chord", index: number }} Move */

/** The three levels, by id. @type {Readonly<Record<LevelId, Level>>} */
export const LEVELS = Object.freeze({
  beginner: Object.freeze({ id: "beginner", name: "Beginner", rows: 9, cols: 9, mines: 10 }),
  intermediate: Object.freeze({ id: "intermediate", name: "Intermediate", rows: 16, cols: 16, mines: 40 }),
  expert: Object.freeze({ id: "expert", name: "Expert", rows: 16, cols: 30, mines: 99 }),
});

/** @param {unknown} id @returns {Level} */
export const levelOf = (id) => (typeof id === "string" && id in LEVELS ? LEVELS[/** @type {LevelId} */ (id)] : LEVELS.beginner);

/** @param {Level} level @returns {number} */
export const sizeOf = (level) => level.rows * level.cols;

/**
 * A seed of the game's seed and its first cell, so each first click deals its own board.
 * @param {number} seed
 * @param {number} first
 * @param {number} [salt]
 * @returns {number}
 */
export const mixSeed = (seed, first, salt = 0) => {
  let value = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
  value = (value ^ Math.imul(first + 1, 0x85ebca6b)) >>> 0;
  value = (value ^ (value >>> 16)) >>> 0;
  value = Math.imul(value, 0x7feb352d) >>> 0;
  value = (value ^ (value >>> 15)) >>> 0;
  return value === 0 ? 0x9e3779b9 : value;
};

/**
 * The cells around `index` on `level`'s board, as their indices.
 * @param {Level} level
 * @param {number} index
 * @returns {number[]}
 */
export const neighboursOf = (level, index) => gridNeighbours(index, { rows: level.rows, cols: level.cols });

/**
 * A fresh board for `levelId` and `seed`, with no mines until the first click places them. `attempt`
 * picks which board the no-guess search settled on, so a replay can make the same one again.
 * @param {LevelId} levelId
 * @param {number} seed
 * @param {number} [attempt]
 * @returns {GameState}
 */
export const newGame = (levelId, seed, attempt = 0) => {
  const level = levelOf(levelId);
  const size = sizeOf(level);
  return {
    level: level.id,
    seed: seed >>> 0,
    first: -1,
    placed: false,
    attempt: attempt >>> 0,
    guess: false,
    mines: Array.from({ length: size }, () => false),
    counts: Array.from({ length: size }, () => 0),
    revealed: Array.from({ length: size }, () => false),
    marks: Array.from({ length: size }, () => /** @type {Mark} */ (0)),
    status: "playing",
    exploded: -1,
  };
};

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
 * `state` with its mines placed away from its `first` cell and that cell's neighbours, so the
 * first click always opens an area. Asking twice answers the same board.
 * @param {GameState} state
 * @returns {GameState}
 */
export const placeMines = (state) => {
  if (state.placed) return state;
  const level = levelOf(state.level);
  const size = sizeOf(level);
  const first = state.first >= 0 ? state.first : 0;
  const safe = new Set([first, ...neighboursOf(level, first)]);
  /** @type {number[]} */
  let candidates = [];
  for (let index = 0; index < size; index += 1) if (!safe.has(index)) candidates.push(index);
  if (candidates.length < level.mines) {
    candidates = [];
    for (let index = 0; index < size; index += 1) if (index !== first) candidates.push(index);
  }
  const salt = state.attempt === 0 ? level.mines : mixSeed(level.mines, state.attempt);
  const random = seededRandom(mixSeed(state.seed, first, salt));
  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const held = candidates[index];
    candidates[index] = candidates[swap];
    candidates[swap] = held;
  }
  const mines = Array.from({ length: size }, () => false);
  for (const index of candidates.slice(0, level.mines)) mines[index] = true;
  const counts = Array.from({ length: size }, () => 0);
  for (let index = 0; index < size; index += 1) {
    let count = 0;
    for (const neighbour of neighboursOf(level, index)) if (mines[neighbour]) count += 1;
    counts[index] = count;
  }
  return { ...clone(state), first, placed: true, mines, counts };
};

/** @param {GameState} state @returns {GameState} */
const settle = (state) => {
  let safe = 0;
  let open = 0;
  for (let index = 0; index < state.revealed.length; index += 1) {
    if (!state.mines[index]) safe += 1;
    if (state.revealed[index] && !state.mines[index]) open += 1;
  }
  return open >= safe ? { ...state, status: /** @type {"won"} */ ("won") } : state;
};

/** @param {Level} level @param {number} index @returns {boolean} */
const inRange = (level, index) => Number.isInteger(index) && index >= 0 && index < sizeOf(level);

/**
 * `state` after a reveal on `index`: mines are placed on the first one, a mine ends the game, and a
 * zero floods its neighbours. A revealed, flagged or out-of-range cell is left as it is.
 * @param {GameState} state
 * @param {number} index
 * @returns {GameState}
 */
export const revealCell = (state, index) => {
  const level = levelOf(state.level);
  if (state.status !== "playing" || !inRange(level, index)) return state;
  if (state.revealed[index] || state.marks[index] === 1) return state;
  const placed = state.placed ? state : placeMines({ ...state, first: index });
  if (placed.mines[index]) {
    const revealed = [...placed.revealed];
    revealed[index] = true;
    return { ...placed, revealed, status: "lost", exploded: index };
  }
  const revealed = [...placed.revealed];
  revealed[index] = true;
  if (placed.counts[index] === 0) {
    const shape = { rows: level.rows, cols: level.cols };
    const region = floodFill(index, shape, (cell) => !placed.mines[cell] && placed.counts[cell] === 0);
    for (const cell of region) {
      revealed[cell] = true;
      for (const neighbour of neighboursOf(level, cell)) if (!placed.mines[neighbour]) revealed[neighbour] = true;
    }
  }
  return settle({ ...placed, revealed });
};

/**
 * `state` with `index` marked: a flag; with question marks on, a flag, then a question, then
 * nothing. A revealed cell keeps its face.
 * @param {GameState} state
 * @param {number} index
 * @param {boolean} [questions]
 * @returns {GameState}
 */
export const flagCell = (state, index, questions = false) => {
  const level = levelOf(state.level);
  if (state.status !== "playing" || !inRange(level, index) || state.revealed[index]) return state;
  const marks = [...state.marks];
  const now = marks[index];
  marks[index] = /** @type {Mark} */ (questions ? (now === 0 ? 1 : now === 1 ? 2 : 0) : now === 1 ? 0 : 1);
  return { ...state, marks };
};

/**
 * `state` after a chord on a revealed number whose flagged neighbours match it: every neighbour
 * that is not flagged is revealed. Otherwise the state is unchanged.
 * @param {GameState} state
 * @param {number} index
 * @returns {GameState}
 */
export const chordCell = (state, index) => {
  const level = levelOf(state.level);
  if (state.status !== "playing" || !inRange(level, index)) return state;
  if (!state.revealed[index] || state.counts[index] <= 0) return state;
  const around = neighboursOf(level, index);
  let flags = 0;
  for (const neighbour of around) if (state.marks[neighbour] === 1) flags += 1;
  if (flags !== state.counts[index]) return state;
  let next = state;
  let changed = false;
  for (const neighbour of around) {
    if (next.revealed[neighbour] || next.marks[neighbour] === 1) continue;
    next = revealCell(next, neighbour);
    changed = true;
    if (next.status !== "playing") break;
  }
  return changed ? next : state;
};

/** @param {GameState} state @returns {boolean} */
export const isWon = (state) => state.status === "won";

/** @param {GameState} state @returns {boolean} */
export const isLost = (state) => state.status === "lost";

/** @param {GameState} state @returns {number} */
export const minesLeft = (state) => {
  const level = levelOf(state.level);
  let flags = 0;
  for (const mark of state.marks) if (mark === 1) flags += 1;
  return level.mines - flags;
};

/** @param {GameState} state @returns {number} */
export const revealedCount = (state) => state.revealed.reduce((total, open) => total + (open ? 1 : 0), 0);

/**
 * Whether `move` may be played on `state` now.
 * @param {GameState} state
 * @param {Move} move
 * @returns {boolean}
 */
export const legalMove = (state, move) => {
  const level = levelOf(state.level);
  if (state.status !== "playing" || !inRange(level, move.index)) return false;
  if (move.type === "reveal") return !state.revealed[move.index] && state.marks[move.index] !== 1;
  if (move.type === "flag") return !state.revealed[move.index];
  return state.revealed[move.index] && state.counts[move.index] > 0;
};

/**
 * The state after `move`; the caller has checked `legalMove`.
 * @param {GameState} state
 * @param {Move} move
 * @param {boolean} [questions]
 * @returns {GameState}
 */
export const applyMove = (state, move, questions = false) => {
  if (move.type === "reveal") return revealCell(state, move.index);
  if (move.type === "flag") return flagCell(state, move.index, questions);
  return chordCell(state, move.index);
};

/**
 * The state as a save keeps it: plain arrays and objects only.
 * @param {GameState} state
 * @returns {GameState}
 */
export const serialize = (state) => clone(state);

/** @param {unknown} value @returns {value is boolean[]} */
const isBools = (value) => Array.isArray(value) && value.every((entry) => typeof entry === "boolean");

/** @param {unknown} value @returns {value is number[]} */
const isCounts = (value) => Array.isArray(value) && value.every((entry) => typeof entry === "number" && Number.isInteger(entry) && entry >= 0 && entry <= 8);

/** @param {unknown} value @returns {value is Mark[]} */
const isMarks = (value) => Array.isArray(value) && value.every((entry) => entry === 0 || entry === 1 || entry === 2);

/**
 * A state read back from a save, or null when it is not a complete board of its level.
 * @param {unknown} value
 * @returns {GameState | null}
 */
export const deserialize = (value) => {
  if (typeof value !== "object" || value === null) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  const level = levelOf(record.level);
  const size = sizeOf(level);
  if (record.level !== level.id) return null;
  if (typeof record.seed !== "number" || !Number.isInteger(record.seed) || record.seed < 0) return null;
  if (typeof record.first !== "number" || !Number.isInteger(record.first) || record.first < -1 || record.first >= size) return null;
  if (typeof record.placed !== "boolean") return null;
  const attempt = typeof record.attempt === "number" && Number.isInteger(record.attempt) && record.attempt >= 0 ? record.attempt : 0;
  const guess = record.guess === true;
  if (!isBools(record.mines) || !isCounts(record.counts) || !isBools(record.revealed) || !isMarks(record.marks)) return null;
  if (record.mines.length !== size || record.counts.length !== size || record.revealed.length !== size || record.marks.length !== size) return null;
  if (record.status !== "playing" && record.status !== "won" && record.status !== "lost") return null;
  if (typeof record.exploded !== "number" || !Number.isInteger(record.exploded)) return null;
  return {
    level: level.id,
    seed: record.seed,
    first: record.first,
    placed: record.placed,
    attempt,
    guess,
    mines: [...record.mines],
    counts: [...record.counts],
    revealed: [...record.revealed],
    marks: [...record.marks],
    status: record.status,
    exploded: record.exploded,
  };
};
