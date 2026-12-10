import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fitBoard } from "../fit.js";

describe("sizing a board", () => {
  it("takes the width when it is the narrower side", () => {
    const fit = fitBoard({ width: 800, height: 2000, cols: 7, rows: 1, gap: 8, pad: 24, aspect: 1.4, min: 1, max: 200 });
    assert.ok(Math.abs(fit.size - (800 - 48 - 48) / 7) < 0.001);
    assert.ok(Math.abs(fit.height - fit.size * 1.4) < 0.001);
  });

  it("takes the height when it is the narrower side, and keeps to its bounds", () => {
    const byHeight = fitBoard({ width: 2000, height: 320, cols: 7, rows: 4, gap: 8, pad: 16, aspect: 1.4, min: 1, max: 110 });
    assert.ok(Math.abs(byHeight.size - (320 - 32 - 24) / (4 * 1.4)) < 0.001);
    const largest = fitBoard({ width: 2000, height: 2000, cols: 7, rows: 4, gap: 8, pad: 16, aspect: 1.4, min: 26, max: 110 });
    assert.equal(largest.size, 110);
    const small = fitBoard({ width: 120, height: 120, cols: 7, rows: 4, gap: 8, pad: 16, aspect: 1.4, min: 26, max: 110 });
    assert.equal(small.size, 26);
  });
});
