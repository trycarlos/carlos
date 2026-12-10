/**
 * @file The pointer that plays the board: a click reveals or chords, a right click flags, a long
 * press on a touch flags, and a drag belongs to the board's own scrolling rather than the game.
 */
import minesweeper from "../controllers/minesweeper.js";

/** @typedef {{ setPressed: (index: number) => void }} Host */

const MOVE_LIMIT = 8;
const LONG_PRESS = 350;

export class BoardInput {
  /** @type {Host} */
  _host;
  /** @type {{ index: number, x: number, y: number, pointerId: number, touch: boolean, long: boolean, moved: boolean } | null} */
  _press = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _long = null;
  /** @type {boolean} */
  _suppress = false;

  /** @param {Host} host */
  constructor(host) {
    this._host = host;
  }

  /** @returns {void} */
  dispose() {
    this._stopLong();
  }

  /** @returns {void} */
  _stopLong() {
    if (this._long === null) return;
    clearTimeout(this._long);
    this._long = null;
  }

  /**
   * @param {import("@lightstart/light/html").HandlerEvent} event
   * @param {number} index
   * @returns {void}
   */
  down(event, index) {
    if (event.buttons === 3) {
      this._suppress = true;
      minesweeper.chord(index);
      return;
    }
    const touch = event.pointerType === "touch";
    if (!touch && event.button === 2) return;
    if (!touch && event.button === 1) {
      minesweeper.chord(index);
      return;
    }
    if (!touch && event.button !== 0) return;
    this._stopLong();
    this._press = { index, x: event.clientX, y: event.clientY, pointerId: event.pointerId, touch, long: false, moved: false };
    this._host.setPressed(index);
    if (!touch) return;
    this._long = setTimeout(() => {
      this._long = null;
      const press = this._press;
      if (press === null || press.moved) return;
      press.long = true;
      this._host.setPressed(-1);
      minesweeper.flag(press.index);
    }, LONG_PRESS);
  }

  /** @param {import("@lightstart/light/html").HandlerEvent} event @returns {void} */
  move(event) {
    const press = this._press;
    if (press === null || event.pointerId !== press.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) <= MOVE_LIMIT) return;
    press.moved = true;
    this._stopLong();
    this._host.setPressed(-1);
  }

  /** @param {import("@lightstart/light/html").HandlerEvent} event @returns {void} */
  up(event) {
    const press = this._press;
    if (press === null || event.pointerId !== press.pointerId) return;
    this._press = null;
    this._stopLong();
    this._host.setPressed(-1);
    if (press.long || press.moved) return;
    if (press.touch) {
      const state = minesweeper.state.value;
      if (state.revealed[press.index] && state.counts[press.index] > 0) minesweeper.chord(press.index);
      else if (minesweeper.mode.value === "flag") minesweeper.flag(press.index);
      else minesweeper.reveal(press.index);
      return;
    }
    if (event.button === 2) return;
    if (event.button === 1) {
      minesweeper.chord(press.index);
      return;
    }
    this._activate(press.index);
  }

  /** @param {number} index @returns {void} */
  _activate(index) {
    const state = minesweeper.state.value;
    if (state.revealed[index] && state.counts[index] > 0) minesweeper.chord(index);
    else minesweeper.reveal(index);
  }

  /** @returns {void} */
  cancel() {
    this._press = null;
    this._stopLong();
    this._host.setPressed(-1);
  }

  /**
   * @param {import("@lightstart/light/html").HandlerEvent} event
   * @param {number} index
   * @returns {void}
   */
  context(event, index) {
    event.preventDefault();
    if (this._suppress) {
      this._suppress = false;
      return;
    }
    if (event.pointerType !== "touch") minesweeper.flag(index);
  }
}
