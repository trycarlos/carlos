import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PHONE_WIDTH, TEXT_SIZES, inputOf, layoutWidthOf, modeOf, sizeIn, sizeOf, zoomFor } from "../src/lib/size.js";

describe("the phone's size and text size", () => {
  it("lays a phone out at 360 by default, narrower (larger) or wider (smaller) by the text size", () => {
    assert.equal(layoutWidthOf("default"), PHONE_WIDTH);
    assert.equal(layoutWidthOf("larger"), 300);
    assert.equal(layoutWidthOf("small"), 400);
    assert.equal(layoutWidthOf("huge"), PHONE_WIDTH);
    assert.deepEqual(TEXT_SIZES.map((size) => size.id), ["small", "default", "large", "larger"]);
  });

  it("takes the mode from the person, then the machine, then the width", () => {
    assert.equal(modeOf("phone", "desktop", 1920), "phone", "the person's pin wins");
    assert.equal(modeOf("desktop", "phone", 540), "desktop");
    assert.equal(modeOf("auto", "phone", 1920), "phone", "the machine's form is not its window's width");
    assert.equal(modeOf("auto", "desktop", 390), "desktop");
    assert.equal(modeOf("auto", undefined, 390), "phone", "a tab falls back to its width");
    assert.equal(modeOf(undefined, undefined, 1440), "desktop");
  });

  it("lays a phone out Compact at any width, and a desktop never Compact", () => {
    assert.equal(sizeIn("phone", 1920), "compact");
    assert.equal(sizeIn("desktop", 540), "medium");
    assert.equal(sizeIn("desktop", 900), "medium");
    assert.equal(sizeIn("desktop", 1920), "expanded");
  });

  it("takes a fine or hovering pointer as a pointer and a keyboard, even with touch", () => {
    assert.deepEqual(inputOf({ touch: false, fine: false }), { touch: false, keyboard: true, pointer: true });
    assert.deepEqual(inputOf({ touch: true, fine: true }), { touch: true, keyboard: true, pointer: true });
    assert.deepEqual(inputOf({ touch: true, fine: false }), { touch: true, keyboard: false, pointer: false });
  });

  it("zooms a phone's 540 px screen to its layout width, and nothing else", () => {
    assert.equal(zoomFor("compact", 540), 1.5);
    assert.equal(zoomFor("compact", 540, 300), 1.8);
    assert.equal(zoomFor("compact", 390), 1, "a phone-sized tab is not zoomed");
    assert.equal(zoomFor("expanded", 1920, 300), 1);
    assert.equal(zoomFor("compact", 1280), 2, "a tablet in the phone's mode is a big phone, at most twice");
    assert.equal(sizeOf(540), "compact");
  });

  it("caps the enlargement only when the machine is not a handset", () => {
    assert.equal(zoomFor("compact", 1280, PHONE_WIDTH, true), 2, "a tablet, or nothing known, is capped");
    assert.equal(zoomFor("compact", 1280, PHONE_WIDTH, false), 1280 / PHONE_WIDTH, "a handset grows with its panel");
    assert.equal(zoomFor("compact", 540, PHONE_WIDTH, false), 1.5, "under the cap the two agree");
    assert.equal(zoomFor("expanded", 1920, PHONE_WIDTH, false), 1, "a desktop is still not zoomed");
  });
});
