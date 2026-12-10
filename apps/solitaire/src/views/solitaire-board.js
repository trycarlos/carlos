/**
 * @file The table: stock, waste, foundations and the seven tableau piles, the cards as
 * `<games-card>` faces and backs, and the drag layer the pointer fills while a card or a run moves.
 * A new deal sends every card from the stock to its pile, staggered a frame apart.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { SUITS, colourOf, glyphOf } from "@carlos/games/cards";
import solitaire from "../controllers/solitaire.js";
import { Drag } from "./drag.js";

const DEAL_MS = 1100;

/** @returns {boolean} */
const reduced = () => {
  try {
    return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
};

class SolitaireBoard extends View {
  /** @type {Drag | null} */
  _drag = null;
  _dealSeen = -1;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _dealTimer = null;
  /** @type {Map<string, DOMRect>} */
  _before = new Map();

  disconnected() {
    this._drag?.dispose();
    if (this._dealTimer !== null) clearTimeout(this._dealTimer);
  }

  /** @returns {Drag} */
  drag() {
    this._drag ??= new Drag(this);
    return this._drag;
  }

  willUpdate() {
    this._before = new Map();
    for (const element of this.querySelectorAll("games-card[data-code]")) {
      const code = element.getAttribute("data-code");
      if (code !== null) this._before.set(code, element.getBoundingClientRect());
    }
  }

  updated() {
    if (solitaire.dealId.value !== this._dealSeen) {
      this._dealSeen = solitaire.dealId.value;
      this.setAttribute("dealing", "");
      if (this._dealTimer !== null) clearTimeout(this._dealTimer);
      this._dealTimer = setTimeout(() => {
        this._dealTimer = null;
        this.removeAttribute("dealing");
      }, DEAL_MS);
      return;
    }
    this._flip();
  }

  /** @returns {void} */
  _flip() {
    if (reduced()) return;
    for (const element of this.querySelectorAll("games-card[data-code]")) {
      const code = element.getAttribute("data-code");
      const before = code === null ? undefined : this._before.get(code);
      if (before === undefined) continue;
      const after = element.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      element.animate([
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: "translate(0, 0)" },
      ], { duration: 180, easing: "ease-out" });
    }
  }

  /** @param {string} zone @param {number} pile @param {number} index @returns {boolean} */
  picked(zone, pile, index) {
    const pick = solitaire.pick.value;
    if (pick === null) return false;
    if (zone === "waste") return pick.zone === "waste";
    return pick.zone === "tableau" && pick.pile === pile && index >= pick.index;
  }

  /**
   * @param {string} code
   * @param {number} down
   * @param {number} before
   * @param {number} pile
   * @param {number} index
   * @param {number} order
   * @returns {import("@lightstart/light/html").TemplateResult}
   */
  card(code, down, before, pile, index, order) {
    const at = { zone: "tableau", pile, index };
    const live = !solitaire.preview.value;
    const style = `top: calc(var(--fan-down) * ${down} + var(--fan-up) * ${before}); --deal-order: ${order}; --deal-x: calc((var(--card-w) + var(--board-gap)) * ${-pile}); --deal-y: calc(-1 * (var(--card-h) + var(--board-gap) + var(--fan-down) * ${down} + var(--fan-up) * ${before}));`;
    return html`
      <games-card
        class="card up ${colourOf(code)} ${this.picked("tableau", pile, index) ? "picked" : ""}"
        style=${style}
        .code=${code}
        .theme=${solitaire.cardTheme.value}
        data-code=${code}
        data-zone="tableau" data-pile=${pile} data-index=${index}
        @pointerdown=${live ? (event) => this.drag().down(event, at) : undefined}
        @pointermove=${live ? (event) => this.drag().move(event) : undefined}
        @pointerup=${live ? (event) => this.drag().up(event) : undefined}
        @dblclick=${live ? (event) => this.drag().double(event, at) : undefined}
      ></games-card>
    `;
  }

  /** @param {string} code @param {number} index @param {number} order @returns {import("@lightstart/light/html").TemplateResult} */
  wasteCard(code, index, order) {
    const at = { zone: "waste", pile: 0, index: 0 };
    const live = !solitaire.preview.value;
    const style = `left: calc(var(--card-w) * ${index * 0.22}); top: 0; z-index: ${index}; --deal-order: ${order}; --deal-x: calc(-1 * (var(--card-w) + var(--board-gap) + var(--card-w) * ${index * 0.22})); --deal-y: 0px;`;
    return html`
      <games-card
        class="card up ${colourOf(code)} waste-card"
        style=${style}
        .code=${code}
        .theme=${solitaire.cardTheme.value}
        data-code=${code}
        data-zone="waste"
        @pointerdown=${live ? (event) => this.drag().down(event, at) : undefined}
        @pointermove=${live ? (event) => this.drag().move(event) : undefined}
        @pointerup=${live ? (event) => this.drag().up(event) : undefined}
        @dblclick=${live ? (event) => this.drag().double(event, at) : undefined}
      ></games-card>
    `;
  }

  render() {
    const state = solitaire.state.value;
    const focus = solitaire.focus.value;
    const fan = solitaire.draw.value === 3 ? 3 : 1;
    const waste = state.waste.slice(-fan);
    let order = 0;
    return html`
      <div class="board ${solitaire.finishReady.value ? "can-finish" : ""}">
        <div class="toprow">
          <div class="pile stock ${focus === "stock" ? "focus" : ""}" data-zone="stock" @click=${() => solitaire.drawMove()}>
            ${state.stock.length > 0
              ? html`<games-card class="card back stock-card" ?down=${true} .theme=${solitaire.cardTheme.value} style="--deal-order: 0; --deal-x: 0px; --deal-y: 0px;"></games-card>`
              : html`<div class="games-slot recycle"><span>\u21bb</span></div>`}
            <span class="count">${state.stock.length}</span>
          </div>
          <div class="pile waste ${focus === "waste" ? "focus" : ""}">
            ${waste.length === 0
              ? html`<div class="games-slot"></div>`
              : waste.map((code, index) => this.wasteCard(code, index, (order += 1)))}
          </div>
          <div class="spacer"></div>
          ${SUITS.map((_suit, index) => {
            const foundation = state.foundations[index];
            const top = foundation.length > 0 ? foundation[foundation.length - 1] : null;
            const style = `--deal-order: ${(order += 1)}; --deal-x: calc((var(--card-w) + var(--board-gap)) * ${-(3 + index)}); --deal-y: 0px;`;
            return html`
              <div class="pile foundation ${focus === `foundation:${index}` ? "focus" : ""}" data-drop="foundation:${index}">
                ${top === null
                  ? html`<div class="games-slot suit"><span>${glyphOf(SUITS[index] + "01")}</span></div>`
                  : html`<games-card class="card up ${colourOf(top)}" style=${style} .code=${top} .theme=${solitaire.cardTheme.value} data-code=${top}></games-card>`}
              </div>
            `;
          })}
        </div>
        <div class="tableau">
          ${state.tableau.map((pile, index) => {
            const firstUp = pile.cards.length - pile.up;
            return html`
              <div class="pile column ${focus === `tableau:${index}` ? "focus" : ""}" data-drop="tableau:${index}">
                ${pile.cards.length === 0 ? html`<div class="games-slot column-slot"></div>` : nothing}
                ${pile.cards.map((code, cardIndex) => cardIndex >= firstUp
                  ? this.card(code, Math.min(cardIndex, firstUp), Math.max(0, cardIndex - firstUp), index, cardIndex, (order += 1))
                  : html`<games-card class="card back" ?down=${true} .theme=${solitaire.cardTheme.value} data-code=${code} style="top: calc(var(--fan-down) * ${cardIndex}); --deal-order: ${(order += 1)}; --deal-x: calc((var(--card-w) + var(--board-gap)) * ${-index}); --deal-y: calc(-1 * (var(--card-h) + var(--board-gap) + var(--fan-down) * ${cardIndex}));"></games-card>`)}
              </div>
            `;
          })}
        </div>
        <div class="drag-layer" hidden></div>
      </div>
    `;
  }
}

View.register("solitaire-board", SolitaireBoard);
