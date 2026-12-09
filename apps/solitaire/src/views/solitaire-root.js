/**
 * @file The game's frame: the slim bar with New game, Undo, the moves and the clock, the table,
 * the Finish button, the menu and the win, and every keyboard shortcut.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import solitaire from "../controllers/solitaire.js";

class SolitaireRoot extends View {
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
    if (solitaire.ready.value) this.size();
  }

  /** @returns {void} */
  size() {
    const width = this.clientWidth || window.innerWidth || 390;
    const height = this.clientHeight || window.innerHeight || 844;
    const pad = width < 600 ? 10 : 24;
    const gap = width < 600 ? 4 : 8;
    const bar = 56;
    const byWidth = (width - pad * 2 - gap * 6) / 7;
    const byHeight = (height - bar - pad * 2 - gap) / (2 * 1.4 + 14 * 0.28 * 1.4 + 0.4);
    const card = Math.max(26, Math.min(byWidth, byHeight, 128));
    const cardHeight = card * 1.4;
    this.style.setProperty("--card-w", `${card.toFixed(2)}px`);
    this.style.setProperty("--card-h", `${cardHeight.toFixed(2)}px`);
    this.style.setProperty("--fan-down", `${(cardHeight * 0.15).toFixed(2)}px`);
    this.style.setProperty("--fan-up", `${(cardHeight * 0.28).toFixed(2)}px`);
    this.style.setProperty("--board-pad", `${pad}px`);
    this.style.setProperty("--board-gap", `${gap}px`);
  }

  /** @returns {void} */
  deal() {
    if (solitaire.moves.value > 0 && !solitaire.won.value && !window.confirm(t("solitaire.confirmNew"))) return;
    solitaire.newGame();
  }

  /** @param {KeyboardEvent} event @returns {void} */
  key(event) {
    const target = event.target;
    if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
    const key = event.key.toLowerCase();
    if (key === "escape") {
      solitaire.cancelPick();
      this.menu.value = false;
      return;
    }
    if (this.menu.value) return;
    if ((event.ctrlKey || event.metaKey) && key === "z") {
      event.preventDefault();
      solitaire.undo();
      return;
    }
    if (key === "z") solitaire.undo();
    else if (key === "n") this.deal();
    else if (key === " " || key === "d") {
      event.preventDefault();
      solitaire.drawMove();
    } else if (key === "a") {
      event.preventDefault();
      solitaire.safeCards();
    } else if (key === "enter") {
      event.preventDefault();
      solitaire.enter();
    } else if (key === "arrowleft" || key === "arrowup") {
      event.preventDefault();
      solitaire.moveFocus(-1);
    } else if (key === "arrowright" || key === "arrowdown") {
      event.preventDefault();
      solitaire.moveFocus(1);
    }
  }

  render() {
    const moves = solitaire.moves.value;
    const won = solitaire.won.value;
    return html`
      <main class="app">
        <header class="topbar">
          <span class="brand">${t("solitaire.eyebrow")}</span>
          <div class="score">
            <span class="moves"><b>${moves}</b> ${t("solitaire.moves")}</span>
            <span class="clock">${clock(solitaire.elapsed.value)}</span>
          </div>
          <div class="tools">
            <button @click=${() => this.deal()}>${t("solitaire.new")}</button>
            <button ?disabled=${solitaire.undoCount.value === 0 || won} @click=${() => solitaire.undo()}>${t("solitaire.undo")}</button>
            <button @click=${() => { this.menu.value = true; }}>${t("solitaire.menu")}</button>
          </div>
        </header>
        <p class="draw-note">${t("solitaire.drawTimes", { count: solitaire.draw.value })}</p>
        <section class="table"><solitaire-board></solitaire-board></section>
        ${solitaire.paused.value ? html`<div class="paused">${t("solitaire.paused")}</div>` : nothing}
        ${solitaire.finishReady.value && !won
          ? html`<button class="finish" ?disabled=${solitaire.finishing.value} @click=${() => solitaire.finishGame()}>${t("solitaire.finish")}</button>`
          : nothing}
        <solitaire-menu ?open=${this.menu.value} @close=${() => { this.menu.value = false; }}></solitaire-menu>
        <solitaire-win></solitaire-win>
      </main>
    `;
  }
}

View.register("solitaire-root", SolitaireRoot);
