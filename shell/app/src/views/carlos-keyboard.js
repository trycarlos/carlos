/**
 * @file The on-screen keyboard: the suggestion strip, the layer of keys, the key preview and the
 * long-press alternates, sliding in and out; it keeps the presses of every finger, mapping a point
 * to a key across the rows, and wires them to the keyboard controller.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";
import keyboard from "../controllers/keyboard.js";
import keyboardLook from "../controllers/keyboard-look.js";
import { CARET_STEP, REPEAT_DELAY, REPEAT_EVERY, VARIANT_DELAY } from "../lib/keyboard.js";
import { attachKeyboardSlide } from "../attach/keyboard-slide.js";
import { elementOfKey, entryOfKey, nearestKey, pickVariant, popupOf, previewOf } from "./carlos-keyboard-keys.js";

/** @import { Preview } from "./carlos-keyboard-preview.js" */
/** @import { Popup } from "./carlos-keyboard-variants.js" */

/**
 * A finger on the keyboard. On the space bar, where it landed and how many characters its slide has
 * moved the caret (a slide types no space).
 * @typedef {{ id: number, key: string, base: string, char: string | null, action: string | null, repeat: boolean, variants: string[], timer: number | null, preview: Preview | null, popup: Popup | null, origin: number, steps: number }} Press
 */

const KeyboardBase = View.createClass("carlos-keyboard", { mixins: [withPointerDrag({ multiple: true })] });

class KeyboardView extends KeyboardBase {
  static $trackRender = true;
  static $methodHooks = true;

  /** @type {Map<number, Press>} */
  _presses = new Map();
  /** @type {{ to: (shown: boolean) => void, stop: () => void } | null} */
  _slide = null;
  _lastShown = false;

  connected() {
    this.classList.add("keyboard");
    this.id = "keyboard";
    this.hidden = !keyboard.shown.value;
    this._lastShown = keyboard.shown.value;
    const slide = attachKeyboardSlide(this);
    this._slide = slide;
    this.$own(() => {
      this._clearPresses();
      slide.stop();
    });
  }

  updated() {
    const shown = keyboard.shown.value;
    if (shown === this._lastShown) return;
    this._lastShown = shown;
    this._slide?.to(shown);
  }

  _paint() {
    void this.$requestUpdate();
  }

  /** @param {Press} press */
  _showPreview(press) {
    const element = elementOfKey(this, press.key);
    if (element === null) return;
    press.preview = previewOf(element, this);
    this._paint();
  }

  /** @param {Press} press */
  _showVariants(press) {
    press.timer = null;
    press.preview = null;
    const element = elementOfKey(this, press.key);
    if (element === null) return;
    press.popup = popupOf(element, this, press.variants);
    this._paint();
  }


  /** @param {Press} press */
  _endPress(press) {
    this._presses.delete(press.id);
    if (press.timer !== null) {
      window.clearTimeout(press.timer);
      window.clearInterval(press.timer);
      press.timer = null;
    }
    press.preview = null;
    press.popup = null;
    this._paint();
  }

  /** @param {Press} press @param {string} char */
  _typeFrom(press, char) {
    this._endPress(press);
    keyboard.typeChar(char);
  }

  _clearPresses() {
    for (const press of this._presses.values())
      if (press.timer !== null) {
        window.clearTimeout(press.timer);
        window.clearInterval(press.timer);
      }
    this._presses.clear();
  }

  /** @param {Press} press @param {import("./carlos-keyboard-keys.js").Entry} entry */
  _onEntry(press, entry) {
    if (press.timer !== null) {
      window.clearTimeout(press.timer);
      press.timer = null;
    }
    press.key = entry.key;
    press.base = entry.base;
    press.char = entry.char;
    press.action = entry.action;
    press.repeat = entry.repeat;
    press.variants = entry.variants;
    press.timer = entry.variants.length > 0 ? window.setTimeout(() => this._showVariants(press), VARIANT_DELAY) : null;
    this._showPreview(press);
  }

