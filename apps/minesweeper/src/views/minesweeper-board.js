/**
 * @file The board: square cells as carlOS's Metro surface, raised while hidden and flat once open,
 * the numbers in distinct colours, and a flag or a mine drawn as a simple geometric glyph.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { levelOf } from "../lib/minesweeper.js";
import minesweeper from "../controllers/minesweeper.js";
import { BoardInput } from "./board-input.js";

class MinesweeperBoard extends View {
  pressed = signal(-1);
  /** @type {BoardInput | null} */
  _input = null;

  disconnected() {
    this._input?.dispose();
  }

  /** @returns {BoardInput} */
  input() {
    this._input ??= new BoardInput(this);
    return this._input;
  }

  /** @param {number} index @returns {void} */
  setPressed(index) {
    this.pressed.value = index;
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
    const live = !minesweeper.preview.value;
    const focus = minesweeper.focus.value === index;
    /** @type {import("@lightstart/light/html").TemplateResult | typeof nothing} */
    let body = nothing;
    let kind = "";
    if (lost && mine) {
      kind = exploded ? "mine exploded" : "mine";
      body = html`<span class="glyph mine-glyph"></span>`;
    } else if (wrong) {
      kind = "wrong";
      body = html`<span class="glyph flag-glyph"></span><span class="cross"></span>`;
    } else if (mark === 1) {
      kind = "flag";
      body = html`<span class="glyph flag-glyph"></span>`;
    } else if (mark === 2) {
      kind = "question";
      body = html`<span class="glyph">?</span>`;
    } else if (open && state.counts[index] > 0) {
      kind = "n" + state.counts[index];
      body = html`<span class="num">${state.counts[index]}</span>`;
    }
    const classes = ["cell", open ? "open" : "closed", kind, focus ? "focus" : "", this.pressed.value === index ? "pressed" : ""].filter((name) => name.length > 0).join(" ");
    return html`
      <div
        class=${classes}
        data-index=${index}
        role="button"
        @pointerdown=${live ? (event) => this.input().down(event, index) : undefined}
        @pointermove=${live ? (event) => this.input().move(event) : undefined}
        @pointerup=${live ? (event) => this.input().up(event) : undefined}
        @pointercancel=${live ? () => this.input().cancel() : undefined}
        @contextmenu=${live ? (event) => this.input().context(event, index) : undefined}
      >${body}</div>
    `;
  }

  render() {
    const level = levelOf(minesweeper.level.value);
    const cells = Array.from({ length: level.rows * level.cols }, (_value, index) => this.cell(index));
    return html`
      <div class="board-scroll">
        <div class="board" style="--cols:${level.cols};" role="grid" aria-label="Minesweeper">
          ${cells}
        </div>
      </div>
    `;
  }
}

View.register("minesweeper-board", MinesweeperBoard);
