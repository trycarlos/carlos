/**
 * @file Klondike's rules as plain functions over a plain state: the deal from a seed, what a move
 * is and whether it is legal, applying it, where a card wants to go, the safe cards to the
 * foundations, the automatic finish, the win, and the state a save keeps. No DOM, no clock.
 */
import { colourOf, rankOf, suitOf, shuffledDeck } from "@carlos/games/cards";

/** @typedef {{ stock: string[], waste: string[], foundations: string[][], tableau: { cards: string[], up: number }[] }} GameState */
/** @typedef {{ zone: "waste" } | { zone: "tableau", pile: number, index: number }} Source */
/** @typedef {{ zone: "tableau", pile: number } | { zone: "foundation", index: number }} Target */
/** @typedef {{ type: "draw" } | { type: "move", from: Source, to: Target }} Move */

/** @param {GameState} state @returns {GameState} */
export const cloneState = (state) => ({
  stock: [...state.stock],
  waste: [...state.waste],
  foundations: state.foundations.map((foundation) => [...foundation]),
  tableau: state.tableau.map((pile) => ({ cards: [...pile.cards], up: pile.up })),
});

/**
 * A new deal from `seed`: seven tableau piles, one more card each and only the last face up, and
 * the rest in the stock. The last element of every pile is its top.
 * @param {number} seed
 * @returns {GameState}
 */
export const deal = (seed) => {
  const cards = shuffledDeck(seed);
  /** @type {{ cards: string[], up: number }[]} */
  const tableau = [];
  let cursor = 0;
  for (let pile = 0; pile < 7; pile += 1) {
    const count = pile + 1;
    tableau.push({ cards: cards.slice(cursor, cursor + count), up: 1 });
    cursor += count;
  }
  return { stock: cards.slice(cursor), waste: [], foundations: [[], [], [], []], tableau };
};

/** @param {string[]} pile @returns {string | null} */
const topOf = (pile) => (pile.length === 0 ? null : pile[pile.length - 1]);

/** @param {GameState} state @param {number} index @returns {string | null} */
export const foundationTop = (state, index) => topOf(state.foundations[index] ?? []);

/** @param {GameState} state @param {number} pile @returns {string | null} */
export const tableauTop = (state, pile) => topOf(state.tableau[pile]?.cards ?? []);

/**
 * The face-up run that starts at `index` in a tableau pile, or null when the index is not face up
 * or the cards do not descend in colour.
 * @param {GameState} state
 * @param {number} pile
 * @param {number} index
 * @returns {string[] | null}
 */
export const runFrom = (state, pile, index) => {
  const entry = state.tableau[pile];
  if (entry === undefined) return null;
  const firstUp = entry.cards.length - entry.up;
  if (index < firstUp || index >= entry.cards.length) return null;
  const cards = entry.cards.slice(index);
  for (let step = 1; step < cards.length; step += 1) {
    const above = cards[step - 1];
    const below = cards[step];
    if (rankOf(below) !== rankOf(above) - 1 || colourOf(below) === colourOf(above)) return null;
  }
  return cards;
};

/**
 * Whether `code` may stand on `onto` in the tableau: a king on nothing, else one rank lower and
 * the other colour.
 * @param {string} code
 * @param {string | null} onto
 * @returns {boolean}
 */
export const canPlaceOnTableau = (code, onto) => {
  if (onto === null) return rankOf(code) === 13;
  return rankOf(code) === rankOf(onto) - 1 && colourOf(code) !== colourOf(onto);
};

/**
 * Whether `code` may go home to the foundation whose top is `onto`: an ace on nothing, else the
 * next rank of the same suit.
 * @param {string} code
 * @param {string | null} onto
 * @returns {boolean}
 */
export const canPlaceOnFoundation = (code, onto) => {
  if (onto === null) return rankOf(code) === 1;
  return suitOf(code) === suitOf(onto) && rankOf(code) === rankOf(onto) + 1;
};

/** @param {number} value @returns {boolean} */
const atPile = (value) => Number.isInteger(value) && value >= 0 && value < 7;

/** @param {number} value @returns {boolean} */
const atFoundation = (value) => Number.isInteger(value) && value >= 0 && value < 4;

/**
 * Whether a move may be made now.
 * @param {GameState} state
 * @param {Move} move
 * @returns {boolean}
 */
