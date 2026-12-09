import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { codeOf, colourOf, freshDeck, shuffledDeck } from "../src/lib/cards.js";
import {
  applyMove,
  autoFinishMoves,
  autoFoundation,
  bestMove,
  canAutoFinish,
  canPlaceOnFoundation,
  canPlaceOnTableau,
  deal,
  deserialize,
  foundationMove,
  homeCount,
  isWon,
  legalMove,
  remember,
  runFrom,
  serialize,
  snapshot,
  undoTo,
} from "../src/lib/klondike.js";

/** @returns {import("../src/lib/klondike.js").GameState} */
const emptyState = () => ({
  stock: [],
  waste: [],
  foundations: [[], [], [], []],
  tableau: Array.from({ length: 7 }, () => ({ cards: [], up: 0 })),
});

/** @param {string[]} cards @param {number} up @returns {{ cards: string[], up: number }} */
const pile = (cards, up = cards.length) => ({ cards, up });

describe("the deck", () => {
  it("has every card once", () => {
    const deck = freshDeck();
    assert.equal(deck.length, 52);
    assert.equal(new Set(deck).size, 52);
    assert.equal(deck[0], "S01");
    assert.equal(deck[51], "C13");
  });

  it("shuffles the same way for the same seed and differently for another", () => {
    const first = shuffledDeck(7);
    assert.deepEqual(first, shuffledDeck(7));
    assert.notDeepEqual(first, shuffledDeck(8));
    assert.equal(new Set(first).size, 52);
  });

  it("names a card's colour", () => {
    assert.equal(colourOf("H05"), "red");
    assert.equal(colourOf("D11"), "red");
    assert.equal(colourOf("S13"), "dark");
    assert.equal(colourOf("C01"), "dark");
  });
});

describe("the deal", () => {
  it("makes seven piles, one more card each with only the top face up, and a stock", () => {
    const state = deal(42);
    assert.deepEqual(state.tableau.map((entry) => entry.cards.length), [1, 2, 3, 4, 5, 6, 7]);
    assert.ok(state.tableau.every((entry) => entry.up === 1));
    assert.equal(state.stock.length, 24);
    assert.equal(state.waste.length, 0);
    assert.equal(homeCount(state), 0);
    assert.equal(new Set([...state.stock, ...state.tableau.flatMap((entry) => entry.cards)]).size, 52);
  });

  it("deals the same game from the same seed", () => {
    assert.deepEqual(deal(3), deal(3));
    assert.notDeepEqual(deal(3), deal(4));
  });
});

describe("the rules", () => {
  it("places only a king on an empty pile, and the other colour one lower", () => {
    assert.equal(canPlaceOnTableau("S13", null), true);
    assert.equal(canPlaceOnTableau("H12", null), false);
    assert.equal(canPlaceOnTableau("H12", "S13"), true);
    assert.equal(canPlaceOnTableau("D12", "S13"), true);
    assert.equal(canPlaceOnTableau("C12", "S13"), false);
    assert.equal(canPlaceOnTableau("H11", "S13"), false);
  });

  it("places only the next rank of the same suit on a foundation", () => {
    assert.equal(canPlaceOnFoundation("S01", null), true);
    assert.equal(canPlaceOnFoundation("H01", null), true);
    assert.equal(canPlaceOnFoundation("S02", "S01"), true);
    assert.equal(canPlaceOnFoundation("H02", "S01"), false);
    assert.equal(canPlaceOnFoundation("S03", "S01"), false);
  });

  it("reads a face-up descending run of alternating colours", () => {
    const state = emptyState();
    state.tableau[0] = pile(["H10", "S09", "H08"], 2);
    assert.deepEqual(runFrom(state, 0, 1), ["S09", "H08"]);
    assert.equal(runFrom(state, 0, 0), null);
    state.tableau[1] = pile(["H09", "S09"], 2);
    assert.equal(runFrom(state, 1, 0), null);
  });

  it("refuses a move that is not legal", () => {
    const state = emptyState();
    state.tableau[0] = pile(["H05"]);
    state.tableau[1] = pile(["S06"]);
    assert.equal(legalMove(state, { type: "move", from: { zone: "tableau", pile: 0, index: 0 }, to: { zone: "tableau", pile: 1 } }), true);
    state.tableau[1] = pile(["H06"]);
    assert.equal(legalMove(state, { type: "move", from: { zone: "tableau", pile: 0, index: 0 }, to: { zone: "tableau", pile: 1 } }), false);
  });
});

