/**
 * @file The deck model: the four suits and thirteen ranks as code strings (`"S01"` is the ace of
 * spades), the small facts a card has (suit, rank, label, glyph, colour, foundation), a fresh deck,
 * and one shuffled by a seed so a deal can be made again from its number.
 */

import { seededRandom } from "../rng.js";

/** The four suits, in the order their foundations take. @type {readonly string[]} */
export const SUITS = Object.freeze(["S", "H", "D", "C"]);

/** The rank labels, from the ace at 1 to the king at 13. @type {readonly string[]} */
export const RANKS = Object.freeze(["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]);

/** The suit glyphs. @type {Readonly<Record<string, string>>} */
export const GLYPHS = Object.freeze({ S: "\u2660", H: "\u2665", D: "\u2666", C: "\u2663" });

/** @param {string} suit @returns {number} */
export const foundationIndex = (suit) => SUITS.indexOf(suit);

/** @param {string} code @returns {string} */
export const suitOf = (code) => code.charAt(0);

/** @param {string} code @returns {number} */
export const rankOf = (code) => Number(code.slice(1));

/** @param {string} code @returns {string} */
export const labelOf = (code) => RANKS[rankOf(code)] ?? "?";

/** @param {string} code @returns {string} */
export const glyphOf = (code) => GLYPHS[suitOf(code)] ?? "";

/** @param {string} suit @returns {boolean} */
export const isRed = (suit) => suit === "H" || suit === "D";

/** @param {string} code @returns {"red" | "dark"} */
export const colourOf = (code) => (isRed(suitOf(code)) ? "red" : "dark");

/** @param {string} suit @param {number} rank @returns {string} */
export const codeOf = (suit, rank) => suit + String(rank).padStart(2, "0");

/** The 52 cards, suit by suit and rank by rank. @returns {string[]} */
export const freshDeck = () => {
  /** @type {string[]} */
  const deck = [];
  for (const suit of SUITS) for (let rank = 1; rank <= 13; rank += 1) deck.push(codeOf(suit, rank));
  return deck;
};

/**
 * A fresh deck shuffled by `seed` (Fisher-Yates).
 * @param {number} seed
 * @returns {string[]}
 */
export const shuffledDeck = (seed) => {
  const cards = freshDeck();
  const random = seededRandom(seed);
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const held = cards[index];
    cards[index] = cards[swap];
    cards[swap] = held;
  }
  return cards;
};

export { seededRandom } from "../rng.js";
