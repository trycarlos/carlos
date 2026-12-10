/**
 * @file `<games-cascade>`: the win cascade on a canvas over the table. Every face is drawn once to
 * an offscreen canvas, then each frame draws the one card in flight on top of what came before, so
 * the cards leave a smeared trail. It takes the foundation anchors as elements, ends at the last
 * card or at once on a click or a key, and answers `finished`.
 */

import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { activeCard, createCascade, launchOrder, step } from "./cascade.js";
import { renderFace } from "./cascade-face.js";
import { CLASSIC_COURT_BOX, cardTheme, classicFigureImage, classicImage, drawsFaces } from "./themes.js";
import { randomSeed } from "../rng.js";

/** @import { CascadeState, Point } from "./cascade.js" */

const FRAME = 1 / 60;

/** @returns {boolean} */
const reduced = () => {
  try {
    return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
};

class GamesCascade extends View.props({
  active: T.boolean({ defaultValue: false }),
  anchors: /** @type {import("@lightstart/light/types").TypeDefinition<Element[]>} */ (T.array({ attribute: false, defaultValue: [] })),
  cardWidth: T.number({ defaultValue: 80 }),
  cardHeight: T.number({ defaultValue: 112 }),
  seed: T.number({ defaultValue: 0 }),
  theme: T.string({ defaultValue: "" }),
}) {
  /** @type {CascadeState | null} */
  _state = null;
  /** @type {Map<string, HTMLCanvasElement | HTMLImageElement>} */
  _faces = new Map();
  /** @type {Map<string, HTMLImageElement>} */
  _figures = new Map();
  /** @type {CanvasRenderingContext2D | null} */
  _ctx = null;
  /** @type {HTMLCanvasElement | null} */
  _canvas = null;
  /** @type {number | null} */
  _frame = null;
  _last = 0;
  _accumulator = 0;
  _cardWidth = 80;
  _cardHeight = 112;
  _dpr = 1;
  _running = false;
  /** @type {(() => void) | null} */
  _unlisten = null;

  disconnected() {
    this._cancel();
  }

  render() {
    if (this.active !== true) return nothing;
    return html`<canvas class="games-cascade-canvas" aria-hidden="true"></canvas>`;
  }

  updated() {
    if (this.active !== true) {
      this._cancel();
      return;
    }
    if (this._running) return;
    if (reduced()) {
      this.$emit("finished", {});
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
    this._state = null;
    this._measure();
    this._listen();
    this._drawActive();
    this._frame = requestAnimationFrame(this._tick);
  }

  /** @returns {{ width: number, height: number, cardWidth: number, cardHeight: number, foundations: Point[], styles: CSSStyleDeclaration }} */
  _read() {
    const rect = this.getBoundingClientRect();
    const styles = getComputedStyle(this);
    /** @type {Element[]} */
    const anchors = /** @type {Element[]} */ (this.anchors);
    /** @type {Point[]} */
    const foundations = [];
    for (let index = 0; index < 4; index += 1) {
      const element = anchors[index] ?? null;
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
      cardWidth: this.cardWidth,
      cardHeight: this.cardHeight,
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
    const value = (/** @type {string} */ name, /** @type {string} */ fallback) => read.styles.getPropertyValue(name).trim() || fallback;
    const palette = {
      face: value("--games-card-face", "#fbf8f1"),
      ink: value("--games-card-ink", "#1b1b1f"),
      red: value("--games-card-red", "#c8102e"),
      family: read.styles.fontFamily || "system-ui, sans-serif",
    };
    const theme = this.theme || cardTheme();
    if (drawsFaces(theme)) {
      this._faces = new Map(launchOrder().map((code) => [code, renderFace(code, read.cardWidth, read.cardHeight, dpr, palette)]));
      this._figures = new Map();
    } else {
      /** @type {Map<string, HTMLCanvasElement | HTMLImageElement>} */
      const faces = new Map();
      /** @type {Map<string, HTMLImageElement>} */
      const figures = new Map();
      for (const code of launchOrder()) {
        const image = classicImage(code);
        if (image !== null) faces.set(code, image);
        const figure = classicFigureImage(code);
        if (figure !== null) figures.set(code, figure);
      }
      this._faces = faces;
      this._figures = figures;
    }
    if (this._state === null) {
      this._state = createCascade({
        foundations: read.foundations,
        width: read.width,
        height: read.height,
        cardWidth: read.cardWidth,
        cardHeight: read.cardHeight,
        seed: this.seed || randomSeed(),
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
    this.$emit("finished", {});
  }

  /** @returns {void} */
  _drawActive() {
    const ctx = this._ctx;
    const state = this._state;
    if (ctx === null || state === null) return;
    const card = activeCard(state);
    if (card === null) return;
    const face = this._faces.get(card.code);
    if (face === undefined) return;
    if (face instanceof HTMLImageElement && !(face.complete && face.naturalWidth > 0)) return;
    ctx.drawImage(face, card.x, card.y, this._cardWidth, this._cardHeight);
    const figure = this._figures.get(card.code);
    if (figure === undefined || !(figure.complete && figure.naturalWidth > 0)) return;
    const box = CLASSIC_COURT_BOX;
    ctx.drawImage(
      figure,
      card.x + (box.left / 100) * this._cardWidth,
      card.y + (box.top / 100) * this._cardHeight,
      (box.width / 100) * this._cardWidth,
      (box.height / 100) * this._cardHeight,
    );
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

export default GamesCascade;
