import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inkOn, luminance, markOf, MARK_FALLBACK } from "../app-mark/mark.js";

/**
 * @param {Partial<import("../app-mark/mark.js").AppRecord>} changes
 * @returns {import("../app-mark/mark.js").AppRecord}
 */
const app = (changes) => ({
  id: "app",
  name: "App",
  icon: { name: "", url: "", file: "", text: "", ink: false },
  color: "#128c4a",
  ...changes,
});

describe("an app's mark", () => {
  it("takes the picture before the glyph, the glyph before the letters, the letters before the name", () => {
    assert.equal(markOf(app({ icon: { name: "app-whatsapp", url: "https://example.com/i.png", file: "", text: "W", ink: false } })).image, "https://example.com/i.png");
    assert.equal(markOf(app({ icon: { name: "app-whatsapp", url: "", file: "", text: "W", ink: false } })).glyph, "app-whatsapp");
    assert.equal(markOf(app({ icon: { name: "", url: "", file: "", text: "W", ink: false } })).text, "W");
    assert.equal(markOf(app({ name: "element" })).text, "E");
  });

  it("draws a palette colour through the theme's variable, and anything else as it is", () => {
    assert.equal(markOf(app({ color: "#0050ef" })).color, "var(--color-cobalt)");
    assert.equal(markOf(app({ color: "#d97757" })).color, "#d97757");
    assert.equal(markOf(app({ color: "" })).color, "var(--color-steel)");
    assert.equal(markOf(app({ color: "" }), (colour) => colour).color, MARK_FALLBACK);
  });

  it("makes text dark when the record says so or the colour is light", () => {
    assert.equal(markOf(app({ color: "#128c4a" })).ink, false);
    assert.equal(markOf(app({ color: "#128c4a", icon: { name: "", url: "", file: "", text: "W", ink: true } })).ink, true);
    assert.equal(markOf(app({ color: "#f4f4f2" })).ink, true);
    assert.equal(markOf(app({ color: "#000000" })).ink, false);
  });
});

describe("colour light and ink", () => {
  it("reads white as light and black as dark, and anything else as dark", () => {
    assert.ok(luminance("#ffffff") > 0.9);
    assert.equal(luminance("#000000"), 0);
    assert.equal(luminance("not a colour"), 0);
    assert.equal(inkOn("#ffffff"), true);
    assert.equal(inkOn("#000000"), false);
    assert.equal(inkOn("#000000", true), true);
  });
});
