import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import lock, { COBALT } from "../src/controllers/lock.js";
import { PULL, clockParts, contrast, faceOf, linesBeside, modeOf, progressOf, pulled, tiltOf, unlockKey } from "../src/lib/look.js";
import { dateText, t } from "../src/lib/words.js";

const record = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8"));

describe("the face's words", () => {
  it("writes the clock stacked", () => {
    const date = new Date(2026, 11, 2, 9, 5);
    assert.deepEqual(clockParts(date), ["09", "05"]);
    assert.deepEqual(clockParts(date, "pt"), ["09", "05"]);
  });

  it("slides and unlocks in English or Portuguese", () => {
    assert.equal(t("en", "slide"), "Slide to unlock");
    assert.equal(t("pt", "slide"), "Deslize para desbloquear");
    assert.equal(t("pt", "unlock"), "Desbloquear");
  });

  it("writes the date through Intl in the person's language", () => {
    const date = new Date(2026, 11, 2, 20, 2);
    assert.equal(dateText(date, "en"), "Wednesday, 2 December");
    assert.equal(dateText(date, "pt"), "quarta-feira, 2 de dezembro");
  });
});

describe("the slide", () => {
  it("follows the finger from home to the lock", () => {
    assert.equal(progressOf(-30, 258), 0);
    assert.equal(progressOf(129, 258), 0.5);
    assert.equal(progressOf(400, 258), 1);
    assert.equal(progressOf(10, 0), 0);
  });

  it("lets the lock pull the mustache in over the last stretch only", () => {
    assert.equal(pulled(258 - PULL - 1, 258), false);
    assert.equal(pulled(258 - PULL, 258), true);
    assert.equal(pulled(500, 258), true);
  });

  it("tilts into the slide and not at rest", () => {
    assert.equal(tiltOf(0), 0);
    assert.equal(tiltOf(20), -3.5);
    assert.equal(tiltOf(200), -7);
  });
});

describe("the faces", () => {
  it("keeps the phone's face when carlOS does not say the mode", () => {
    assert.equal(modeOf(undefined), "phone");
    assert.equal(modeOf("phone"), "phone");
    assert.equal(modeOf("something"), "phone");
    assert.equal(modeOf("desktop"), "desktop");
  });

  it("picks each mode's own component", () => {
    assert.equal(faceOf("phone"), "lock-face");
    assert.equal(faceOf("desktop"), "lock-face-desktop");
  });

  it("lets a key raise the desktop face but not Tab, the modifiers or a music control", () => {
    assert.equal(unlockKey("a"), true);
    assert.equal(unlockKey("Enter"), true);
    assert.equal(unlockKey(" "), true);
    assert.equal(unlockKey("Tab"), false);
    assert.equal(unlockKey("Shift"), false);
    assert.equal(unlockKey("Control"), false);
    assert.equal(unlockKey("Alt"), false);
    assert.equal(unlockKey("Meta"), false);
    assert.equal(unlockKey("a", { inControls: true }), false);
    assert.equal(unlockKey("a", { defaultPrevented: true }), false);
  });
});

describe("the theme", () => {
  it("is carlOS's: the record only suggests Cobalt, and draws until carlOS answers in Cobalt, readable", () => {
    assert.equal(record.lock.theme, "cobalt");
    assert.equal(record.lock.themes, undefined, "a look brings no colours of its own");
    assert.ok(contrast(COBALT.ink, COBALT.ground) >= 4.5);
    assert.ok(contrast(COBALT.inkDim, COBALT.ground) >= 4.5);
  });
});

describe("the lock controller", () => {
  it("enters before it shows the face, and the face comes after the entry", () => {
    assert.equal(lock.phase.value, "entering");
    lock.entered();
    assert.equal(lock.phase.value, "face");
  });

  it("draws the phone's face until carlOS says otherwise", () => {
    assert.equal(lock.mode.value, "phone");
  });
});

describe("the music block", () => {
  it("makes the plain Playing line and the weather give way while it shows", () => {
    const lines = [{ kind: "messages" }, { kind: "next" }, { kind: "weather" }, { kind: "playing" }];
    assert.deepEqual(linesBeside(lines, true).map((line) => line.kind), ["messages", "next"]);
    assert.deepEqual(linesBeside(lines, false).map((line) => line.kind), ["messages", "next", "weather", "playing"]);
  });
});
