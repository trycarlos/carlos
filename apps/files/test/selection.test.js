import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { baseName, boxOf, nextFreeName, rangeSelection, rectsTouched, totalSize } from "../src/lib/selection.js";

describe("selection arithmetic", () => {
  it("orders two points into a rectangle", () => {
    assert.deepEqual(boxOf(30, 40, 10, 20), { left: 10, top: 20, right: 30, bottom: 40 });
    assert.deepEqual(boxOf(10, 20, 30, 40), { left: 10, top: 20, right: 30, bottom: 40 });
  });

  it("selects every item a marquee touches", () => {
    const boxes = [
      { name: "a", left: 0, top: 0, right: 10, bottom: 10 },
      { name: "b", left: 20, top: 0, right: 30, bottom: 10 },
      { name: "c", left: 0, top: 20, right: 10, bottom: 30 },
    ];
    assert.deepEqual(rectsTouched(boxOf(5, 5, 25, 15), boxes), ["a", "b"]);
    assert.deepEqual(rectsTouched(boxOf(11, 11, 19, 19), boxes), []);
    assert.deepEqual(rectsTouched(boxOf(-5, -5, 40, 40), boxes), ["a", "b", "c"]);
  });

  it("selects the range between the anchor and the target, both ways", () => {
    const names = ["a", "b", "c", "d"];
    assert.deepEqual(rangeSelection(names, "a", "c"), ["a", "b", "c"]);
    assert.deepEqual(rangeSelection(names, "d", "b"), ["b", "c", "d"]);
    assert.deepEqual(rangeSelection(names, "b", "b"), ["b"]);
    assert.deepEqual(rangeSelection(names, "x", "c"), ["c"]);
    assert.deepEqual(rangeSelection(names, "a", "x"), []);
  });

  it("leaves the extension out of the name it edits", () => {
    assert.equal(baseName("notes.txt"), "notes");
    assert.equal(baseName("archive.tar.gz"), "archive.tar");
    assert.equal(baseName("Projects"), "Projects");
    assert.equal(baseName(".gitignore"), ".gitignore");
  });

  it("finds the first free name", () => {
    assert.equal(nextFreeName("New folder", []), "New folder");
    assert.equal(nextFreeName("New folder", ["New folder"]), "New folder (2)");
    assert.equal(nextFreeName("New folder", ["New folder", "New folder (2)"]), "New folder (3)");
    assert.equal(nextFreeName("notes.txt", ["notes.txt", "notes (2).txt"]), "notes (3).txt");
  });

  it("sums the sizes it is given", () => {
    assert.equal(totalSize([1, 2, 3]), 6);
    assert.equal(totalSize([-4, 5]), 5);
  });
});
