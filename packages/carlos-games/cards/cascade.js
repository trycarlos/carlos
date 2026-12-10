/**
 * @file The win cascade's physics, as plain data: the 52 cards leave the foundations one at a time,
 * a king first and an ace last, taking the foundations in turn; each has a sideways speed that
 * carries it off the screen and a small lift, falls with gravity, bounces lower off the floor, and
 * hands over to the next card once it is past a side. No DOM, no clock.
 */

import { SUITS, codeOf } from "./index.js";
import { seededRandom } from "../rng.js";

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ code: string, origin: Point, x: number, y: number, vx: number, vy: number }} CascadeCard
 * @typedef {{
 *   width: number,
 *   height: number,
 *   cardWidth: number,
 *   cardHeight: number,
 *   gravity: number,
 *   cards: CascadeCard[],
 *   launched: number,
 *   done: boolean
 * }} CascadeState
 */

/** The number of cards a cascade launches. @type {number} */
export const CARD_COUNT = 52;

const BOUNCE = 0.75;

/** The cards in the order they leave: kings first, aces last, the foundations in turn. @returns {string[]} */
export const launchOrder = () => {
  /** @type {string[]} */
  const order = [];
  for (let rank = 13; rank >= 1; rank -= 1)
    for (const suit of SUITS) order.push(codeOf(suit, rank));
  return order;
};

/** @param {number} seed @param {number} index @param {number} salt @returns {number} */
const unit = (seed, index, salt) => {
  const random = seededRandom((seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0);
  random();
  return random();
};

/**
 * The cascade's starting state: the cards in launch order, each with the foundation it leaves from,
 * a speed that carries it sideways and a small lift, and the first card already leaving.
 * @param {{ foundations: Point[], width: number, height: number, cardWidth: number, cardHeight: number, seed: number }} setup
 * @returns {CascadeState}
 */
export const createCascade = ({ foundations, width, height, cardWidth, cardHeight, seed }) => {
  const scale = Math.max(0.4, Math.min(2.2, cardHeight / 112));
  const cards = launchOrder().map((code, index) => {
    const home = foundations[SUITS.indexOf(code.charAt(0))] ?? { x: 0, y: 0 };
    const direction = unit(seed, index, 0) < 0.5 ? -1 : 1;
    const speed = (2 + unit(seed, index, 1) * 5) * scale;
    const lift = (-10 + unit(seed, index, 2) * 10) * scale;
    return {
      code,
      origin: { x: home.x, y: home.y },
      x: home.x,
      y: home.y,
      vx: direction * speed,
      vy: lift,
    };
  });
  return {
    width,
    height,
    cardWidth,
    cardHeight,
    gravity: 0.98 * scale,
    cards,
    launched: cards.length === 0 ? 0 : 1,
    done: cards.length === 0,
  };
};

/**
 * The next state after one 1/60 s frame: the active card falls, bounces off the floor, and when it
 * is fully past a side the next card leaves its foundation.
 * @param {CascadeState} state
 * @returns {CascadeState}
 */
export const step = (state) => {
  if (state.done) return state;
  const cards = [...state.cards];
  const index = state.launched - 1;
  const active = cards[index];
  if (active === undefined) return { ...state, done: true };

  const card = { ...active };
  card.vy += state.gravity;
  card.x += card.vx;
  card.y += card.vy;
  const floor = state.height - state.cardHeight;
  if (card.y > floor) {
    card.y = floor;
    card.vy = -card.vy * BOUNCE;
  }
  cards[index] = card;

  const gone = card.x + state.cardWidth < 0 || card.x > state.width;
  if (!gone) return { ...state, cards };
  if (state.launched >= cards.length) return { ...state, cards, done: true };
  const next = cards[state.launched];
  cards[state.launched] = { ...next, x: next.origin.x, y: next.origin.y };
  return { ...state, cards, launched: state.launched + 1 };
};

/**
 * The card in flight, or null when the cascade is done.
 * @param {CascadeState} state
 * @returns {CascadeCard | null}
 */
export const activeCard = (state) => {
  if (state.done) return null;
  return state.cards[state.launched - 1] ?? null;
};
