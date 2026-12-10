/**
 * @file Records the two previews the bundle ships: `previews/opening.json` is the first moves of a
 * won deal and `previews/finish.json` is that whole game ending in the automatic finish. It finds a
 * winning seed with the app's own rules and a small depth-first autoplay, then gives every move a
 * plausible human pause. The same seed, search and timings on every run make the files identical.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { seededRandom } from "@carlos/games";
import { solve } from "../src/lib/solver.js";
import { createReplay, record, validate } from "../src/lib/replay.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DRAW = 1;
const NODE_LIMIT = 20000;
const MOVE_LIMIT = 200;
const OPENING_MOVES = 25;
const PACE_SEED = 0x51ed270b;

/** @typedef {import("../src/lib/klondike.js").Move} Move */

/**
 * The first seed whose winning game is short enough to watch.
 * @returns {{ seed: number, moves: Move[] }}
 */
const findGame = () => {
  for (let seed = 1; seed <= 500; seed += 1) {
    const moves = solve(seed, DRAW, { nodeLimit: NODE_LIMIT });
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