export const legalMove = (state, move) => {
  if (move.type === "draw") return state.stock.length > 0 || state.waste.length > 0;
  const { from, to } = move;
  if (to.zone === "tableau" && !atPile(to.pile)) return false;
  if (to.zone === "foundation" && !atFoundation(to.index)) return false;
  if (from.zone === "waste") {
    const card = topOf(state.waste);
    if (card === null) return false;
    if (to.zone === "foundation") return canPlaceOnFoundation(card, foundationTop(state, to.index));
    return canPlaceOnTableau(card, tableauTop(state, to.pile));
  }
  if (from.zone === "tableau") {
    if (!atPile(from.pile)) return false;
    if (to.zone === "tableau" && to.pile === from.pile) return false;
    const run = runFrom(state, from.pile, from.index);
    if (run === null || run.length === 0) return false;
    if (to.zone === "foundation") return run.length === 1 && canPlaceOnFoundation(run[0], foundationTop(state, to.index));
    return canPlaceOnTableau(run[0], tableauTop(state, to.pile));
  }
  return false;
};

/** @param {GameState} state @param {number} draw @returns {GameState} */
const drawCards = (state, draw) => {
  if (state.stock.length === 0) {
    state.stock = [...state.waste].reverse();
    state.waste = [];
    return state;
  }
  const count = Math.min(draw, state.stock.length);
  const taken = state.stock.splice(state.stock.length - count, count);
  state.waste.push(...taken);
  return state;
};

/**
 * The state after `move`; the caller has checked `legalMove`. A draw with an empty stock recycles
 * the waste instead.
 * @param {GameState} state
 * @param {Move} move
 * @param {number} [draw]
 * @returns {GameState}
 */
export const applyMove = (state, move, draw = 1) => {
  const next = cloneState(state);
  if (move.type === "draw") return drawCards(next, draw);
  const { from, to } = move;
  /** @type {string[]} */
  let cards;
  if (from.zone === "waste") cards = next.waste.splice(next.waste.length - 1, 1);
  else {
    const pile = next.tableau[from.pile];
    const down = pile.cards.length - pile.up;
    cards = pile.cards.splice(from.index);
    pile.up = pile.cards.length === 0 ? 0 : Math.max(1, pile.cards.length - down);
  }
  if (to.zone === "foundation") next.foundations[to.index].push(cards[0]);
  else {
    const pile = next.tableau[to.pile];
    pile.cards.push(...cards);
    pile.up += cards.length;
  }
  return next;
};

/**
 * Where a card or run from `source` wants to go: the foundation first when it is a single top
 * card, else the first tableau pile that takes it. Null when nothing does.
 * @param {GameState} state
 * @param {Source} source
 * @returns {Move | null}
 */
export const bestMove = (state, source) => {
  if (source.zone === "waste") {
    const card = topOf(state.waste);
    if (card === null) return null;
    for (let index = 0; index < 4; index += 1)
      if (canPlaceOnFoundation(card, foundationTop(state, index)))
        return { type: "move", from: { zone: "waste" }, to: { zone: "foundation", index } };
    for (let pile = 0; pile < 7; pile += 1)
      if (canPlaceOnTableau(card, tableauTop(state, pile)))
        return { type: "move", from: { zone: "waste" }, to: { zone: "tableau", pile } };
    return null;
  }
  const run = runFrom(state, source.pile, source.index);
  if (run === null) return null;
  const from = { zone: /** @type {"tableau"} */ ("tableau"), pile: source.pile, index: source.index };
  if (run.length === 1 && source.index === state.tableau[source.pile].cards.length - 1)
    for (let index = 0; index < 4; index += 1)
      if (canPlaceOnFoundation(run[0], foundationTop(state, index)))
        return { type: "move", from, to: { zone: "foundation", index } };
  for (let pile = 0; pile < 7; pile += 1)
    if (pile !== source.pile && canPlaceOnTableau(run[0], tableauTop(state, pile)))
      return { type: "move", from, to: { zone: "tableau", pile } };
  return null;
};

/**
 * The move that sends the top card of `source` to a foundation, or null when it cannot go home.
 * @param {GameState} state
 * @param {Source} source
 * @returns {Move | null}
 */
export const foundationMove = (state, source) => {
  const move = bestMove(state, source);
  return move !== null && move.type === "move" && move.to.zone === "foundation" ? move : null;
};

/**
 * A move from a source to a target, for a drop or a keyboard place; null when there is none.
 * @param {Source} source
 * @param {Target} target
 * @returns {Move | null}
 */
export const moveBetween = (source, target) => {
  if (source.zone === "waste") return { type: "move", from: { zone: "waste" }, to: target };
  if (source.zone === "tableau")
    return { type: "move", from: { zone: "tableau", pile: source.pile, index: source.index }, to: target };
  return null;
};

/**
 * Every safe card moved home, one move after another, as far as the foundations allow.
 * @param {GameState} state
 * @param {number} [draw]
 * @returns {{ state: GameState, moves: Move[] }}
 */
