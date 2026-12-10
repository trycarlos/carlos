/**
 * @file The game's frame: the slim bar with the mines left, the clock, the mode, New game, the
 * level and the menu, the board, the pause, the menu, the end of a board, and the shortcuts.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import { boardMetrics } from "../lib/layout.js";
import { levelOf, minesLeft, revealedCount } from "../lib/minesweeper.js";
import minesweeper from "../controllers/minesweeper.js";

/** @typedef {import("../lib/minesweeper.js").LevelId} LevelId */

class MinesweeperRoot extends View {
  menu = signal(false);
  /** @type {((event: KeyboardEvent) => void) | null} */
  _keys = null;
  /** @type {(() => void) | null} */
  _resize = null;

  firstUpdated() {
    this._keys = (event) => this.key(event);
    window.addEventListener("keydown", this._keys);
    this._resize = () => this.size();
    window.addEventListener("resize", this._resize);
    this.size();
  }

  disconnected() {
    if (this._keys !== null) window.removeEventListener("keydown", this._keys);
    if (this._resize !== null) window.removeEventListener("resize", this._resize);
  }

  updated() {
    if (minesweeper.ready.value) this.size();
  }

  /** @returns {void} */
  size() {
    const width = this.clientWidth || window.innerWidth || 390;
    const height = this.clientHeight || window.innerHeight || 844;
    const size = boardMetrics(width, height, levelOf(minesweeper.level.value));
    this.style.setProperty("--ms-cell", `${size.cell.toFixed(2)}px`);
    this.style.setProperty("--ms-gap", `${size.gap}px`);
    this.style.setProperty("--ms-pad", `${size.pad}px`);
  }

  /** @returns {void} */
  deal() {
    const state = minesweeper.state.value;
    if (state.status === "playing" && revealedCount(state) > 0 && !window.confirm(t("minesweeper.confirmNew"))) return;
    minesweeper.newGame();
  }

  /** @param {LevelId} id @returns {void} */
  pickLevel(id) {
    const state = minesweeper.state.value;
    if (id !== minesweeper.level.value && state.status === "playing" && revealedCount(state) > 0 && !window.confirm(t("minesweeper.confirmNew"))) return;
    minesweeper.setLevel(id);
  }

  /** @param {KeyboardEvent} event @returns {void} */
  key(event) {
    const target = event.target;
    if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
    const key = event.key.toLowerCase();
    if (key === "escape") {
      this.menu.value = false;
      return;
    }
    if (this.menu.value) return;
    if (key === "n") this.deal();
    else if (key === "1") this.pickLevel("beginner");
    else if (key === "2") this.pickLevel("intermediate");
    else if (key === "3") this.pickLevel("expert");
    else if (key === "arrowleft") {
      event.preventDefault();
      minesweeper.moveFocus(-1, 0);
    } else if (key === "arrowright") {
      event.preventDefault();
      minesweeper.moveFocus(1, 0);
    } else if (key === "arrowup") {
      event.preventDefault();
      minesweeper.moveFocus(0, -1);
    } else if (key === "arrowdown") {
      event.preventDefault();
      minesweeper.moveFocus(0, 1);
    } else if (key === " " || key === "enter") {
      event.preventDefault();
      minesweeper.enter();
    } else if (key === "f") minesweeper.flagFocus();
    else if (key === "c") minesweeper.chordFocus();
  }

  render() {
    const level = levelOf(minesweeper.level.value);
    return html`
      <main class="app">
        <header class="topbar">
          <span class="brand">${t("minesweeper.eyebrow")}</span>
          <div class="score">
            <span class="mines"><b>${minesLeft(minesweeper.state.value)}</b> ${t("minesweeper.mines")}</span>
            <span class="clock">${clock(minesweeper.elapsed.value)}</span>
            ${minesweeper.notCounted.value ? html`<span class="note" title=${t("minesweeper.saveChanged")}>${t("minesweeper.notCounted")}</span>` : nothing}
          </div>
          <div class="tools">
            <button class="mode ${minesweeper.mode.value === "flag" ? "on" : ""}" @click=${() => minesweeper.toggleMode()}>${t("minesweeper." + minesweeper.mode.value)}</button>
            <button @click=${() => this.deal()}>${t("minesweeper.new")}</button>
            <button @click=${() => { this.menu.value = true; }}>${t("minesweeper." + level.id)}</button>
            <button @click=${() => { this.menu.value = true; }}>${t("minesweeper.menu")}</button>
          </div>
        </header>
        <section class="table"><minesweeper-board></minesweeper-board></section>
        ${minesweeper.paused.value ? html`<div class="paused">${t("minesweeper.paused")}</div>` : nothing}
        <minesweeper-menu ?open=${this.menu.value} @close=${() => { this.menu.value = false; }}></minesweeper-menu>
        <minesweeper-over></minesweeper-over>
      </main>
    `;
  }
}

View.register("minesweeper-root", MinesweeperRoot);
