/**
 * @file The deck model: the four suits and thirteen ranks as code strings (`"S01"` is the ace of
 * spades), the small facts a card has (suit, rank, label, glyph, colour, foundation), a fresh deck,
 * and one shuffled by a seed so a deal can be made again from its number. The themes are here too.
 */

import { freshDeck } from "./codes.js";
import { seededRandom } from "../rng.js";

export {
  SUITS,
  RANKS,
  GLYPHS,
  foundationIndex,
  suitOf,
  rankOf,
  labelOf,
  glyphOf,
  isRed,
  colourOf,
  codeOf,
  freshDeck,
} from "./codes.js";

export {
  CARD_THEMES,
  CLASSIC_DIR,
  CLASSIC_FILES,
  cardFaceUrl,
  cardTheme,
  classicFaceFile,
  classicImage,
  drawsFaces,
  isCardTheme,
  preloadTheme,
  setCardTheme,
} from "./themes.js";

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
