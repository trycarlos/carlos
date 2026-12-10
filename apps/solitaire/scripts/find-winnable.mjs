/**
 * @file Finds the seeds the deterministic solver wins, for Draw 1 and Draw 3, and writes them to
 * `src/lib/winnable.js` as two compact delta-encoded lists. A seed the solver wins is a proof of a
 * winnable deal. Deterministic: the same seeds and limits write the same file on every run.
 *
 * Usage: node scripts/find-winnable.mjs [target] [nodeLimit] [maxSeed]
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { encodeSeeds } from "@carlos/games";
import { solve } from "../src/lib/solver.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TARGET = Number.parseInt(process.argv[2] ?? "2000", 10);
const NODE_LIMIT = Number.parseInt(process.argv[3] ?? "2500", 10);
const MAX_SEED = Number.parseInt(process.argv[4] ?? "40000", 10);

/**
 * The first `target` seeds from 1 upward that the solver wins at `draw`.
 * @param {1 | 3} draw
 * @returns {number[]}
 */
const findSeeds = (draw) => {
  /** @type {number[]} */
  const seeds = [];
  const started = Date.now();
  for (let seed = 1; seed <= MAX_SEED && seeds.length < TARGET; seed += 1)
    if (solve(seed, draw, { nodeLimit: NODE_LIMIT }) !== null) seeds.push(seed);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`draw ${draw}: ${seeds.length} seeds up to ${seeds[seeds.length - 1] ?? 0} in ${seconds}s`);
  return seeds;
};

const drawOne = findSeeds(1);
const drawThree = findSeeds(3);

const module = `/**
 * @file Klondike deals the deterministic solver wins, per draw mode, found by
 * scripts/find-winnable.mjs. Each list is a compact delta encoding of the seeds, read with
 * \`winnableSeeds\` or passed straight to \`pickFair\`.
 */
import { decodeSeeds } from "@carlos/games";

const DRAW_ONE = "${encodeSeeds(drawOne)}";
const DRAW_THREE = "${encodeSeeds(drawThree)}";

/**
 * The winnable seeds for a draw mode, as an array.
 * @param {1 | 3} draw
 * @returns {number[]}
 */
export const winnableSeeds = (draw) => decodeSeeds(draw === 1 ? DRAW_ONE : DRAW_THREE);

/** The two compact lists, for \`pickFair\`. */
export const WINNABLE = Object.freeze({ 1: DRAW_ONE, 3: DRAW_THREE });
`;

writeFileSync(join(ROOT, "src", "lib", "winnable.js"), module);
console.log(`wrote src/lib/winnable.js with ${drawOne.length} draw-1 and ${drawThree.length} draw-3 seeds`);