describe("playing a move", () => {
  it("moves a card and flips the card it uncovered", () => {
    const state = emptyState();
    state.tableau[0] = pile(["H05", "S13"], 1);
    const after = applyMove(state, { type: "move", from: { zone: "tableau", pile: 0, index: 1 }, to: { zone: "tableau", pile: 1 } });
    assert.deepEqual(after.tableau[0], { cards: ["H05"], up: 1 });
    assert.deepEqual(after.tableau[1], { cards: ["S13"], up: 1 });
    assert.deepEqual(state.tableau[0], { cards: ["H05", "S13"], up: 1 });
  });

  it("moves a run together", () => {
    const state = emptyState();
    state.tableau[0] = pile(["H10", "S09", "H08"]);
    state.tableau[1] = pile(["S10"]);
    const after = applyMove(state, { type: "move", from: { zone: "tableau", pile: 0, index: 1 }, to: { zone: "tableau", pile: 1 } });
    assert.deepEqual(after.tableau[0].cards, ["H10"]);
    assert.deepEqual(after.tableau[1].cards, ["S10", "S09", "H08"]);
    assert.equal(after.tableau[1].up, 3);
  });

  it("sends a card home", () => {
    const state = emptyState();
    state.waste = ["S01"];
    const after = applyMove(state, { type: "move", from: { zone: "waste" }, to: { zone: "foundation", index: 0 } });
    assert.deepEqual(after.foundations[0], ["S01"]);
    assert.equal(after.waste.length, 0);
  });

  it("draws one or three, and recycles the waste when the stock is empty", () => {
    const state = emptyState();
    state.stock = ["S01", "S02", "S03", "S04"];
    const one = applyMove(state, { type: "draw" }, 1);
    assert.deepEqual(one.waste, ["S04"]);
    const three = applyMove(state, { type: "draw" }, 3);
    assert.deepEqual(three.waste, ["S02", "S03", "S04"]);
    const recycled = applyMove({ ...emptyState(), waste: ["S02", "S03"] }, { type: "draw" }, 3);
    assert.deepEqual(recycled.stock, ["S03", "S02"]);
    assert.equal(recycled.waste.length, 0);
  });
});

describe("finding a destination", () => {
  it("puts the foundation first", () => {
    const state = emptyState();
    state.foundations[0] = ["S01"];
    state.waste = ["S02"];
    state.tableau[0] = pile(["H03"]);
    const move = bestMove(state, { zone: "waste" });
    assert.equal(move?.type, "move");
    assert.deepEqual(move?.type === "move" ? move.to : null, { zone: "foundation", index: 0 });
    assert.deepEqual(foundationMove(state, { zone: "waste" }), move);
  });

  it("puts a card on a tableau pile when no foundation takes it", () => {
    const state = emptyState();
    state.waste = ["H05"];
    state.tableau[0] = pile(["S06"]);
    const move = bestMove(state, { zone: "waste" });
    assert.equal(move?.type, "move");
    assert.deepEqual(move?.type === "move" ? move.to : null, { zone: "tableau", pile: 0 });
  });

  it("has nothing to find when nothing takes the card", () => {
    const state = emptyState();
    state.waste = ["H05"];
    state.tableau[0] = pile(["S08"]);
    assert.equal(bestMove(state, { zone: "waste" }), null);
  });
});

describe("the safe cards", () => {
  it("moves every aces and then what follows home", () => {
    const state = emptyState();
    state.waste = ["S01"];
    state.tableau[0] = pile([codeOf("S", 2)]);
    const result = autoFoundation(state);
    assert.deepEqual(result.state.foundations[0], ["S01", "S02"]);
    assert.equal(result.moves.length, 2);
    assert.equal(result.state.waste.length, 0);
  });
});

describe("the automatic finish", () => {
  /** @returns {import("../src/lib/klondike.js").GameState} */
  const ordered = () => {
    const state = emptyState();
    ["S", "H", "D", "C"].forEach((suit, index) => {
      /** @type {string[]} */
      const cards = [];
      for (let rank = 13; rank >= 1; rank -= 1) cards.push(codeOf(suit, rank));
      state.tableau[index] = pile(cards);
    });
    return state;
  };

  it("offers itself when every card is face up and the stock and waste are empty", () => {
    assert.equal(canAutoFinish(ordered()), true);
    const state = ordered();
    state.stock = ["S01"];
    assert.equal(canAutoFinish(state), false);
  });

  it("wins a full scripted game", () => {
    let state = ordered();
    const moves = autoFinishMoves(state);
    assert.notEqual(moves, null);
    assert.equal(moves?.length, 52);
    for (const move of moves ?? []) {
      assert.equal(legalMove(state, move), true);
      state = applyMove(state, move);
    }
    assert.equal(isWon(state), true);
    assert.equal(homeCount(state), 52);
    assert.deepEqual(state.foundations.map((foundation) => foundation.length), [13, 13, 13, 13]);
  });
});

describe("saving and undo", () => {
  it("saves and reads a deal back", () => {
    const state = deal(11);
    assert.deepEqual(deserialize(serialize(state)), state);
    assert.equal(deserialize({ stock: [], waste: [], foundations: [], tableau: [] }), null);
    assert.equal(deserialize(null), null);
  });

  it("keeps the moves in an undo stack and gives the last one back", () => {
    const state = deal(11);
    let stack = remember([], snapshot(state, 0, 0));
    const next = applyMove(state, { type: "draw" }, 1);
    stack = remember(stack, snapshot(next, 1, 5));
    const undone = undoTo(stack);
    assert.notEqual(undone, null);
    assert.equal(undone?.entry.moves, 1);
    assert.equal(undone?.stack.length, 1);
    assert.deepEqual(undone?.entry.state, next);
    assert.equal(undoTo([]), null);
  });
});
