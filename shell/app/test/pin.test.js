import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PIN_MAX, PIN_MIN, firstStep, nextStep, pinAnswer, pinDigits, pinReady, pinReasonText, pinStepText } from "../src/lib/pin.js";

describe("pinDigits", () => {
  it("keeps only digits", () => {
    assert.equal(pinDigits("12a3-4"), "1234");
    assert.equal(pinDigits("PIN"), "");
  });

  it("stops at twelve digits", () => {
    assert.equal(pinDigits("1234567890123456"), "123456789012");
    assert.equal(PIN_MAX, 12);
  });
});

describe("pinReady", () => {
  it("accepts four to twelve digits", () => {
    assert.equal(PIN_MIN, 4);
    assert.equal(pinReady("123"), false);
    assert.equal(pinReady("1234"), true);
    assert.equal(pinReady("123456789012"), true);
    assert.equal(pinReady("1234567890123"), false);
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
    assert.deepEqual(pinStepText("current", "change"), { title: "settings.pin.stepCurrent", caption: "" });
    assert.deepEqual(pinStepText("current", "remove"), { title: "settings.pin.stepCurrent", caption: "settings.pin.captionRemove" });
    assert.deepEqual(pinStepText("choose", "set"), { title: "settings.pin.stepChoose", caption: "settings.pin.captionChoose" });
    assert.deepEqual(pinStepText("confirm", "change"), { title: "settings.pin.stepConfirm", caption: "settings.pin.captionConfirm" });
    assert.equal(pinStepText("saving", "set").title, "settings.pin.saving");
    assert.equal(pinStepText("done", "set").title, "settings.pin.doneSet");
    assert.equal(pinStepText("done", "change").title, "settings.pin.doneChanged");
    assert.equal(pinStepText("done", "remove").title, "settings.pin.doneRemoved");
    assert.equal(pinStepText("error", "set").title, "settings.pin.stepError");
  });
});

describe("pinAnswer", () => {
  it("reads the helper's done sentences", () => {
    assert.deepEqual(pinAnswer("PIN changed."), { kind: "done", outcome: "changed" });
    assert.deepEqual(pinAnswer("PIN removed."), { kind: "done", outcome: "removed" });
  });

  it("reads a wrong current PIN", () => {
    assert.deepEqual(pinAnswer("The current PIN is wrong."), { kind: "wrong" });
  });

  it("reads each useful reason", () => {
    assert.deepEqual(pinAnswer("A PIN is 4 to 12 digits."), { kind: "error", reason: "length" });
    assert.deepEqual(pinAnswer("Could not read the account."), { kind: "error", reason: "account" });
    assert.deepEqual(pinAnswer("The account's password uses a format this phone cannot check."), { kind: "error", reason: "format" });
    assert.deepEqual(pinAnswer("Could not change the PIN: this phone cannot hash it."), { kind: "error", reason: "hash" });
  });

  it("treats the rest as a plain error", () => {
    for (const message of [
      "Could not read the PIN request.",
      "The PIN request was not understood.",
      "Could not remove the PIN.",
      "Could not change the PIN.",
      "",
    ])
      assert.deepEqual(pinAnswer(message), { kind: "error", reason: "" }, message);
  });

  it("maps a reason to its line", () => {
    assert.equal(pinReasonText("length"), "settings.pin.error.length");
    assert.equal(pinReasonText("account"), "settings.pin.reason.account");
    assert.equal(pinReasonText("format"), "settings.pin.reason.format");
    assert.equal(pinReasonText("hash"), "settings.pin.reason.hash");
    assert.equal(pinReasonText(""), "");
    assert.equal(pinReasonText("other"), "");
  });
});
