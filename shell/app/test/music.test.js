import { test } from "node:test";
import assert from "node:assert/strict";
import { randomIndex, stepIndex } from "../src/lib/music.js";

test("stepIndex wraps at either end", () => {
  assert.equal(stepIndex(0, 3, 1), 1);
  assert.equal(stepIndex(2, 3, 1), 0);
  assert.equal(stepIndex(0, 3, -1), 2);
  assert.equal(stepIndex(1, 0, 1), -1);
});

test("randomIndex never stays on the track it starts from", () => {
  assert.equal(randomIndex(0, 0), -1);
  assert.equal(randomIndex(0, 1), 0);
  const values = [0.5, 0.1];
  let at = 0;
  assert.equal(randomIndex(2, 4, () => values[at++] ?? 0.1), 0);
  assert.equal(randomIndex(2, 4, () => 0.1), 0);
});
