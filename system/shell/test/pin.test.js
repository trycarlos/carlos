import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { firstStep, nextStep, pinReady, pinStepText, pinTyped } from "../src/lib/pin.js";

const PIN = { digits: true, min: 6, max: 12 };

describe("pinTyped", () => {
  it("keeps only digits", () => {
    assert.equal(pinTyped("12a3-4", PIN), "1234");
    assert.equal(pinTyped("PIN", PIN), "");
  });

  it("stops at twelve digits", () => {
    assert.equal(pinTyped("1234567890123456", PIN), "123456789012");
  });
});

describe("pinReady", () => {
  it("accepts six to twelve digits", () => {
    assert.equal(pinReady("12345", PIN), false);
    assert.equal(pinReady("123456", PIN), true);
    assert.equal(pinReady("123456789012", PIN), true);
    assert.equal(pinReady("1234567890123", PIN), false);
  });
});

describe("the steps", () => {
  it("starts a set at choose and the others at current", () => {
    assert.equal(firstStep("set"), "choose");
    assert.equal(firstStep("change"), "current");
    assert.equal(firstStep("remove"), "current");
  });

  it("goes from current to choose except when removing", () => {
    assert.equal(nextStep("change", "current"), "choose");
    assert.equal(nextStep("remove", "current"), "saving");
    assert.equal(nextStep("set", "current"), "choose");
  });

  it("goes choose, confirm, saving", () => {
    assert.equal(nextStep("set", "choose"), "confirm");
    assert.equal(nextStep("change", "choose"), "confirm");
    assert.equal(nextStep("set", "confirm"), "saving");
    assert.equal(nextStep("remove", "confirm"), "saving");
  });

  it("has a title and caption for each step", () => {
    assert.deepEqual(pinStepText("current", "change", "pin", "pin"), { title: "settings.pin.stepCurrent", caption: "" });
    assert.deepEqual(pinStepText("current", "remove", "pin", "pin"), { title: "settings.pin.stepCurrent", caption: "settings.pin.captionRemove" });
    assert.deepEqual(pinStepText("choose", "set", "pin", "none"), { title: "settings.pin.stepChoose", caption: "settings.pin.rule" });
    assert.deepEqual(pinStepText("confirm", "change", "pin", "pin"), { title: "settings.pin.stepConfirm", caption: "settings.pin.captionConfirm" });
    assert.equal(pinStepText("saving", "set", "pin", "none").title, "settings.pin.saving");
    assert.equal(pinStepText("done", "set", "pin", "none").title, "settings.pin.doneSet");
    assert.equal(pinStepText("done", "change", "pin", "pin").title, "settings.pin.doneChanged");
    assert.equal(pinStepText("done", "remove", "pin", "pin").title, "settings.pin.doneRemoved");
    assert.equal(pinStepText("error", "set", "pin", "none").title, "settings.pin.stepError");
  });
});
