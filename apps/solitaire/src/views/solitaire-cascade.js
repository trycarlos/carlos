/**
 * @file The win cascade on a canvas over the table: every face is drawn once to an offscreen
 * canvas, then each frame draws the one card in flight on top of what came before, so the cards
 * leave a smeared trail. It ends at the last card, or at once on a click or a key.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { activeCard, createCascade, launchOrder, step } from "../lib/cascade.js";
import solitaire from "../controllers/solitaire.js";
import { renderFace } from "./cascade-face.js";

/** @import { CascadeState } from "../lib/cascade.js" */

const FRAME = 1 / 60;

/** @returns {boolean} */
const reduced = () => {
  try {
    return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
};

class SolitaireCascade extends View {
  /** @type {CascadeState | null} */
  _state = null;
  /** @type {Map<string, HTMLCanvasElement>} */
  _faces = new Map();
  /** @type {CanvasRenderingContext2D | null} */
  _ctx = null;
  /** @type {HTMLCanvasElement | null} */
  _canvas = null;
  /** @type {number | null} */
  _frame = null;
  /** @type {number} */
  _last = 0;
  /** @type {number} */
  _accumulator = 0;
  /** @type {number} */
  _cardWidth = 80;
  /** @type {number} */
  _cardHeight = 112;
  /** @type {number} */
  _dpr = 1;
  _running = false;
  /** @type {(() => void) | null} */
  _unlisten = null;

  disconnected() {
    this._cancel();
  }

  render() {
    if (!solitaire.won.value || solitaire.revealWin.value) return nothing;
    return html`<canvas class="cascade-canvas" aria-hidden="true"></canvas>`;
  }

  updated() {
    if (!solitaire.won.value || solitaire.revealWin.value) {
      this._cancel();
      return;
    }
    if (this._running) return;
    if (reduced()) {
      solitaire.cascadeFinished();
      return;
    }
    const canvas = this.$("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return;
    this._start(canvas);
  }

  /** @param {HTMLCanvasElement} canvas @returns {void} */
  _start(canvas) {
    this._running = true;
    this._canvas = canvas;
    this._last = 0;
    this._accumulator = 0;
    this._measure();
    this._listen();
    this._drawActive();
    this._frame = requestAnimationFrame(this._tick);
  }

  /** @returns {{ width: number, height: number, cardWidth: number, cardHeight: number, foundations: import("../lib/cascade.js").Point[], styles: CSSStyleDeclaration }} */
  _read() {
    const rect = this.getBoundingClientRect();
    const styles = getComputedStyle(this);
    const number = (/** @type {string} */ name, /** @type {number} */ fallback) => {
      const value = Number.parseFloat(styles.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    const board = this.closest(".table")?.querySelector("solitaire-board") ?? document.querySelector("solitaire-board");
    /** @type {import("../lib/cascade.js").Point[]} */
    const foundations = [];
    for (let index = 0; index < 4; index += 1) {
      const element = board?.querySelector(`[data-drop="foundation:${index}"]`) ?? null;
      if (element === null) {
        foundations.push({ x: 0, y: 0 });
        continue;
      }
      const box = element.getBoundingClientRect();
      foundations.push({ x: box.left - rect.left, y: box.top - rect.top });
    }
    return {
      width: Math.max(1, rect.width),
      height: Math.max(1, rect.height),
      cardWidth: number("--card-w", 80),
      cardHeight: number("--card-h", 112),
      foundations,
      styles,
    };
  }

  /** @returns {void} */
  _measure() {
    const canvas = this._canvas;
    if (canvas === null) return;
    const read = this._read();
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
    canvas.width = Math.round(read.width * dpr);
    canvas.height = Math.round(read.height * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._ctx = ctx;
    this._dpr = dpr;
    this._cardWidth = read.cardWidth;
    this._cardHeight = read.cardHeight;
    const palette = {
      face: read.styles.getPropertyValue("--card-face").trim() || "#fbf8f0",
      ink: read.styles.getPropertyValue("--card-ink").trim() || "#15171c",
      red: read.styles.getPropertyValue("--card-red").trim() || "#e51400",
      family: read.styles.fontFamily || "system-ui, sans-serif",
    };
    this._faces = new Map(launchOrder().map((code) => [code, renderFace(code, read.cardWidth, read.cardHeight, dpr, palette)]));
    if (this._state === null) {
      this._state = createCascade({
        foundations: read.foundations,
        width: read.width,
        height: read.height,
        cardWidth: read.cardWidth,
        cardHeight: read.cardHeight,
        seed: (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
      });
      return;
    }
    const suits = ["S", "H", "D", "C"];
    this._state = {
      ...this._state,
      width: read.width,
      height: read.height,
      cardWidth: read.cardWidth,
      cardHeight: read.cardHeight,
      cards: this._state.cards.map((card) => ({
        ...card,
        origin: read.foundations[suits.indexOf(card.code.charAt(0))] ?? card.origin,
      })),
    };
  }

  /** @returns {void} */
  _listen() {
    /** @param {Event} event */
    const finish = (event) => {
      const target = event.target;
      if (event.type === "pointerdown" && target instanceof Element && target.closest("button") !== null) {
        setTimeout(() => {
          if (this._running) this._finish();
        }, 0);
        return;
      }
      this._finish();
    };
    window.addEventListener("keydown", finish, true);
    window.addEventListener("pointerdown", finish, true);
    window.addEventListener("resize", this._resize);
    this._unlisten = () => {
      window.removeEventListener("keydown", finish, true);
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("resize", this._resize);
    };
  }

  /** @returns {void} */
  _resize = () => {
    if (this._running) this._measure();
  };

  /** @returns {void} */
  _cancel() {
    this._running = false;
    if (this._frame !== null) cancelAnimationFrame(this._frame);
    this._frame = null;
    this._unlisten?.();
    this._unlisten = null;
  }

  /** @returns {void} */
  _finish() {
    this._cancel();
    solitaire.cascadeFinished();
  }

  /** @returns {void} */
  _drawActive() {
    const ctx = this._ctx;
    const state = this._state;
    if (ctx === null || state === null) return;
    const card = activeCard(state);
    if (card === null) return;
    const face = this._faces.get(card.code);
    if (face !== undefined) ctx.drawImage(face, card.x, card.y, this._cardWidth, this._cardHeight);
  }

  /** @param {number} now @returns {void} */
  _tick = (now) => {
    if (!this._running) return;
    if (this._last === 0) this._last = now;
    this._accumulator += Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    while (this._accumulator >= FRAME) {
      this._accumulator -= FRAME;
      this._state = step(/** @type {CascadeState} */ (this._state));
      this._drawActive();
      if (this._state.done) break;
    }
    if (this._state?.done === true) {
      this._finish();
      return;
    }
    this._frame = requestAnimationFrame(this._tick);
  };
}

View.register("solitaire-cascade", SolitaireCascade);
