/**
 * @file Records the two previews the bundle ships: `previews/opening.json` is a first click and
 * some moves, and `previews/clear.json` is a whole won Beginner board. A small deterministic
 * solver opens the safe cells a board holds, and every move gets a plausible human pause. The same
 * seed and timings on every run make the files identical.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { seededRandom } from "../src/lib/rng.js";
import { LEVELS, isWon, newGame, revealCell } from "../src/lib/minesweeper.js";
import { createReplay, record, validate } from "../src/lib/replay.js";

/** @import { LevelId, Move } from "../src/lib/minesweeper.js" */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LEVEL = /** @type {LevelId} */ ("beginner");
const SEED = 1;
const OPENING_MOVES = 24;
const PACE_SEED = 0x51ed270b;

const level = LEVELS[LEVEL];
const FIRST = Math.floor(level.rows / 2) * level.cols + Math.floor(level.cols / 2);

/**
 * Every safe cell opened, from the first click outward, on the board `seed` deals.
 * @param {number} seed
 * @returns {Move[] | null}
 */
const solve = (seed) => {
  let state = revealCell(newGame(LEVEL, seed), FIRST);
  if (state.status !== "playing") return null;
  /** @type {Move[]} */
  const moves = [{ type: "reveal", index: FIRST }];
  while (!isWon(state)) {
    const next = state.revealed.findIndex((open, index) => !open && !state.mines[index]);
    if (next < 0) return null;
    state = revealCell(state, next);
    moves.push({ type: "reveal", index: next });
  }
  return moves;
};

/**
 * `moves` as a replay with a deterministic pause after each one.
 * @param {Move[]} moves
 * @param {string} version
 * @returns {import("../src/lib/replay.js").Replay}
 */
const timed = (moves, version) => {
  const random = seededRandom(PACE_SEED);
  let replay = createReplay(SEED, LEVEL, false, version);
  let at = 0;
  for (const move of moves) {
    at += 400 + Math.floor(random() * 501);
    replay = record(replay, move, at);
  }
  return replay;
};

const app = JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8"));
const version = String(app.version);
const moves = solve(SEED);
if (moves === null) throw new Error("no winning board found");
const openingMoves = moves.slice(0, Math.min(OPENING_MOVES, Math.max(1, moves.length - 1)));
const opening = timed(openingMoves, version);
const clear = timed(moves, version);
for (const [name, replay] of [["opening", opening], ["clear", clear]]) {
  const result = validate(replay);
  if (!result.ok) throw new Error(`${name} does not validate: ${result.reason ?? ""}`);
  const folder = join(ROOT, "public", "previews");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, `${name}.json`), JSON.stringify(replay, null, 2) + "\n");
}
if (!validate(clear).won) throw new Error("clear replay does not win");
console.log(`seed ${SEED}: ${moves.length} moves, opening ${opening.steps.length}, clear ${clear.steps.length}`);
