import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { arrange, gapOf, isLayout, GAPS } from "../src/lib/arrange.js";

/** @param {number} n @param {number} [minWidth] @param {number} [minHeight] */
const windows = (n, minWidth = 100, minHeight = 100) =>
  Array.from({ length: n }, (_, index) => ({ id: "w" + String(index + 1), minWidth, minHeight }));

/** @param {{ x: number, y: number, width: number, height: number }} rect */
const bottom = (rect) => rect.y + rect.height;
/** @param {{ x: number, y: number, width: number, height: number }} rect */
const right = (rect) => rect.x + rect.width;

describe("arranging windows", () => {
  const area = { width: 1000, height: 800 };
  const gap = 8;
  const left = gap;
  const top = gap;
  const rightEdge = area.width - gap;
  const bottomEdge = area.height - gap;

  it("names the layouts and reads gaps", () => {
    for (const kind of ["grid", "columns", "main", "cascade"]) assert.equal(isLayout(kind), true);
    assert.equal(isLayout("float"), false);
    assert.equal(gapOf(0), 0);
    assert.equal(gapOf(16), 16);
    assert.equal(gapOf(undefined), 8);
    assert.deepEqual(GAPS.map((entry) => entry.gap), [0, 8, 16]);
  });

  for (const kind of ["grid", "columns", "main", "cascade"]) {
    for (let n = 1; n <= 6; n += 1) {
      it(kind + " keeps " + String(n) + " windows inside the area, in order", () => {
        const rects = arrange(/** @type {"grid" | "columns" | "main" | "cascade"} */ (kind), area, gap, windows(n));
        assert.equal(rects.length, n);
        assert.deepEqual(rects.map((rect) => rect.id), windows(n).map((win) => win.id));
        for (const rect of rects) {
          assert.ok(rect.width > 0 && rect.height > 0, "a window has a size");
          assert.ok(rect.x >= left && rect.x + rect.width <= rightEdge + 1, "inside the horizontal edges");
          assert.ok(rect.y >= top && rect.y + rect.height <= bottomEdge + 1, "inside the vertical edges");
          assert.equal(Number.isInteger(rect.x) && Number.isInteger(rect.y), true);
          assert.equal(Number.isInteger(rect.width) && Number.isInteger(rect.height), true);
        }
      });
    }
  }

  it("grid gives 3 windows two on top and one wide below", () => {
    const [a, b, c] = arrange("grid", area, gap, windows(3));
    assert.ok(a && b && c);
    assert.equal(a.y, b.y);
    assert.equal(a.height, b.height);
    assert.equal(c.y > a.y, true);
    assert.equal(c.width > a.width, true);
    assert.ok(Math.abs(c.width - (area.width - gap * 2)) <= 1);
  });

  it("grid gives 5 windows three on top and two wide below", () => {
    const rects = arrange("grid", area, gap, windows(5));
    const rows = new Map();
    for (const rect of rects) rows.set(rect.y, (rows.get(rect.y) ?? 0) + 1);
    assert.deepEqual([...rows.values()], [3, 2]);
    const below = rects.filter((rect) => rect.y === [...rows.keys()][1]);
    assert.equal(below[0]?.width, below[1]?.width);
    assert.equal(below[0]?.width > (rects[0]?.width ?? 0), true);
  });

  it("columns are equal and full height", () => {
    const rects = arrange("columns", area, gap, windows(4));
    const widths = rects.map((rect) => rect.width);
    assert.equal(new Set(widths).size, 1);
    for (const rect of rects) assert.equal(rect.height, area.height - gap * 2);
  });

  it("main puts the first left and stacks the rest right", () => {
    const rects = arrange("main", area, gap, windows(4));
    const first = rects[0];
    const rest = rects.slice(1);
    assert.ok(first !== undefined);
    assert.equal(first.x, gap);
    assert.equal(first.height, area.height - gap * 2);
    const rightHalf = rest[0];
    assert.ok(rightHalf !== undefined);
    assert.ok(rightHalf.x > first.x + first.width);
    for (const rect of rest) assert.equal(rect.x, rightHalf.x);
    assert.equal(new Set(rest.map((rect) => rect.height)).size, 1);
    assert.equal(rects.length, 4);
  });

  it("main gives a lone window the whole area", () => {
    const [only] = arrange("main", area, gap, windows(1));
    assert.deepEqual({ x: only?.x, y: only?.y, width: only?.width, height: only?.height }, { x: gap, y: gap, width: area.width - gap * 2, height: area.height - gap * 2 });
  });

  it("cascade steps and wraps inside the area", () => {
    const rects = arrange("cascade", area, gap, windows(6));
    assert.equal(rects.length, 6);
    for (let index = 1; index < rects.length; index += 1) {
      const before = rects[index - 1];
      const now = rects[index];
      assert.ok(before !== undefined && now !== undefined);
      const step = now.x === before.x + 32 && now.y === before.y + 32;
      const wrapped = now.x < before.x && now.y < before.y;
      assert.ok(step || wrapped, "each window steps down and right, or wraps back");
      assert.ok(right(now) <= rightEdge + 1 && bottom(now) <= bottomEdge + 1);
    }
  });

  it("tiles a window that asks for more than the shell's floor, as a tiling window manager does", () => {
    const rects = arrange("grid", { width: 1400, height: 888 }, gap, [{ id: "solitaire", minWidth: 720, minHeight: 520 }, { id: "a" }, { id: "b" }, { id: "c" }]);
    assert.ok(rects.every((rect) => rect.width < 720 && rect.width >= 420), "four tiles, none cascaded");
  });

  it("falls back to cascade for the windows a cell under the floor cannot hold", () => {
    const area = { width: 700, height: 500 };
    const entries = [
      { id: "a", minWidth: 100, minHeight: 100 },
      { id: "b", minWidth: 100, minHeight: 100 },
      { id: "c", minWidth: 600, minHeight: 500 },
      { id: "d", minWidth: 600, minHeight: 500 },
    ];
    const rects = arrange("grid", area, gap, entries);
    assert.equal(rects.length, 4);
    assert.deepEqual(rects.map((rect) => rect.id), ["a", "b", "c", "d"]);
    const first = rects[0];
    const second = rects[1];
    assert.ok(first !== undefined && second !== undefined);
    assert.equal(first.y, second.y, "the first row is still a grid row");
    assert.ok(right(second) <= area.width - gap + 1);
    assert.ok(rects[2]?.width !== first.width, "the rest cascade");
  });
});
