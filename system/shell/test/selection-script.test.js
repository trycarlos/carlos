import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CLEAR_SELECTION_CODE,
  CUT_CODE,
  SELECT_ALL_CODE,
  SELECTION_TEXT_CODE,
  selectionMessage,
  selectionScript,
} from "../src/lib/selection-script.js";

/** @type {import("../src/lib/selection-script.js").SelectionInfo} */
const selection = {
  start: { x: 10, y: 20, h: 18 },
  end: { x: 90, y: 20, h: 18 },
  box: { x: 10, y: 20, w: 80, h: 18 },
  editable: false,
  collapsed: false,
};

const line = (/** @type {unknown} */ value) => "tok" + JSON.stringify(value);

describe("a selection console line", () => {
  it("reads a selection and whether it is moving", () => {
    assert.deepEqual(selectionMessage("tok", line({ selection })), { selection, moving: false });
    assert.deepEqual(selectionMessage("tok", line({ selection, moving: true })), { selection, moving: true });
    assert.deepEqual(selectionMessage("tok", line({ selection: null })), { selection: null, moving: false });
  });

  it("rejects another token, an empty token and malformed lines", () => {
    assert.equal(selectionMessage("other", line({ selection })), null);
    assert.equal(selectionMessage("", line({ selection })), null);
    assert.equal(selectionMessage("tok", "tok{"), null);
    assert.equal(selectionMessage("tok", "no token"), null);
    assert.equal(selectionMessage("tok", /** @type {unknown} */ (null)), null);
    assert.equal(selectionMessage("tok", line({})), null);
    assert.equal(selectionMessage("tok", line({ selection, moving: "yes" })), null);
    assert.equal(selectionMessage("tok", line([])), null);
  });

  it("validates every number and boolean of the selection's box", () => {
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, start: { x: 1, y: 2 } } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, start: { x: "1", y: 2, h: 3 } } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, end: { x: 1, y: 2, h: null } } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, box: { x: 1, y: 2, w: 3 } } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, box: { x: 1, y: 2, w: 3, h: "4" } } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, editable: "yes" } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, collapsed: 0 } })), null);
    assert.equal(selectionMessage("tok", line({ selection: { ...selection, start: null } })), null);
  });
});

describe("the selection script and action codes", () => {
  const token = "tok-secret-1";
  const script = selectionScript(token, { accent: "#4c8dff", handle: 22 });

  it("are all syntactically valid code", () => {
    assert.doesNotThrow(() => new Function(script));
    for (const code of [SELECTION_TEXT_CODE, SELECT_ALL_CODE, CUT_CODE, CLEAR_SELECTION_CODE])
      assert.doesNotThrow(() => new Function(code));
  });

  it("keeps the frame's token in the content script only, never in the action codes", () => {
    assert.ok(script.includes(JSON.stringify(token)));
    assert.ok(script.includes(JSON.stringify({ accent: "#4c8dff", handle: 22 })));
    for (const code of [SELECTION_TEXT_CODE, SELECT_ALL_CODE, CUT_CODE, CLEAR_SELECTION_CODE])
      assert.equal(code.includes(token), false);
  });
});
