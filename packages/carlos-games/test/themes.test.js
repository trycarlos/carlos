/**
 * @file The card theme registry: the two themes, the 52 classic faces and three shared court
 * figures, and their names.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { freshDeck, rankOf } from "../cards/index.js";
import {
  CARD_THEMES,
  CLASSIC_COURT_BOX,
  CLASSIC_DIR,
  CLASSIC_FIGURES,
  CLASSIC_FILES,
  cardFaceUrl,
  classicFaceFile,
  classicFigureFile,
  classicFigureUrl,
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

  it("adds three shared court figures beside the 52 faces", () => {
    assert.deepEqual(Object.keys(CLASSIC_FIGURES).sort(), ["J", "K", "Q"]);
    for (const letter of ["J", "Q", "K"]) {
      assert.equal(CLASSIC_FIGURES[letter], `court-${letter}.svg`);
      const path = join(faces, CLASSIC_FIGURES[letter]);
      assert.equal(existsSync(path), true, `missing court-${letter}.svg`);
      assert.match(readFileSync(path, "utf8"), /^<svg[^>]*viewBox=/);
    }
  });

  it("gives each court card its rank's figure, shared across the four suits", () => {
    for (const suit of ["S", "H", "D", "C"]) {
      assert.equal(classicFigureFile(suit + "11"), "court-J.svg");
      assert.equal(classicFigureFile(suit + "12"), "court-Q.svg");
      assert.equal(classicFigureFile(suit + "13"), "court-K.svg");
      assert.equal(classicFigureFile(suit + "01"), null);
      assert.equal(classicFigureFile(suit + "10"), null);
    }
    assert.equal(classicFigureUrl("S11", "classic"), CLASSIC_DIR + "/court-J.svg");
    assert.equal(classicFigureUrl("H13", "classic"), CLASSIC_DIR + "/court-K.svg");
    assert.equal(classicFigureUrl("S11", "carlos"), null);
    assert.equal(classicFigureUrl("S01", "classic"), null);
  });

  it("draws the portrait box as card percentages and leaves the court frames figureless", () => {
    assert.deepEqual({ ...CLASSIC_COURT_BOX }, { left: 20, top: 15.43, width: 60, height: 69.14 });
    for (const code of freshDeck().filter((card) => rankOf(card) > 10)) {
      const text = readFileSync(join(faces, classicFaceFile(code)), "utf8");
      assert.doesNotMatch(text, /<symbol/, `${code} embeds a figure`);
      assert.doesNotMatch(text, /viewBox="-82\.4/, `${code} embeds the figure art`);
      assert.match(text, /id="pip"/);
    }
  });
});
