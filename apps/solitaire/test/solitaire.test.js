import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { unwrapSave } from "@carlos/games";
import solitaire from "../src/controllers/solitaire.js";
import { deal, isWon } from "../src/lib/klondike.js";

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

describe("a save the host checked", () => {
  it("reads the bare value and the { data, intact } answer", () => {
    const bare = { seed: 5 };
    assert.deepEqual(unwrapSave(bare), { data: bare, intact: true });
    assert.deepEqual(unwrapSave({ data: bare, intact: false }), { data: bare, intact: false });
    assert.equal(unwrapSave(null), null);
  });

  it("does not count an intact:false save when the game finishes", async () => {
    const data = { version: 1, seed: 5, state: deal(5), draw: 3, moves: 2, elapsed: 10, won: false, counted: false };
    const carlos = /** @type {import("@carlos/host").Carlos} */ (/** @type {unknown} */ ({
      request: async (/** @type {string} */ name) => name === "games.load" ? { data, intact: false } : null,
    }));
    solitaire.carlos = carlos;
    solitaire._saves?.attach(carlos);
    await solitaire._loadSave();
    assert.equal(solitaire.notCounted.value, true);
    solitaire._gameActive = true;
    solitaire._counted = false;
    const before = { ...solitaire.stats.value };
    solitaire.elapsed.value = 12;
    solitaire._endGame(true);
    assert.deepEqual(solitaire.stats.value, before);
    solitaire.carlos = null;
    solitaire.notCounted.value = false;
    solitaire._notCounted = false;
    solitaire._gameActive = false;
    solitaire._counted = false;
    solitaire.newGame();
  });
});
