/**
 * @file The pointer that drags a card or a run: it follows the finger, marks the pile that would
 * take it, drops it there, or slides it back to where it came from. A tap is a slow click, so a
 * second tap can still be the double tap that sends a card home.
 */
import { runFrom } from "../lib/klondike.js";
import solitaire from "../controllers/solitaire.js";

/** @typedef {{ zone: "waste" } | { zone: "tableau", pile: number, index: number }} Source */
/** @typedef {{ zone: "tableau", pile: number } | { zone: "foundation", index: number }} Target */
/** @typedef {{ $: (selector: string) => Element | null }} Host */

const TAP_WAIT = 220;

export class Drag {
  /** @type {Host} */
  _host;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _tapTimer = null;
  /** @type {{ source: Source, startX: number, startY: number, pointerId: number, moved: boolean, offsetX: number, offsetY: number, layer: HTMLElement, cards: string[], hidden: HTMLElement[] } | null} */
  _drag = null;
  /** @type {Element | null} */
  _marked = null;

  /** @param {Host} host */
  constructor(host) {
    this._host = host;
  }

  /** @returns {void} */
  dispose() {
    if (this._tapTimer !== null) clearTimeout(this._tapTimer);
  }

  /**
   * @param {import("@lightstart/light/html").HandlerEvent} event
   * @param {{ zone: string, pile: number, index: number }} at
   * @returns {void}
   */
  down(event, at) {
    if (event.button !== 0) return;
    const state = solitaire.state.value;
    /** @type {Source | null} */
    let source = null;
    /** @type {string[]} */
    let cards = [];
    if (at.zone === "waste") {
      if (state.waste.length === 0) return;
      source = { zone: "waste" };
      cards = [state.waste[state.waste.length - 1]];
    } else if (at.zone === "tableau") {
      const run = runFrom(state, at.pile, at.index);
      if (run === null) return;
      source = { zone: "tableau", pile: at.pile, index: at.index };
      cards = run;
    }
    if (source === null) return;
    const target = event.currentTarget;
    const layer = this._host.$(".drag-layer");
    if (!(target instanceof HTMLElement) || !(layer instanceof HTMLElement)) return;
    const rect = target.getBoundingClientRect();
    this._drag = {
      source,
      startX: event.clientX,
      startY: event.clientY,
      pointerId: event.pointerId,
      moved: false,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      layer,
      cards,
      hidden: [],
    };
    layer.hidden = true;
    layer.style.transition = "none";
    layer.style.left = `${rect.left}px`;
    layer.style.top = `${rect.top}px`;
    layer.style.setProperty("--card-w", `${Math.round(rect.width)}px`);
    layer.style.setProperty("--card-h", `${Math.round(rect.height)}px`);
    layer.replaceChildren(...cards.map((code) => {
      const card = document.createElement("games-card");
      card.setAttribute("class", "card up " + (code.charAt(0) === "H" || code.charAt(0) === "D" ? "red" : "dark"));
      Reflect.set(card, "code", code);
      return card;
    }));
    for (const [index, child] of Array.from(layer.children).entries())
      if (child instanceof HTMLElement) child.style.setProperty("--follow", String(index));
    target.setPointerCapture(event.pointerId);
  }