export const autoFoundation = (state, draw = 1) => {
  let current = cloneState(state);
  /** @type {Move[]} */
  const moves = [];
  for (;;) {
    /** @type {Move | null} */
    let found = null;
    const wasteCard = topOf(current.waste);
    if (wasteCard !== null)
      for (let index = 0; index < 4; index += 1)
        if (canPlaceOnFoundation(wasteCard, foundationTop(current, index))) {
          found = { type: "move", from: { zone: "waste" }, to: { zone: "foundation", index } };
          break;
        }
    if (found === null)
      for (let pile = 0; pile < 7 && found === null; pile += 1) {
        const card = tableauTop(current, pile);
        if (card === null) continue;
        const index = current.tableau[pile].cards.length - 1;
        for (let home = 0; home < 4; home += 1)
          if (canPlaceOnFoundation(card, foundationTop(current, home))) {
            found = { type: "move", from: { zone: "tableau", pile, index }, to: { zone: "foundation", index: home } };
            break;
          }
      }
    if (found === null) return { state: current, moves };
    current = applyMove(current, found, draw);
    moves.push(found);
  }
};

/**
 * Whether every card is face up with the stock and waste empty, so the automatic finish can run.
 * @param {GameState} state
 * @returns {boolean}
 */
export const canAutoFinish = (state) => {
  if (state.stock.length > 0 || state.waste.length > 0) return false;
  if (!state.tableau.every((pile) => pile.up === pile.cards.length)) return false;
  return autoFinishMoves(state) !== null;
};

/**
 * The moves that finish the deal from a state `canAutoFinish` accepts, or null when the greedy
 * finish cannot bring every card home.
 * @param {GameState} state
 * @returns {Move[] | null}
 */
export const autoFinishMoves = (state) => {
  const result = autoFoundation(state);
  return isWon(result.state) ? result.moves : null;
};

/**
 * Whether every foundation holds all thirteen cards of its suit.
 * @param {GameState} state
 * @returns {boolean}
 */
export const isWon = (state) => state.foundations.every((foundation) => foundation.length === 13);

/** @param {GameState} state @returns {number} */
export const homeCount = (state) => state.foundations.reduce((total, foundation) => total + foundation.length, 0);

/**
 * The state as a save keeps it: a deep copy of plain arrays and objects.
 * @param {GameState} state
 * @returns {GameState}
 */
export const serialize = (state) => cloneState(state);

/** @param {unknown} value @returns {value is string[]} */
const isCards = (value) => Array.isArray(value) && value.every((card) => typeof card === "string");

/**
 * A state read back from a save, or null when it is not a complete deal.
 * @param {unknown} value
 * @returns {GameState | null}
 */
export const deserialize = (value) => {
  if (typeof value !== "object" || value === null) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  if (!isCards(record.stock) || !isCards(record.waste)) return null;
  const foundations = record.foundations;
  if (!Array.isArray(foundations) || foundations.length !== 4 || !foundations.every((foundation) => isCards(foundation))) return null;
  const tableau = record.tableau;
  if (!Array.isArray(tableau) || tableau.length !== 7) return null;
  /** @type {{ cards: string[], up: number }[]} */
  const piles = [];
  for (const entry of tableau) {
    if (typeof entry !== "object" || entry === null) return null;
    const pile = /** @type {Record<string, unknown>} */ (entry);
    if (!isCards(pile.cards)) return null;
    if (typeof pile.up !== "number" || !Number.isInteger(pile.up) || pile.up < 0 || pile.up > pile.cards.length) return null;
    piles.push({ cards: [...pile.cards], up: pile.up });
  }
  return {
    stock: [...record.stock],
    waste: [...record.waste],
    foundations: /** @type {string[][]} */ (foundations).map((foundation) => [...foundation]),
    tableau: piles,
  };
};

/** @typedef {{ state: GameState, moves: number, elapsed: number }} UndoEntry */

/** The most moves an undo stack keeps. */
export const UNDO_LIMIT = 200;

/**
 * A snapshot kept before a move: its state, the move count and the seconds played.
 * @param {GameState} state
 * @param {number} moves
 * @param {number} elapsed
 * @returns {UndoEntry}
 */
export const snapshot = (state, moves, elapsed) => ({ state: cloneState(state), moves, elapsed });

/**
 * `stack` with `entry` on top, dropping the oldest beyond `UNDO_LIMIT`.
 * @param {UndoEntry[]} stack
 * @param {UndoEntry} entry
 * @returns {UndoEntry[]}
 */
export const remember = (stack, entry) => [...stack, entry].slice(-UNDO_LIMIT);

/**
 * The last entry and the stack without it, or null when the stack is empty.
 * @param {UndoEntry[]} stack
 * @returns {{ entry: UndoEntry, stack: UndoEntry[] } | null}
 */
export const undoTo = (stack) => {
  if (stack.length === 0) return null;
  const entry = stack[stack.length - 1];
  return { entry, stack: stack.slice(0, -1) };
};
