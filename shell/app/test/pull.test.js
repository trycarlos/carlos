import assert from "node:assert/strict";
import { describe, it } from "node:test";
import vm from "node:vm";
import { PULL_MAX, PULL_THRESHOLD, pullBand, pullLine, pullStep } from "../src/lib/pull.js";
import { pullScript, pullScripts } from "../src/lib/pull-script.js";

/** @param {boolean} canArm @param {number} [x] @param {number} [y] */
const startAt = (canArm, x = 100, y = 50) => pullStep({ armed: false, startX: 0, startY: 0 }, { type: "start", canArm, x, y });

/** @param {number} x @param {number} y */
const moveTo = (x, y) => ({ type: /** @type {const} */ ("move"), x, y });

describe("the pull gesture's decision", () => {
  it("arms only on one touch whose page can pull", () => {
    assert.equal(startAt(true).state.armed, true);
    assert.equal(startAt(false).state.armed, false);
    assert.equal(pullStep({ armed: false, startX: 0, startY: 0 }, { type: "start", canArm: true, touches: 2, x: 0, y: 0 }).state.armed, false);
  });

  it("reports a move down more than sideways at its distance from the start", () => {
    const armed = startAt(true).state;
    const step = pullStep(armed, moveTo(110, 90));
    assert.deepEqual(step.action, { type: "pull", distance: 40 });
    assert.equal(step.state.armed, true);
  });

  it("ignores a move that stays level", () => {
    assert.equal(pullStep(startAt(true).state, moveTo(100, 50)).action, null);
  });

  it("cancels a sideways or upward move, and a second finger", () => {
    const armed = startAt(true).state;
    assert.equal(pullStep(armed, moveTo(180, 60)).action?.type, "cancel");
    assert.equal(pullStep(armed, moveTo(100, 30)).action?.type, "cancel");
    assert.equal(pullStep(armed, { type: "move", touches: 2, x: 100, y: 90 }).action?.type, "cancel");
    assert.equal(pullStep(armed, { type: "cancel" }).action?.type, "cancel");
  });

  it("reports the release of an armed touch, and nothing when it never armed", () => {
    assert.equal(pullStep(startAt(true).state, { type: "end" }).action?.type, "release");
    assert.equal(pullStep({ armed: false, startX: 0, startY: 0 }, { type: "end" }).action, null);
    assert.equal(pullStep(startAt(false).state, moveTo(100, 200)).action, null);
  });
});

describe("the pull's rubber band", () => {
  it("follows the finger to the threshold, then stiffens up to the maximum", () => {
    assert.equal(pullBand(0), 0);
    assert.equal(pullBand(32), 32);
    assert.equal(pullBand(PULL_THRESHOLD), PULL_THRESHOLD);
    assert.ok(pullBand(200) > PULL_THRESHOLD);
    assert.ok(pullBand(200) <= PULL_MAX);
    assert.ok(pullBand(200) < 200);
    assert.ok(pullBand(80) >= PULL_THRESHOLD);
  });

  it("is linear to the maximum with reduced motion", () => {
    assert.equal(pullBand(80, true), 80);
    assert.equal(pullBand(200, true), PULL_MAX);
  });
});

describe("a frame's pull console line", () => {
  it("reads a distance, a release and a cancel", () => {
    assert.deepEqual(pullLine("tok", 'tok{"pull":42}'), { type: "pull", distance: 42 });
    assert.deepEqual(pullLine("tok", 'tok{"pull":"release"}'), { type: "release" });
    assert.deepEqual(pullLine("tok", 'tok{"pull":"cancel"}'), { type: "cancel" });
  });

  it("is null for another token, malformed lines and negative distances", () => {
    assert.equal(pullLine("other", 'tok{"pull":42}'), null);
    assert.equal(pullLine("tok", "tok{"), null);
    assert.equal(pullLine("tok", 'tok{"pull":-1}'), null);
    assert.equal(pullLine("tok", 'tok{"pull":"nope"}'), null);
    assert.equal(pullLine("", '{"pull":42}'), null);
  });
});

describe("the pull content script", () => {
  it("parses, and is registered in the top frame only", () => {
    assert.doesNotThrow(() => new vm.Script(pullScript("tok")));
    const [script] = pullScripts("tok");
    const record = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (script));
    assert.equal(record.name, "carlos-pull");
    assert.equal(record.runAt, "document-start");
    assert.equal(record.allFrames, false);
  });
});
