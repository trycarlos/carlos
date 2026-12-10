import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createReplayEngine } from "../replay.js";

const deal = (seed, settings) => ({ n: 0, max: Number(settings.max), seed });
const apply = (state, move) => ({ ...state, n: state.n + Number(move.step) });
const engine = createReplayEngine({
  app: "toy",
  version: "1.0.0",
  deal,
  apply,
  legal: (state, move) => state.n + Number(move.step) <= state.max,
  isSettings: (settings) => typeof settings === "object" && settings !== null && Number.isInteger(settings.max),
  isWon: (state) => state.n >= state.max,
});

const settings = { max: 3 };

describe("the replay engine", () => {
  it("records moves and validates the state they make", () => {
    let replay = engine.createReplay(7, settings);
    for (let step = 0; step < 3; step += 1) replay = engine.record(replay, { step: 1 }, (step + 1) * 100);
    const result = engine.validate(replay);
    assert.equal(result.ok, true);
    assert.equal(result.won, true);
    assert.deepEqual(engine.stateAt(replay, 200), apply(apply(deal(7, settings), { step: 1 }, settings), { step: 1 }, settings));
  });

  it("forgets the last move, as an undo does", () => {
    let replay = engine.record(engine.createReplay(7, settings), { step: 1 }, 100);
    replay = engine.forget(replay);
    assert.equal(replay.steps.length, 0);
  });

  it("refuses a move that is not legal and a time that goes back", () => {
    const tooFar = engine.record(engine.record(engine.createReplay(7, settings), { step: 2 }, 100), { step: 2 }, 200);
    assert.equal(engine.validate(tooFar).ok, false);
    const back = { ...engine.createReplay(7, settings), steps: [{ at: 200, move: { step: 1 } }, { at: 100, move: { step: 1 } }] };
    assert.equal(engine.validate(back).ok, false);
  });

  it("carries a whole game in URL-safe base64", () => {
    const replay = { ...engine.createReplay(7, settings), steps: [{ at: 100, move: { step: 1 } }] };
    assert.deepEqual(engine.fromBase64(engine.toBase64(replay)), replay);
  });

  it("names its app and refuses another game's replay", () => {
    assert.equal(engine.APP_ID, "toy");
    assert.equal(engine.validate({ ...engine.createReplay(7, settings), app: "other" }).ok, false);
  });
});
