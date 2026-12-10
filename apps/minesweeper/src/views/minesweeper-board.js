/**
 * @file The board: square cells as carlOS's Metro surface, raised while hidden and flat once open,
 * the numbers in distinct colours, and a flag or a mine drawn as a geometric SVG. Newly opened
 * cells ripple out from the click, a loss ripples its mines from the one hit, and a win waves the
 * board to the game's colour.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { coordsOf } from "@carlos/games/grid";
import { levelOf } from "../lib/minesweeper.js";
import minesweeper from "../controllers/minesweeper.js";
import { BoardInput } from "./board-input.js";

/** @returns {boolean} */
const reduced = () => {
  try {
    return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
};

/** @returns {import("@lightstart/light/html").TemplateResult} */
const flagGlyph = () => html`<svg class="flag-glyph" viewBox="0 0 24 24" aria-hidden="true">
  <line x1="7" y1="3" x2="7" y2="21" stroke="currentColor" stroke-width="2" stroke-linecap="square"></line>
  <path d="M8 3 L20 7 L8 11 Z" fill="currentColor"></path>
</svg>`;

/** @returns {import("@lightstart/light/html").TemplateResult} */
const mineGlyph = () => html`<svg class="mine-glyph" viewBox="0 0 24 24" aria-hidden="true">
  <g stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <line x1="12" y1="3" x2="12" y2="6"></line>
    <line x1="12" y1="18" x2="12" y2="21"></line>
    <line x1="3" y1="12" x2="6" y2="12"></line>
    <line x1="18" y1="12" x2="21" y2="12"></line>
    <line x1="5.6" y1="5.6" x2="7.7" y2="7.7"></line>
    <line x1="16.3" y1="16.3" x2="18.4" y2="18.4"></line>
    <line x1="18.4" y1="5.6" x2="16.3" y2="7.7"></line>
    <line x1="7.7" y1="16.3" x2="5.6" y2="18.4"></line>
  </g>
  <circle cx="12" cy="12" r="5.2" fill="currentColor"></circle>
  <circle class="mine-shine" cx="10.2" cy="10.2" r="1.4"></circle>
</svg>`;

class MinesweeperBoard extends View {
  pressed = signal(-1);
  /** @type {BoardInput | null} */
  _input = null;
  /** @type {{ revealed: boolean[], status: string } | null} */
  _before = null;

  firstUpdated() {
    this._input ??= new BoardInput(this);
  }

  /** @param {number} index @returns {void} */
  setPressed(index) {
    this.pressed.value = index;
  }

  disconnected() {
    this._input?.dispose();
    this._input = null;
  }

  willUpdate() {
    const state = minesweeper.state.value;
    this._before = { revealed: [...state.revealed], status: state.status };
  }

  updated() {
    const before = this._before;
    const state = minesweeper.state.value;
    if (before === null || reduced()) return;
    if (state.status === "won" && before.status !== "won") {
      this._wave();
      return;
    }
    if (state.status === "lost" && before.status !== "lost") {
      this._loss(state.exploded);
      return;
    }
    const opened = [];
    for (let index = 0; index < state.revealed.length; index += 1)
      if (!before.revealed[index] && state.revealed[index]) opened.push(index);
    if (opened.length > 0) this._ripple(opened, minesweeper.lastReveal.value);
  }

  /** @param {number} index @param {number} origin @returns {number} */
  _delay(index, origin) {
    if (origin < 0) return 0;
    const cols = levelOf(minesweeper.level.value).cols;
    const from = coordsOf(origin, cols);
    const at = coordsOf(index, cols);
    const ring = Math.max(Math.abs(at.row - from.row), Math.abs(at.col - from.col));
    return Math.min(300, ring * 12);
  }

  /**
   * @param {number[]} indices
   * @param {number} origin
   * @returns {void}
   */
  _ripple(indices, origin) {
    for (const index of indices) {
      const cell = this.querySelector(`.cell[data-index="${index}"]`);
      if (!(cell instanceof HTMLElement)) continue;
      cell.animate(
        [{ opacity: "0.25", transform: "scale(0.88)" }, { opacity: "1", transform: "scale(1)" }],
        { duration: 170, delay: this._delay(index, origin), easing: "ease-out" },
      );
    }
  }

  /** @param {number} exploded @returns {void} */
  _loss(exploded) {
    for (const cell of this.querySelectorAll(".cell.mine, .cell.wrong")) {
      if (!(cell instanceof HTMLElement)) continue;
      const index = Number(cell.getAttribute("data-index"));
      cell.animate(
        [{ opacity: "0", transform: "scale(0.5)" }, { opacity: "1", transform: "scale(1)" }],
        { duration: 180, delay: this._delay(index, exploded), easing: "ease-out" },
      );
    }
  }

  /** @returns {void} */
  _wave() {
    const accent = getComputedStyle(this).getPropertyValue("--ms-accent").trim() || "#0a7d8c";
    const cols = levelOf(minesweeper.level.value).cols;
    for (const cell of this.querySelectorAll(".cell")) {
      if (!(cell instanceof HTMLElement)) continue;
      const index = Number(cell.getAttribute("data-index"));
      const { row, col } = coordsOf(index, cols);
      const delay = Math.min(300, (row + col) * 16);
      const current = getComputedStyle(cell).backgroundColor;
      cell.animate(
        [{ backgroundColor: current }, { backgroundColor: accent }],
        { duration: 420, delay, easing: "ease-in-out", fill: "both" },
      );
    }
  }

  /** @param {number} index @returns {import("@lightstart/light/html").TemplateResult | typeof nothing} */
  cell(index) {
    const state = minesweeper.state.value;
    const open = state.revealed[index];
    const mark = state.marks[index];
    const lost = state.status === "lost";
    const mine = state.placed && state.mines[index];
    const exploded = lost && state.exploded === index;
    const wrong = lost && mark === 1 && !mine;
    const shownMine = lost && mine;
    const shown = open || shownMine || wrong;
    let kind = "";
    /** @type {import("@lightstart/light/html").TemplateResult | typeof nothing} */
    let body = nothing;
    if (shownMine) {
      kind = exploded ? "mine exploded" : "mine";
      body = mineGlyph();
    } else if (wrong) {
      kind = "wrong";
      body = html`${flagGlyph()}<span class="cross"></span>`;
    } else if (mark === 1) {
      kind = "flag";
      body = flagGlyph();
    } else if (mark === 2) {
      kind = "question";
      body = html`<span class="question-mark">?</span>`;
    } else if (open && state.counts[index] > 0) {
      kind = "n" + state.counts[index];
      body = html`<span class="num">${state.counts[index]}</span>`;
    }
    const focus = minesweeper.focus.value === index;
    const classes = ["cell", shown ? "open" : "closed", kind, focus ? "focus" : "", this.pressed.value === index ? "pressed" : ""].filter((name) => name.length > 0).join(" ");
    return html`<div class=${classes} data-index=${index} role="gridcell">${body}</div>`;
  }

  render() {
    const level = levelOf(minesweeper.level.value);
    const cells = Array.from({ length: level.rows * level.cols }, (_value, index) => this.cell(index));
    return html`<div class="board" style="--cols:${level.cols};" role="grid" aria-label="Minesweeper">${cells}</div>`;
  }
}

View.register("minesweeper-board", MinesweeperBoard);
