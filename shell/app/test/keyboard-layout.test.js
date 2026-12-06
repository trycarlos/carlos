import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_LAYOUT, MAX_ROW, MAX_VARIANTS, layoutOf } from "../src/lib/keyboard-layout.js";

const ABNT2 = { name: "Português (ABNT2)", letters: ["qwertyuiop", "asdfghjklç", "zxcvbnm"], variants: { a: "áâãà", c: "ç" } };

describe("a keyboard's layout", () => {
  it("reads a layout file, with carlOS's symbols where it names none", () => {
    const layout = layoutOf(ABNT2);
    assert.ok(layout !== null);
    assert.equal(layout.name, "Português (ABNT2)");
    assert.deepEqual(layout.letters, ["qwertyuiop", "asdfghjklç", "zxcvbnm"]);
    assert.deepEqual(layout.symbols, DEFAULT_LAYOUT.symbols);
    assert.deepEqual(layout.variants, { a: "áâãà", c: "ç" });
  });

  it("keeps carlOS's long-press letters when a layout names none", () => {
    const layout = layoutOf({ name: "Plain", letters: ABNT2.letters });
    assert.deepEqual(layout?.variants, DEFAULT_LAYOUT.variants);
  });

  it("refuses a layout whose rows, keys or long-press letters do not fit", () => {
    assert.equal(layoutOf(null), null);
    assert.equal(layoutOf({ letters: ABNT2.letters }), null, "a name is needed");
    assert.equal(layoutOf({ name: "Two", letters: ["qwerty", "asdf"] }), null, "three rows");
    assert.equal(layoutOf({ name: "Long", letters: ["q".repeat(MAX_ROW + 1), "a", "z"] }), null);
    assert.equal(layoutOf({ name: "Space", letters: ["q w", "a", "z"] }), null);
    assert.equal(layoutOf({ name: "Symbols", letters: ABNT2.letters, symbols: ["1", "2"] }), null);
    assert.equal(layoutOf({ name: "Wide", letters: ABNT2.letters, variants: { ab: "á" } }), null, "one character a key");
    assert.equal(layoutOf({ name: "Many", letters: ABNT2.letters, variants: { a: "á".repeat(MAX_VARIANTS + 1) } }), null);
  });

  it("is carlOS's own by default: QWERTY with its accents", () => {
    assert.equal(DEFAULT_LAYOUT.letters[0], "qwertyuiop");
    assert.equal(DEFAULT_LAYOUT.variants.a, "áàâãä");
  });
});
