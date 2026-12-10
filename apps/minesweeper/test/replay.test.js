import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { applyMove, isWon, newGame } from "../src/lib/minesweeper.js";
import { createReplay, fromBase64, record, stateAt, toBase64, validate } from "../src/lib/replay.js";

/**
 * A replay that clears the beginner board at `seed` by opening every safe cell.
 * @param {number} seed
 * @returns {import("../src/lib/replay.js").Replay}
 */
const winningReplay = (seed) => {
  let state = newGame("beginner", seed);
  let replay = createReplay(seed, "beginner", false);
  let at = 0;
  const first = 40;
  at += 500;
  replay = record(replay, { type: "reveal", index: first }, at);
  state = applyMove(state, { type: "reveal", index: first }, false);
  for (let index = 0; index < state.revealed.length; index += 1) {
    if (state.mines[index] || state.revealed[index]) continue;
    at += 400;
    replay = record(replay, { type: "reveal", index }, at);
    state = applyMove(state, { type: "reveal", index }, false);
  }
  assert.equal(isWon(state), true);
  return replay;
};

describe("a replay", () => {
  it("records a won game and validates it", () => {
    const replay = winningReplay(5);
    const result = validate(replay);
    assert.equal(result.ok, true);
    assert.equal(result.won, true);
    const last = replay.steps[replay.steps.length - 1];
    assert.equal(isWon(stateAt(replay, last.at)), true);
  });

  it("fails a step that was edited into an illegal move or a time that goes back", () => {
    const replay = winningReplay(5);
    const illegal = { ...replay, steps: [{ at: 500, move: { type: "reveal", index: 9999 } }, ...replay.steps.slice(1)] };
    assert.equal(validate(illegal).ok, false);
    const back = { ...replay, steps: [replay.steps[1], replay.steps[0]] };
    assert.equal(validate(back).ok, false);
  });

  it("carries a whole game in a URL-safe base64 string", () => {
    const replay = /** @type {import("../src/lib/replay.js").Replay} */ ({ ...createReplay(16, "beginner", true), steps: [{ at: 400, move: { type: "flag", index: 0 } }] });
    assert.deepEqual(fromBase64(toBase64(replay)), replay);
  });
});

describe("the shipped previews", () => {
  /** @param {string} name @returns {unknown} */
  const read = (name) => JSON.parse(readFileSync(new URL(`../public/previews/${name}.json`, import.meta.url), "utf8"));

  it("both validate and the clear one is a win", () => {
    const opening = validate(read("opening"));
    const clear = validate(read("clear"));
    assert.equal(opening.ok, true);
    assert.equal(opening.won, false);
    assert.equal(clear.ok, true);
    assert.equal(clear.won, true);
  });
});
