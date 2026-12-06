import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DOUBLE_SPACE_MS,
  LETTERS,
  SYMBOLS,
  isDoubleSpace,
  isSentenceEnd,
  isWordChar,
  shiftAfterChar,
  shiftAfterSpace,
  shiftAfterTap,
  variantsFor,
  wordBefore,
} from "../src/lib/keyboard.js";

describe("layouts", () => {
  it("has three rows per layout and ten keys in each of the first two", () => {
    assert.equal(LETTERS.length, 3);
    assert.equal(SYMBOLS.length, 3);
    assert.equal(LETTERS[0].length, 10);
    assert.equal(SYMBOLS[0].length, 10);
  });
});

describe("variantsFor", () => {
  it("gives a letter its accents in the shift's case", () => {
    assert.deepEqual(variantsFor("letters", "a", "off"), ["á", "à", "â", "ã", "ä"]);
    assert.deepEqual(variantsFor("letters", "a", "once"), ["Á", "À", "Â", "Ã", "Ä"]);
    assert.deepEqual(variantsFor("letters", "c", "lock"), ["Ç"]);
  });

  it("gives symbols their variants and nothing to a letter without any", () => {
    assert.deepEqual(variantsFor("symbols", ".", "off"), ["…"]);
    assert.deepEqual(variantsFor("symbols", "?", "off"), ["¿"]);
    assert.deepEqual(variantsFor("letters", "q", "off"), []);
  });
});

describe("words and sentences", () => {
  it("counts letters and apostrophes as word characters", () => {
    assert.equal(isWordChar("a"), true);
    assert.equal(isWordChar("ã"), true);
    assert.equal(isWordChar("'"), true);
    assert.equal(isWordChar("1"), false);
    assert.equal(isWordChar(" "), false);
  });

  it("knows the sentence-ending pairs", () => {
    assert.equal(isSentenceEnd(". "), true);
    assert.equal(isSentenceEnd("! "), true);
    assert.equal(isSentenceEnd("? "), true);
    assert.equal(isSentenceEnd("a "), false);
  });

  it("reads the word before a caret", () => {
    assert.equal(wordBefore("hello world", 11), "world");
    assert.equal(wordBefore("pão de ló", 3), "pão");
    assert.equal(wordBefore("hello ", 6), "");
    assert.equal(wordBefore("it's", 4), "it's");
  });
});

describe("shiftAfterChar", () => {
  it("drops a once shift after one letter", () => {
    assert.equal(shiftAfterChar("letters", "once", "q"), "off");
  });

  it("raises the next letter after a sentence ending", () => {
    assert.equal(shiftAfterChar("letters", "off", ". "), "once");
  });

  it("keeps a lock through letters and sentence endings", () => {
    assert.equal(shiftAfterChar("letters", "lock", "q"), "lock");
    assert.equal(shiftAfterChar("letters", "lock", "! "), "lock");
  });

  it("leaves symbols alone", () => {
    assert.equal(shiftAfterChar("symbols", "once", ". "), "once");
  });
});

describe("shiftAfterSpace", () => {
  it("raises the next letter after a full stop", () => {
    assert.equal(shiftAfterSpace("off", ". "), "once");
    assert.equal(shiftAfterSpace("lock", "? "), "lock");
    assert.equal(shiftAfterSpace("off", "a "), "off");
  });
});

describe("shiftAfterTap", () => {
  it("raises the next letter from off, and turns a lock off", () => {
    assert.equal(shiftAfterTap("off", false), "once");
    assert.equal(shiftAfterTap("lock", false), "off");
    assert.equal(shiftAfterTap("lock", true), "off");
  });

  it("locks the capitals on a second tap however slow, and lowers a sentence's own capital", () => {
    assert.equal(shiftAfterTap("once", true), "lock");
    assert.equal(shiftAfterTap("once", false), "off");
  });
});

describe("isDoubleSpace", () => {
  it("is a second space within the window", () => {
    assert.equal(isDoubleSpace("a ", 1000, 1000 - (DOUBLE_SPACE_MS - 1)), true);
    assert.equal(isDoubleSpace("a ", 1000, 1000 - DOUBLE_SPACE_MS), false);
    assert.equal(isDoubleSpace("ab", 1000, 999), false);
  });
});
