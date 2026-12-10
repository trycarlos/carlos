import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { applyMove, deal, isWon } from "../src/lib/klondike.js";
import { createReplay, fromBase64, record, stateAt, toBase64, validate } from "../src/lib/replay.js";

/** @type {import("../src/lib/klondike.js").Move} */
const DRAW = { type: "draw" };

describe("a replay", () => {
  it("records moves and validates the game they make", () => {
    let replay = createReplay(16, 1);
    let state = deal(16);
    for (let step = 0; step < 5; step += 1) {
      state = applyMove(state, DRAW, 1);
      replay = record(replay, DRAW, (step + 1) * 500);
    }
    const result = validate(replay);
    assert.equal(result.ok, true);
    assert.equal(result.won, isWon(state));
    assert.deepEqual(stateAt(replay, 1000), applyMove(applyMove(deal(16), { type: "draw" }, 1), { type: "draw" }, 1));
  });

  it("fails a step that was edited into an illegal move or a time that goes back", () => {
    let replay = createReplay(16, 1);
    replay = record(replay, DRAW, 500);
    replay = record(replay, DRAW, 1000);
    const edited = { ...replay, steps: [{ at: 500, move: { type: "move", from: { zone: "waste" }, to: { zone: "foundation", index: 0 } } }, replay.steps[1]] };
    assert.equal(validate(edited).ok, false);
    const back = { ...replay, steps: [replay.steps[1], replay.steps[0]] };
    assert.equal(validate(back).ok, false);
  });

  it("carries a whole game in a URL-safe base64 string", () => {
    const replay = { ...createReplay(16, 3), steps: [{ at: 400, move: DRAW }] };
    assert.deepEqual(fromBase64(toBase64(replay)), replay);
  });
});

describe("the shipped previews", () => {
  /** @param {string} name @returns {unknown} */
  const read = (name) => JSON.parse(readFileSync(new URL(`../public/previews/${name}.json`, import.meta.url), "utf8"));

  it("both validate and the finish one is a win", () => {
    const opening = validate(read("opening"));
    const finish = validate(read("finish"));
    assert.equal(opening.ok, true);
    assert.equal(opening.won, false);
    assert.equal(finish.ok, true);
    assert.equal(finish.won, true);
  });
});
