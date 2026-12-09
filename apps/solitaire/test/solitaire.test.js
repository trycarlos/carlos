import assert from "node:assert/strict";
import { describe, it } from "node:test";
import solitaire from "../src/controllers/solitaire.js";
import { isWon } from "../src/lib/klondike.js";

describe("the solitaire controller", () => {
  it("starts with a full deal and can draw, undo and deal again", () => {
    assert.equal(solitaire.state.value.stock.length, 24);
    assert.equal(isWon(solitaire.state.value), false);
    const stock = solitaire.state.value.stock.length;
    assert.equal(solitaire.drawMove(), true);
    assert.equal(solitaire.state.value.stock.length, stock - solitaire.draw.value);
    assert.equal(solitaire.moves.value, 1);
    assert.equal(solitaire.undo(), true);
    assert.equal(solitaire.state.value.stock.length, stock);
    solitaire.newGame();
    assert.equal(solitaire.moves.value, 0);
  });
});
