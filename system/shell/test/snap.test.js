import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { restoredRect, restorePlace, snapRect, snapTarget } from "../src/lib/snap.js";

describe("snap", () => {
  const area = { width: 1000, height: 800 };

  it("previews a half at the left and right edges and the whole area at the top", () => {
    assert.equal(snapTarget({ x: 0, y: 400 }, area), "left");
    assert.equal(snapTarget({ x: 5, y: 400 }, area), "left");
    assert.equal(snapTarget({ x: 995, y: 400 }, area), "right");
    assert.equal(snapTarget({ x: 500, y: 0 }, area), "top");
    assert.equal(snapTarget({ x: 500, y: 400 }, area), null);
  });

  it("does not snap a window that only touches an edge with the pointer away from it", () => {
    assert.equal(snapTarget({ x: 200, y: 20 }, area), null);
  });

  it("takes half the area, or all of it for the top", () => {
    assert.deepEqual(snapRect("left", area), { x: 0, y: 0, width: 500, height: 800 });
    assert.deepEqual(snapRect("right", area), { x: 500, y: 0, width: 500, height: 800 });
    assert.deepEqual(snapRect("top", area), { x: 0, y: 0, width: 1000, height: 800 });
    assert.deepEqual(snapRect("right", { width: 1001, height: 800 }), { x: 501, y: 0, width: 500, height: 800 });
  });

  it("restores a maximised window to the size it had, or to a smaller one when that fills the area too", () => {
    const min = { minWidth: 420, minHeight: 260 };
    const kept = { x: 100, y: 50, width: 600, height: 800 };
    assert.deepEqual(restoredRect(kept, area, min), kept);
    assert.deepEqual(restoredRect({ x: 0, y: 0, width: 1000, height: 800 }, area, min), { x: 100, y: 80, width: 800, height: 640 });
    assert.deepEqual(restoredRect({ x: 0, y: 0, width: 1000, height: 800 }, area, { minWidth: 900, minHeight: 900 }), { x: 50, y: 0, width: 900, height: 800 });
  });

  it("puts a restored window's title bar under the pointer", () => {
    const restore = { x: 100, y: 100, width: 600, height: 400 };
    assert.deepEqual(restorePlace(restore, { x: 500, y: 100 }), { x: 200, y: 84, width: 600, height: 400 });
    assert.deepEqual(restorePlace(restore, { x: 5, y: 5 }), { x: -295, y: 0, width: 600, height: 400 });
  });
});
