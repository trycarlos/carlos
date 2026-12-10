import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { makeNoGuess, solveBoard } from "../src/lib/logic.js";
import { LEVELS, newGame, revealCell, serialize, deserialize } from "../src/lib/minesweeper.js";
import { createReplay, record, stateAt, validate } from "../src/lib/replay.js";

/** @param {import("../src/lib/minesweeper.js").LevelId} id @returns {number} */
const centreOf = (id) => {
  const level = LEVELS[id];
  return Math.floor(level.rows / 2) * level.cols + Math.floor(level.cols / 2);
};

describe("the logic solver", () => {
  it("opens every safe cell of generated boards at each level", () => {
    for (const level of /** @type {import("../src/lib/minesweeper.js").LevelId[]} */ (["beginner", "intermediate", "expert"]))
      for (const seed of [1, 2, 3]) {
        const board = makeNoGuess({ level, seed, first: centreOf(level), budgetMs: 400 });
        assert.equal(board.fair, true, `${level} seed ${seed} fell back`);
        assert.equal(solveBoard(board.state).solved, true, `${level} seed ${seed} needs a guess`);
      }
  });

  it("flags a board the search could not verify", () => {
    let clock = 0;
    const board = makeNoGuess({
      level: "beginner",
      seed: 1,
      first: centreOf("beginner"),
      budgetMs: 400,
      now: () => {
        clock += 1000;
        return clock;
      },
    });
    assert.equal(board.fair, false);
    assert.equal(board.state.guess, true);
    assert.equal(deserialize(serialize(board.state))?.guess, true);
  });
});

describe("a no-guess replay", () => {
  it("reproduces the board from its seed, first click and attempt", () => {
    const level = /** @type {const} */ ("beginner");
    const first = centreOf(level);
    const board = makeNoGuess({ level, seed: 11, first, budgetMs: 400 });
    assert.equal(board.fair, true);
    const settings = { level, questions: false, attempt: board.state.attempt, guess: board.state.guess };
    let replay = createReplay(11, level, false);
    replay = { ...replay, settings };
    replay = record(replay, { type: "reveal", index: first }, 500);
    const result = validate(replay);
    assert.equal(result.ok, true);
    const state = stateAt(replay, 500);
    assert.deepEqual(state.mines, board.state.mines);
    assert.deepEqual(state.revealed, board.state.revealed);
  });

  it("keeps today's board when the setting is off", () => {
    const first = centreOf("beginner");
    const legacy = revealCell(newGame("beginner", 5), first);
    assert.equal(legacy.attempt, 0);
    assert.equal(legacy.guess, false);
  });
});