  /** @param {import("@lightstart/light/html").HandlerEvent} event @returns {void} */
  move(event) {
    const drag = this._drag;
    if (drag === null || event.pointerId !== drag.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
    if (!drag.moved) this._lift(drag);
    drag.moved = true;
    drag.layer.hidden = false;
    drag.layer.style.transition = "none";
    drag.layer.style.left = `${event.clientX - drag.offsetX}px`;
    drag.layer.style.top = `${event.clientY - drag.offsetY}px`;
    this._highlight(this.targetAt(event.clientX, event.clientY), drag.source);
  }

  /** @param {import("@lightstart/light/html").HandlerEvent} event @returns {void} */
  up(event) {
    const drag = this._drag;
    if (drag === null || event.pointerId !== drag.pointerId) return;
    this._drag = null;
    if (!drag.moved) {
      drag.layer.hidden = true;
      this._tap(drag.source);
      return;
    }
    const target = this.targetAt(event.clientX, event.clientY);
    this._clear();
    if (target !== null && solitaire.accepts(drag.source, target)) {
      drag.layer.hidden = true;
      solitaire.drop(drag.source, target);
      this._settle(drag);
      return;
    }
    drag.layer.style.transition = "left 160ms ease-out, top 160ms ease-out";
    drag.layer.animate(
      [{ transform: "translate(0, 0)" }, { transform: `translate(${drag.startX - event.clientX}px, ${drag.startY - event.clientY}px)` }],
      { duration: 160, easing: "ease-out" },
    ).finished.then(() => {
      drag.layer.hidden = true;
      this._settle(drag);
    }).catch(() => {
      drag.layer.hidden = true;
      this._settle(drag);
    });
  }

  /**
   * The cards picked up leave their places while the copies on the drag layer follow the pointer.
   * @param {{ cards: string[], hidden: HTMLElement[] }} drag
   * @returns {void}
   */
  _lift(drag) {
    for (const code of drag.cards) {
      const element = this._host.$(`games-card[data-code="${code}"]`);
      if (!(element instanceof HTMLElement)) continue;
      element.style.visibility = "hidden";
      drag.hidden.push(element);
    }
  }

  /**
   * The cards come back where the board draws them, once the drop is drawn or the copies are home.
   * @param {{ hidden: HTMLElement[] }} drag
   * @returns {void}
   */
  _settle(drag) {
    requestAnimationFrame(() => {
      for (const element of drag.hidden) element.style.visibility = "";
      drag.hidden.length = 0;
    });
  }

  /** @param {Source} source @returns {void} */
  _tap(source) {
    if (this._tapTimer !== null) clearTimeout(this._tapTimer);
    this._tapTimer = setTimeout(() => {
      this._tapTimer = null;
      solitaire.tap(source);
    }, TAP_WAIT);
  }

  /**
   * @param {import("@lightstart/light/html").HandlerEvent} event
   * @param {{ zone: string, pile: number, index: number }} at
   * @returns {void}
   */
  double(event, at) {
    event.preventDefault();
    if (this._tapTimer !== null) {
      clearTimeout(this._tapTimer);
      this._tapTimer = null;
    }
    if (at.zone === "waste") solitaire.sendHome({ zone: "waste" });
    else if (at.zone === "tableau") solitaire.sendHome({ zone: "tableau", pile: at.pile, index: at.index });
  }

  /** @param {number} x @param {number} y @returns {Target | null} */
  targetAt(x, y) {
    const found = document.elementFromPoint(x, y);
    const zone = found instanceof Element ? found.closest("[data-drop]") : null;
    if (zone === null) return null;
    const value = zone.getAttribute("data-drop") ?? "";
    if (value.startsWith("tableau:")) return { zone: "tableau", pile: Number(value.slice("tableau:".length)) };
    if (value.startsWith("foundation:")) return { zone: "foundation", index: Number(value.slice("foundation:".length)) };
    return null;
  }

  /**
   * @param {Target | null} target
   * @param {Source} source
   * @returns {void}
   */
  _highlight(target, source) {
    this._clear();
    if (target === null) return;
    const zone = target.zone === "tableau" ? `tableau:${target.pile}` : `foundation:${target.index}`;
    const element = this._host.$(`[data-drop="${zone}"]`);
    if (element === null) return;
    const valid = solitaire.accepts(source, target);
    element.classList.toggle("valid", valid);
    element.classList.toggle("invalid", !valid);
    this._marked = element;
  }

  /** @returns {void} */
  _clear() {
    if (this._marked === null) return;
    this._marked.classList.remove("valid", "invalid");
    this._marked = null;
  }
}
