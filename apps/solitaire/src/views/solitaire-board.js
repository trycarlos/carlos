/**
 * @file The table: stock, waste, foundations and the seven tableau piles, the cards as square
 * carlOS faces, and the drag layer the pointer fills while a card or a run moves.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { SUITS, colourOf, glyphOf } from "../lib/cards.js";
import solitaire from "../controllers/solitaire.js";
import { faceOf } from "./cards.js";
import { Drag } from "./drag.js";

class SolitaireBoard extends View {
  /** @type {Drag | null} */
  _drag = null;

  disconnected() {
    this._drag?.dispose();
  }

  /** @returns {Drag} */
  drag() {
    this._drag ??= new Drag(this);
    return this._drag;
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
   * @returns {import("@lightstart/light/html").TemplateResult}
   */
  card(code, down, before, pile, index) {
    const at = { zone: "tableau", pile, index };
    const live = !solitaire.preview.value;
    return html`
      <div
        class="card up ${colourOf(code)} ${this.picked("tableau", pile, index) ? "picked" : ""}"
        style="top: calc(var(--fan-down) * ${down} + var(--fan-up) * ${before});"
        data-zone="tableau" data-pile=${pile} data-index=${index}
        @pointerdown=${live ? (event) => this.drag().down(event, at) : undefined}
        @pointermove=${live ? (event) => this.drag().move(event) : undefined}
        @pointerup=${live ? (event) => this.drag().up(event) : undefined}
        @dblclick=${live ? (event) => this.drag().double(event, at) : undefined}
      >${faceOf(code)}</div>
    `;
  }

  /** @param {string} code @param {number} index @returns {import("@lightstart/light/html").TemplateResult} */
  wasteCard(code, index) {
    const at = { zone: "waste", pile: 0, index: 0 };
    const live = !solitaire.preview.value;
    return html`
      <div
        class="card up ${colourOf(code)} waste-card"
        style="left: calc(var(--card-w) * ${index * 0.22}); top: 0; z-index: ${index};"
        data-zone="waste"
        @pointerdown=${live ? (event) => this.drag().down(event, at) : undefined}
        @pointermove=${live ? (event) => this.drag().move(event) : undefined}
        @pointerup=${live ? (event) => this.drag().up(event) : undefined}
        @dblclick=${live ? (event) => this.drag().double(event, at) : undefined}
      >${faceOf(code)}</div>
    `;
  }

  render() {
    const state = solitaire.state.value;
    const focus = solitaire.focus.value;
    const waste = state.waste.slice(-3);
    return html`
      <div class="board ${solitaire.finishReady.value ? "can-finish" : ""}">
        <div class="toprow">
          <div class="pile stock ${focus === "stock" ? "focus" : ""}" data-zone="stock" @click=${() => solitaire.drawMove()}>
            ${state.stock.length > 0 ? html`<div class="card back stock-card"></div>` : html`<div class="slot recycle"><span>\u21bb</span></div>`}
            <span class="count">${state.stock.length}</span>
          </div>
          <div class="pile waste ${focus === "waste" ? "focus" : ""}">
            ${waste.length === 0 ? html`<div class="slot"></div>` : waste.map((code, index) => this.wasteCard(code, index))}
          </div>
          <div class="spacer"></div>
          ${SUITS.map((_suit, index) => {
            const foundation = state.foundations[index];
            const top = foundation.length > 0 ? foundation[foundation.length - 1] : null;
            return html`
              <div class="pile foundation ${focus === `foundation:${index}` ? "focus" : ""}" data-drop="foundation:${index}">
                ${top === null
                  ? html`<div class="slot suit"><span>${glyphOf(SUITS[index] + "01")}</span></div>`
                  : html`<div class="card up ${colourOf(top)}">${faceOf(top)}</div>`}
              </div>
            `;
          })}
        </div>
        <div class="tableau">
          ${state.tableau.map((pile, index) => {
            const firstUp = pile.cards.length - pile.up;
            return html`
              <div class="pile column ${focus === `tableau:${index}` ? "focus" : ""}" data-drop="tableau:${index}">
                ${pile.cards.length === 0 ? html`<div class="slot"></div>` : nothing}
                ${pile.cards.map((code, cardIndex) => cardIndex >= firstUp
                  ? this.card(code, Math.min(cardIndex, firstUp), Math.max(0, cardIndex - firstUp), index, cardIndex)
                  : html`<div class="card back" style="top: calc(var(--fan-down) * ${cardIndex});"></div>`)}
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
