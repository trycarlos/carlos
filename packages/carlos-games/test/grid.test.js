import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coordsOf, createFocusGrid, floodFill, indexOf, neighboursOf } from "../grid/index.js";

const shape = { rows: 4, cols: 5 };

describe("the grid", () => {
  it("maps an index to a row and a column and back", () => {
    assert.deepEqual(coordsOf(7, 5), { row: 1, col: 2 });
    assert.equal(indexOf(1, 2, 5), 7);
  });

  it("finds the neighbours inside the grid", () => {
    assert.deepEqual(neighboursOf(0, shape), [1, 5, 6]);
    assert.deepEqual(neighboursOf(7, shape), [1, 2, 3, 6, 8, 11, 12, 13]);
    assert.deepEqual(neighboursOf(19, shape), [13, 14, 18]);
  });

  it("floods the open region from a cell and never crosses a wall", () => {
    const all = floodFill(0, { rows: 2, cols: 3 }, () => true);
    assert.deepEqual([...all].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
    const open = (index) => index !== 1;
    const filled = floodFill(0, { rows: 2, cols: 3 }, open);
    assert.deepEqual([...filled].sort((a, b) => a - b), [0, 2, 3, 4, 5]);
    assert.ok(!filled.includes(1));
    assert.deepEqual(floodFill(1, { rows: 2, cols: 3 }, open), []);
  });

  it("walks a focus cell with the arrows and stops at the edge", () => {
    const focus = createFocusGrid({ rows: 3, cols: 4, index: 0 });
    assert.equal(focus.move(0, -1), 0);
    assert.equal(focus.move(-1, 0), 0);
    assert.equal(focus.move(1, 1), 5);
    assert.deepEqual(focus.point, { row: 1, col: 1 });
    focus.set(11);
    assert.equal(focus.move(1, 0), 11);
    assert.equal(focus.move(0, 1), 11);
  });
});
