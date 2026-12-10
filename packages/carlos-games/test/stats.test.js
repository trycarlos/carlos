import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createStats, emptyEntry } from "../stats.js";

describe("the statistics", () => {
  it("counts played, won, the best time and the streak", () => {
    const stats = createStats({ keys: ["default"] });
    assert.deepEqual(stats.entry("default"), emptyEntry());
    stats.finish("default", { won: true, elapsed: 90 });
    stats.finish("default", { won: true, elapsed: 60 });
    stats.finish("default", { won: false, elapsed: 30 });
    assert.deepEqual(stats.entry("default"), { played: 3, won: 2, best: 60, streak: 0 });
    assert.deepEqual(stats.snapshot(), { default: { played: 3, won: 2, best: 60, streak: 0 } });
  });

  it("keeps one entry per key and reads saved data back", () => {
    const stats = createStats({ keys: ["beginner", "expert"], initial: { beginner: { played: 4, won: 3, best: 20, streak: 1 } } });
    stats.finish("expert", { won: true, elapsed: 12 });
    assert.deepEqual(stats.entry("beginner"), { played: 4, won: 3, best: 20, streak: 1 });
    assert.deepEqual(stats.entry("expert"), { played: 1, won: 1, best: 12, streak: 1 });
    const copy = createStats({ keys: ["beginner"] });
    copy.load(stats.toJSON());
    assert.deepEqual(copy.entry("beginner"), stats.entry("beginner"));
  });
});