  /** @param {{ x: number, y: number, event: Event, pointerId: number }} start */
  onDragStart({ x, y, event, pointerId }) {
    keyboard.pressStarted();
    if (event.target instanceof Element) {
      const offer = event.target.closest("[data-offer]");
      if (offer !== null) {
        void keyboard.acceptOffer(Number(offer.getAttribute("data-offer")));
        return;
      }
    }
    for (const other of [...this._presses.values()]) {
      const char = other.char;
      if (char !== null && other.popup === null) this._typeFrom(other, char);
    }
    const element = nearestKey(this, x, y);
    if (element === null) return;
    const entry = entryOfKey(element, keyboard.layer.value, keyboard.shift.value, keyboard.layout.value.variants);
    const press = /** @type {Press} */ ({
      id: pointerId,
      key: entry.key,
      base: entry.base,
      char: entry.char,
      action: entry.action,
      repeat: entry.repeat,
      variants: entry.variants,
      timer: null,
      preview: null,
      popup: null,
      origin: x,
      steps: 0,
    });
    this._presses.set(pointerId, press);
    if (entry.action === "space") {
      this._paint();
      return;
    }
    if (entry.char === null) {
      keyboard.act(entry.action);
      if (entry.repeat)
        press.timer = window.setTimeout(() => {
          press.timer = window.setInterval(() => keyboard.act(entry.action), REPEAT_EVERY);
        }, REPEAT_DELAY);

      this._paint();
      return;
    }
    this._showPreview(press);
    if (entry.variants.length > 0) press.timer = window.setTimeout(() => this._showVariants(press), VARIANT_DELAY);
  }

  /** @param {{ x: number, y: number, pointerId: number }} move */
  onDragMove({ x, y, pointerId }) {
    const press = this._presses.get(pointerId);
    if (press === undefined) return;
    if (press.action === "space") {
      const steps = Math.trunc((x - press.origin) / CARET_STEP);
      for (; press.steps < steps; press.steps += 1) keyboard.moveCaret(false);
      for (; press.steps > steps; press.steps -= 1) keyboard.moveCaret(true);
      return;
    }
    if (press.char === null) return;
    if (press.popup !== null) {
      const next = pickVariant(this, press.id, x, y);
      if (next !== press.popup.over) {
        press.popup.over = next;
        this._paint();
      }
      return;
    }
    const element = nearestKey(this, x, y);
    if (element === null) return;
    const entry = entryOfKey(element, keyboard.layer.value, keyboard.shift.value, keyboard.layout.value.variants);
    if (entry.key !== press.key && entry.char !== null) this._onEntry(press, entry);
  }

  /** @param {{ x: number, y: number, cancelled: boolean, pointerId: number }} end */
  onDragEnd({ x, y, cancelled, pointerId }) {
    const press = this._presses.get(pointerId);
    if (press === undefined) return;
    if (press.action === "space") {
      const slid = press.steps !== 0 || Math.abs(x - press.origin) >= CARET_STEP;
      this._endPress(press);
      if (!cancelled && !slid) keyboard.typeSpace();
      return;
    }
    if (cancelled || press.char === null) {
      this._endPress(press);
      return;
    }
    if (press.popup !== null) {
      const choice = pickVariant(this, press.id, x, y) ?? press.popup.over;
      const element = nearestKey(this, x, y);
      const entry = element === null ? null : entryOfKey(element, keyboard.layer.value, keyboard.shift.value, keyboard.layout.value.variants);
      if (choice !== null) this._typeFrom(press, choice);
      else if (entry !== null && entry.key === press.key) this._typeFrom(press, press.char);
      else this._endPress(press);
      return;
    }
    this._typeFrom(press, press.char);
  }

  render() {
    if (keyboardLook.shown.value !== null) return html`<carlos-keyboard-package></carlos-keyboard-package>`;
    const shown = keyboard.shown.value;
    const layer = keyboard.layer.value;
    const shift = keyboard.shift.value;
    const offers = keyboard.offers.value;
    const presses = [...this._presses.values()];
    const down = presses.map((press) => press.key);
    const previews = presses.flatMap((press) => (press.preview === null ? [] : [press.preview]));
    const popups = presses.flatMap((press) => {
      const popup = press.popup;
      if (popup === null) return [];
      return [{ id: press.id, left: popup.left, bottom: popup.bottom, chars: popup.chars, over: popup.over }];
    });
    return html`
      <carlos-keyboard-strip .offers=${offers} .logins=${keyboard.logins.value} .shown=${shown}></carlos-keyboard-strip>
      <carlos-keyboard-keys .layer=${layer} .shift=${shift} .enter=${keyboard.enterKey.value} .extra=${keyboard.padKey.value} .side=${keyboard.sideKey.value} .layout=${keyboard.layout.value} .down=${down}></carlos-keyboard-keys>
      <carlos-keyboard-preview .items=${previews}></carlos-keyboard-preview>
      <carlos-keyboard-variants .items=${popups}></carlos-keyboard-variants>
    `;
  }
}

View.register("carlos-keyboard", KeyboardView);
