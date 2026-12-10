import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decodeSeeds, encodeSeeds, findFair, pickFair } from "../fair.js";

describe("a fair seed list", () => {
  it("round-trips through the compact delta encoding", () => {
    const seeds = [1, 2, 5, 9, 10, 4000];
    assert.deepEqual(decodeSeeds(encodeSeeds(seeds)), seeds);
    assert.deepEqual(decodeSeeds([]), []);
    assert.deepEqual(decodeSeeds(""), []);
  });

  it("picks uniformly with the given random, from a list or its encoding", () => {
    const seeds = [10, 20, 30];
    assert.equal(pickFair({ seeds, random: () => 0 }), 10);
    assert.equal(pickFair({ seeds, random: () => 0.5 }), 20);
    assert.equal(pickFair({ seeds: encodeSeeds(seeds), random: () => 0.99 }), 30);
    assert.equal(pickFair({ seeds: [], random: () => 0.5 }), null);
  });
});

describe("finding a fair candidate", () => {
  it("stops at the first fair candidate and counts the tries", () => {
    const result = findFair({
      make: (attempt) => attempt,
      isFair: (candidate) => candidate >= 2,
      budgetMs: 1000,
    });
    assert.deepEqual(result, { value: 2, fair: true, tries: 3 });
  });

  it("respects an injected clock's budget", () => {
    let clock = 0;
    const result = findFair({
      make: (attempt) => attempt,
      isFair: () => false,
      budgetMs: 25,
      now: () => {
        clock += 10;
        return clock;
      },
    });
    assert.equal(result.fair, false);
    assert.equal(result.tries, 2);
    assert.equal(result.value, 1);
  });

  it("stops at maxTries and flags the unchecked candidate", () => {
    const result = findFair({
      make: (attempt) => ({ attempt }),
      isFair: () => false,
      budgetMs: 10000,
      maxTries: 4,
    });
    assert.deepEqual(result, { value: { attempt: 3 }, fair: false, tries: 4 });
  });

  it("is deterministic for a seed and makes nothing when the budget is already gone", () => {
    const run = () => {
      const result = findFair({
        make: (attempt) => (attempt * 7919) % 101,
        isFair: (candidate) => candidate === 57,
        budgetMs: 10000,
        maxTries: 20,
        now: () => 0,
      });
      return result;
    };
    assert.deepEqual(run(), run());
    const none = findFair({ make: (attempt) => attempt, isFair: () => true, budgetMs: 0, now: () => 0 });
    assert.deepEqual(none, { value: undefined, fair: false, tries: 0 });
  });
});
