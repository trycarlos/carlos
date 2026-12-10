import assert from "node:assert/strict";
import { describe, it } from "node:test";
import minesweeper from "../src/controllers/minesweeper.js";
import {
  LEVELS,
  chordCell,
  deserialize,
  flagCell,
  isLost,
  isWon,
  legalMove,
  minesLeft,
  neighboursOf,
  newGame,
  revealedCount,
  revealCell,
  serialize,
} from "../src/lib/minesweeper.js";
import { unwrapSave } from "@carlos/games";

const CENTRE = 40;

describe("the board", () => {
  it("places no mines until the first click, then never on it or its neighbours", () => {
    const fresh = newGame("beginner", 1);
    assert.equal(fresh.placed, false);
    assert.equal(fresh.mines.some(Boolean), false);
    const state = revealCell(fresh, CENTRE);
    assert.equal(state.placed, true);
    assert.equal(isLost(state), false);
    assert.equal(state.mines[CENTRE], false);
    assert.equal(state.counts[CENTRE], 0);
    assert.ok(revealedCount(state) > 1);
    for (const neighbour of neighboursOf(LEVELS.beginner, CENTRE)) assert.equal(state.mines[neighbour], false);
  });

  it("builds the same board for the same seed and first click", () => {
    const one = revealCell(newGame("beginner", 9), CENTRE);
    const two = revealCell(newGame("beginner", 9), CENTRE);
    assert.deepEqual(one.mines, two.mines);
    assert.deepEqual(one.revealed, two.revealed);
    assert.notDeepEqual(one.mines, revealCell(newGame("beginner", 10), CENTRE).mines);
  });

  it("wins a scripted game by opening every safe cell", () => {
    let state = revealCell(newGame("beginner", 7), CENTRE);
    for (let index = 0; index < state.revealed.length; index += 1) {
      if (state.mines[index] || state.revealed[index]) continue;
      state = revealCell(state, index);
    }
    assert.equal(isWon(state), true);
    assert.equal(revealedCount(state), LEVELS.beginner.rows * LEVELS.beginner.cols - LEVELS.beginner.mines);
  });

  it("loses on a mine and names the cell that ended it", () => {
    let state = revealCell(newGame("beginner", 3), CENTRE);
    const mine = state.mines.findIndex(Boolean);
    state = revealCell(state, mine);
    assert.equal(isLost(state), true);
    assert.equal(state.exploded, mine);
  });
});

describe("the marks", () => {
  it("cycles a flag off and on, and a question only when it is on", () => {
    let state = newGame("beginner", 1);
    state = flagCell(state, 0, false);
    assert.equal(state.marks[0], 1);
    assert.equal(minesLeft(state), LEVELS.beginner.mines - 1);
    state = flagCell(state, 0, false);
    assert.equal(state.marks[0], 0);
    state = flagCell(state, 0, true);
    state = flagCell(state, 0, true);
    assert.equal(state.marks[0], 2);
    state = flagCell(state, 0, true);
    assert.equal(state.marks[0], 0);
  });

  it("chords a satisfied number and opens its neighbours", () => {
    const level = LEVELS.beginner;
    let state = revealCell(newGame("beginner", 7), CENTRE);
    const target = state.revealed.findIndex((open, index) => open
      && state.counts[index] > 0
      && neighboursOf(level, index).some((neighbour) => !state.revealed[neighbour] && !state.mines[neighbour]));
    assert.ok(target >= 0);
    for (const neighbour of neighboursOf(level, target)) if (state.mines[neighbour]) state = flagCell(state, neighbour, false);
    const before = state;
    state = chordCell(state, target);
    assert.notEqual(state, before);
    for (const neighbour of neighboursOf(level, target))
      if (!state.mines[neighbour] && state.marks[neighbour] !== 1) assert.equal(state.revealed[neighbour], true);
  });
});

describe("saving", () => {
  it("saves a board and reads it back, and refuses an incomplete one", () => {
    const state = revealCell(newGame("expert", 12), 0);
    assert.deepEqual(deserialize(serialize(state)), state);
    assert.equal(deserialize({ level: "beginner" }), null);
    assert.equal(deserialize(null), null);
  });

  it("knows which moves are legal", () => {
    let state = newGame("beginner", 2);
    assert.equal(legalMove(state, { type: "reveal", index: CENTRE }), true);
    state = revealCell(state, CENTRE);
    assert.equal(legalMove(state, { type: "reveal", index: CENTRE }), false);
    assert.equal(legalMove(state, { type: "chord", index: CENTRE }), false);
  });
});

describe("the minesweeper controller", () => {
  it("starts, reveals safely and deals a fresh board", () => {
    minesweeper.setNoGuess(false);
    minesweeper.reveal(CENTRE);
    assert.equal(isLost(minesweeper.state.value), false);
    assert.equal(minesweeper.state.value.revealed[CENTRE], true);
    const target = minesweeper.state.value.revealed.findIndex((open) => !open);
    minesweeper.flag(target);
    assert.equal(minesweeper.state.value.marks[target], 1);
    minesweeper.newGame();
    minesweeper.setNoGuess(true);
    assert.equal(revealedCount(minesweeper.state.value), 0);
    assert.equal(minesweeper.won.value, false);
    assert.equal(minesweeper.lost.value, false);
  });
});

describe("a save the host checked", () => {
  it("reads the bare value and the { data, intact } answer", () => {
    const bare = { seed: 5 };
    assert.deepEqual(unwrapSave(bare), { data: bare, intact: true });
    assert.deepEqual(unwrapSave({ data: bare, intact: false }), { data: bare, intact: false });
    assert.equal(unwrapSave(null), null);
  });
});
