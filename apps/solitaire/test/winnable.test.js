import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { solve } from "../src/lib/solver.js";
import { winnableSeeds } from "../src/lib/winnable.js";
import solitaire from "../src/controllers/solitaire.js";

/**
 * A sample from a mode's list, spread across it.
 * @param {1 | 3} draw
 * @param {number} count
 * @returns {number[]}
 */
const sample = (draw, count) => {
  const seeds = winnableSeeds(draw);
  const step = Math.max(1, Math.floor(seeds.length / count));
  const chosen = [];
  for (let index = 0; index < seeds.length && chosen.length < count; index += step) chosen.push(seeds[index]);
  return chosen;
};

describe("the winnable seed lists", () => {
  it("has at least 2,000 seeds for each draw mode", () => {
    assert.ok(winnableSeeds(1).length >= 2000);
    assert.ok(winnableSeeds(3).length >= 2000);
  });

  it("is won by the solver for a sample of twenty seeds per mode", () => {
    for (const draw of /** @type {(1 | 3)[]} */ ([1, 3]))
      for (const seed of sample(draw, 20)) assert.notEqual(solve(seed, draw), null, `draw ${draw} seed ${seed}`);
  });
});

describe("the winnable setting", () => {
  it("deals from the list when on and from anywhere when off", () => {
    solitaire.draw.value = 3;
    solitaire.setWinnable(true);
    solitaire._newDeal(false);
    assert.equal(winnableSeeds(3).includes(solitaire._seed), true);
    assert.equal(solitaire._fairDeal, true);
    solitaire.setWinnable(false);
    solitaire._newDeal(false);
    assert.equal(solitaire._fairDeal, false);
    assert.equal(winnableSeeds(3).includes(solitaire._seed), false);
    solitaire.setWinnable(true);
  });
});
