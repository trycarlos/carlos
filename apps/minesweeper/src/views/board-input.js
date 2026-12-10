/**
 * @file The pointer that plays the board: a click reveals or chords, a right click flags, a long
 * press on a touch flags, and a drag belongs to the board's own scrolling rather than the game. The
 * press and long press come from `@carlos/games`; this tells them what a cell means.
 */
import { longPress, pointerDrag } from "@carlos/games";
import minesweeper from "../controllers/minesweeper.js";

/** @typedef {HTMLElement & { setPressed: (index: number) => void }} Host */

export class BoardInput {
  /** @type {Host} */
  _host;
  /** @type {(() => void) | null} */
  _offLong = null;
  /** @type {(() => void) | null} */
  _offDrag = null;
  /** @type {((event: PointerEvent) => void) | null} */
  _rightDown = null;
  /** @type {((event: Event) => void) | null} */
  _context = null;
  _pressedIndex = -1;

  /** @param {Host} host */
  constructor(host) {
    this._host = host;
    this._offLong = longPress(host, {
      onTap: (event) => this._tap(event),
      onLongPress: (event) => this._long(event),
    });
    this._offDrag = pointerDrag(host, {
      onStart: (event) => this._press(event),
      onMove: () => this._host.setPressed(-1),
      onEnd: () => this._release(),
      onCancel: () => this._release(),
    });
    this._rightDown = (event) => this._right(event);
    this._context = (event) => event.preventDefault();
    host.addEventListener("pointerdown", this._rightDown);
    host.addEventListener("contextmenu", this._context);
  }

  /** @returns {void} */
  dispose() {
    this._offLong?.();
    this._offDrag?.();
    if (this._rightDown !== null) this._host.removeEventListener("pointerdown", this._rightDown);
    if (this._context !== null) this._host.removeEventListener("contextmenu", this._context);
    this._offLong = null;
    this._offDrag = null;
    this._rightDown = null;
    this._context = null;
  }

  /** @param {PointerEvent} event @returns {number} */
  _index(event) {
    const target = event.target;
    if (!(target instanceof Element)) return -1;
    const cell = target.closest(".cell");
    if (cell === null) return -1;
    const index = Number(cell.getAttribute("data-index"));
    return Number.isInteger(index) && index >= 0 ? index : -1;
  }

  /** @param {PointerEvent} event @returns {void} */
  _press(event) {
    if (event.button !== 0) return;
    const index = this._index(event);
    if (index < 0) return;
    this._pressedIndex = index;
    this._host.setPressed(index);
  }

  /** @returns {void} */
  _release() {
    this._pressedIndex = -1;
    this._host.setPressed(-1);
  }

  /** @param {PointerEvent} event @returns {void} */
  _tap(event) {
    if (event.button !== 0) return;
    const index = this._pressedIndex >= 0 ? this._pressedIndex : this._index(event);
    if (index < 0) return;
    this._host.setPressed(-1);
    if (event.pointerType === "touch") {
      const state = minesweeper.state.value;
      if (state.revealed[index] && state.counts[index] > 0) minesweeper.chord(index);
      else if (minesweeper.mode.value === "flag") minesweeper.flag(index);
      else minesweeper.reveal(index);
      return;
    }
    this._activate(index);
  }

  /** @param {PointerEvent} event @returns {void} */
  _long(event) {
    if (event.pointerType !== "touch") return;
    const index = this._pressedIndex >= 0 ? this._pressedIndex : this._index(event);
    if (index < 0) return;
    this._host.setPressed(-1);
    minesweeper.flag(index);
  }

  /** @param {PointerEvent} event @returns {void} */
  _right(event) {
    if (event.button !== 2) return;
    const index = this._index(event);
    if (index < 0) return;
    event.preventDefault();
    minesweeper.flag(index);
  }

  /** @param {number} index @returns {void} */
  _activate(index) {
    const state = minesweeper.state.value;
    if (state.revealed[index] && state.counts[index] > 0) minesweeper.chord(index);
    else minesweeper.reveal(index);
  }
}
