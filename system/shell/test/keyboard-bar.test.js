import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { barOf, TOOL_ICONS, toolsFor } from "../src/lib/keyboard-bar.js";

describe("barOf", () => {
  it("shows the extra keys over everything", () => {
    assert.equal(barOf({ extra: true, picked: true, logins: true, words: true }), "extra");
    assert.equal(barOf({ extra: true, picked: false, logins: false, words: false }), "extra");
  });

  it("shows the tools when asked, over logins and words", () => {
    assert.equal(barOf({ extra: false, picked: true, logins: true, words: true }), "tools");
    assert.equal(barOf({ extra: false, picked: true, logins: false, words: true }), "tools");
  });

  it("shows logins over words", () => {
    assert.equal(barOf({ extra: false, picked: false, logins: true, words: true }), "logins");
    assert.equal(barOf({ extra: false, picked: false, logins: true, words: false }), "logins");
  });

  it("shows the words when one is offered, and the tools when none is", () => {
    assert.equal(barOf({ extra: false, picked: false, logins: false, words: true }), "words");
    assert.equal(barOf({ extra: false, picked: false, logins: false, words: false }), "tools");
  });
});

describe("toolsFor", () => {
  it("gives Paste, emoji and the extra keys without assist", () => {
    assert.deepEqual(toolsFor({ assist: false, translating: false }), [
      { id: "paste", icon: "os-paste", on: false },
      { id: "emoji", icon: TOOL_ICONS.emoji, on: false },
      { id: "keys", icon: TOOL_ICONS.keys, on: false },
    ]);
  });

  it("gives translation, Carlos, Paste, emoji and the extra keys with assist, in that order", () => {
    assert.deepEqual(toolsFor({ assist: true, translating: false }), [
      { id: "translate", icon: TOOL_ICONS.translate, on: false },
      { id: "carlos", icon: TOOL_ICONS.carlos, on: false },
      { id: "paste", icon: "os-paste", on: false },
      { id: "emoji", icon: "os-emoji", on: false },
      { id: "keys", icon: "os-keys", on: false },
    ]);
  });

  it("lights only translation, and only while translating", () => {
    const translating = toolsFor({ assist: true, translating: true });
    assert.deepEqual(translating.filter((one) => one.on).map((one) => one.id), ["translate"]);
    const notTranslating = toolsFor({ assist: true, translating: false });
    assert.equal(notTranslating.some((one) => one.on), false);
    assert.equal(toolsFor({ assist: false, translating: true }).some((one) => one.on), false);
  });
});
