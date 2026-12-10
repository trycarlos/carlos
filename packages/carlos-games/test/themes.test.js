/**
 * @file The card theme registry: the two themes, the 52 classic face files and their names.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { freshDeck } from "../cards/index.js";
import {
  CARD_THEMES,
  CLASSIC_DIR,
  CLASSIC_FILES,
  cardFaceUrl,
  classicFaceFile,
  drawsFaces,
} from "../cards/themes.js";

const here = dirname(fileURLToPath(import.meta.url));
const faces = join(here, "..", "cards", "themes", "classic");

describe("the card themes", () => {
  it("has the drawn carlos theme and the classic file theme", () => {
    assert.deepEqual(Object.keys(CARD_THEMES).sort(), ["carlos", "classic"]);
    assert.equal(drawsFaces("carlos"), true);
    assert.equal(drawsFaces("classic"), false);
    assert.equal(drawsFaces("nope"), false);
    assert.equal(cardFaceUrl("S01", "carlos"), null);
    assert.equal(cardFaceUrl("S01", "classic"), CLASSIC_DIR + "/AS.svg");
  });

  it("lists 52 classic faces with a file for each card", () => {
    const deck = freshDeck();
    assert.equal(Object.keys(CLASSIC_FILES).length, 52);
    assert.deepEqual(Object.keys(CLASSIC_FILES).sort(), [...deck].sort());
    for (const code of deck) {
      const file = classicFaceFile(code);
      assert.equal(CLASSIC_FILES[code], file);
      const path = join(faces, file);
      assert.equal(existsSync(path), true, `missing ${file}`);
      assert.match(readFileSync(path, "utf8"), /^<svg[^>]*viewBox=/);
    }
  });

  it("names the files by rank and suit, like AS.svg, 10H.svg and KD.svg", () => {
    assert.equal(classicFaceFile("S01"), "AS.svg");
    assert.equal(classicFaceFile("H10"), "10H.svg");
    assert.equal(classicFaceFile("D13"), "KD.svg");
  });
});
