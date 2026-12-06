import test from "node:test";
import assert from "node:assert/strict";
import {
  STEP_COUNT,
  firstNameOf,
  initialOf,
  primaryLabel,
  shouldStart,
} from "../src/lib/onboarding.js";

test("the steps and their words are the old shell's", () => {
  assert.equal(STEP_COUNT, 5);
  assert.equal(primaryLabel(0), "Start");
  assert.equal(primaryLabel(4), "Start");
  assert.equal(primaryLabel(3), "Continue");
  assert.equal(primaryLabel(2), "Continue");
});

test("a name's initial and first word are trimmed", () => {
  assert.equal(initialOf("  ana maria "), "A");
  assert.equal(initialOf(""), "");
  assert.equal(firstNameOf("  Ana Maria "), "Ana");
  assert.equal(firstNameOf("   "), "");
});

test("setup=skip never starts the steps, the flag always does, else the first run alone", () => {
  assert.equal(shouldStart({ setup: "skip", onboarding: true, onboarded: false }), false);
  assert.equal(shouldStart({ onboarding: true, onboarded: true }), true);
  assert.equal(shouldStart({ onboarded: false }), true);
  assert.equal(shouldStart({ onboarded: true }), false);
  assert.equal(shouldStart({}), false);
});
