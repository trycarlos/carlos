/**
 * Every language has every word: light's locales-in-parity compares the dictionaries' top-level
 * keys, which here are only the areas, so this compares each area's English and Portuguese files
 * key by key, down to the leaves, and checks every leaf is text. A `{hole}` in one language must be
 * in the other too.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import en from "../src/locales/en.js";
import pt from "../src/locales/pt.js";

/**
 * Every leaf's path and its text.
 * @param {unknown} tree
 * @param {string} [prefix]
 * @returns {Map<string, unknown>}
 */
const leaves = (tree, prefix = "") => {
  /** @type {Map<string, unknown>} */
  const found = new Map();
  if (typeof tree !== "object" || tree === null) {
    found.set(prefix, tree);
    return found;
  }
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix.length > 0 ? prefix + "." + key : key;
    for (const [leaf, text] of leaves(value, path)) found.set(leaf, text);
  }
  return found;
};

/** @param {unknown} text @returns {string[]} */
const holes = (text) => (typeof text === "string" ? [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort() : []);

describe("the dictionaries", () => {
  const english = leaves(en);
  const portuguese = leaves(pt);

  it("have the same keys in every area", () => {
    const missing = [...english.keys()].filter((key) => !portuguese.has(key));
    const extra = [...portuguese.keys()].filter((key) => !english.has(key));
    assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, "Portuguese misses or adds words");
  });

  it("hold only text", () => {
    for (const [key, text] of [...english, ...portuguese]) assert.equal(typeof text, "string", key + " is not text");
  });

  it("keep the same holes in both languages", () => {
    for (const [key, text] of english) {
      if (!portuguese.has(key)) continue;
      assert.deepEqual(holes(portuguese.get(key)), holes(text), key + " has other holes in Portuguese");
    }
  });
});
