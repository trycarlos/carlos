import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { activeCard, createCascade, launchOrder, step } from "../src/lib/cascade.js";

const FOUNDATIONS = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }, { x: 300, y: 0 }];

/** @param {Record<string, number>} [overrides] */
const setup = (overrides = {}) => ({
  foundations: FOUNDATIONS,
  width: 1000,
  height: 600,
  cardWidth: 80,
  cardHeight: 112,
  seed: 7,
  ...overrides,
});

describe("the cascade", () => {
  it("launches kings first and aces last, taking the foundations in turn", () => {
    const state = createCascade(setup());
    assert.deepEqual(state.cards.map((card) => card.code), launchOrder());
    assert.deepEqual(state.cards.slice(0, 4).map((card) => card.code), ["S13", "H13", "D13", "C13"]);
    assert.deepEqual(state.cards.slice(4, 8).map((card) => card.code), ["S12", "H12", "D12", "C12"]);
    assert.deepEqual(state.cards.slice(-4).map((card) => card.code), ["S01", "H01", "D01", "C01"]);
    assert.deepEqual(state.cards[4].origin, FOUNDATIONS[0]);
    assert.deepEqual(state.cards[7].origin, FOUNDATIONS[3]);
    assert.equal(state.launched, 1);
    assert.deepEqual(activeCard(state), state.cards[0]);
  });

  it("bounces off the floor with a lower height each time", () => {
    const start = createCascade(setup({ width: 100000, height: 1000 }));
    const flying = {
      ...start.cards[51],
      x: 500,
      y: start.height - start.cardHeight - 40,
      vx: 0.0001,
      vy: 10,
    };
    let state = {
      ...start,
      launched: 52,
      cards: start.cards.map((card, index) => (index === 51 ? flying : card)),
    };
    /** @type {number[]} */
    const rises = [];
    let previous = flying.vy;
    for (let frame = 0; frame < 2000 && rises.length < 3; frame += 1) {
      state = step(state);
      const card = state.cards[51];
      if (card.vy < 0 && previous >= 0) rises.push(-card.vy);
      previous = card.vy;
    }
    assert.equal(rises.length, 3);
    assert.ok(rises[1] < rises[0], `${rises[1]} should be below ${rises[0]}`);
    assert.ok(rises[2] < rises[1], `${rises[2]} should be below ${rises[1]}`);
  });

  it("launches the next card when one leaves a side", () => {
    const start = createCascade(setup());
    const leaving = { ...start.cards[0], x: start.width - 1, y: 10, vx: 5, vy: 0 };
    const state = step({ ...start, cards: start.cards.map((card, index) => (index === 0 ? leaving : card)) });
    assert.equal(state.launched, 2);
    assert.deepEqual(activeCard(state), state.cards[1]);
    assert.equal(state.cards[1].x, state.cards[1].origin.x);
    assert.equal(state.cards[1].y, state.cards[1].origin.y);
  });

  it("is deterministic for a seed and different for another", () => {
    const first = createCascade(setup());
    assert.deepEqual(first, createCascade(setup()));
    assert.deepEqual(step(first), step(createCascade(setup())));
    assert.notDeepEqual(
      first.cards.map((card) => card.vx),
      createCascade(setup({ seed: 8 })).cards.map((card) => card.vx),
    );
  });

  it("is done once the last card has left", () => {
    const start = createCascade(setup());
    const leaving = { ...start.cards[51], x: start.width + 1, y: 10, vx: 5, vy: 0 };
    const state = step({ ...start, launched: 52, cards: start.cards.map((card, index) => (index === 51 ? leaving : card)) });
    assert.equal(state.done, true);
    assert.equal(activeCard(state), null);
  });
});
