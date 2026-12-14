/**
 * @file A quick settings toggle: one tile with its glyph and label, lit when on. Presentational:
 * the view above it keeps the controller and acts on a `toggle`, and on a `hold` (the tile kept
 * pressed for half a second, as on Android: the list behind it).
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** How long a press lasts before it is a hold, in milliseconds. */
const HOLD_MS = 500;

export default defineComponent({
  tag: "carlos-quick-toggle",
  style: true,
  props: {
    icon: T.string({ defaultValue: "" }),
    label: T.string({ defaultValue: "" }),
    detail: T.string({ defaultValue: "" }),
    on: T.boolean({ defaultValue: false }),
  },
  events: {
    toggle: T.object({}),
    hold: T.object({}),
  },

  /** @type {ReturnType<typeof setTimeout> | null} */
  _holdTimer: null,
  _held: false,

  /** The press began: half a second still down makes it a hold, and its click no toggle. */
  _down() {
    this._release();
    this._held = false;
    this._holdTimer = setTimeout(() => {
      this._holdTimer = null;
      this._held = true;
      this.$emit("hold", {});
    }, HOLD_MS);
  },

  _release() {
    if (this._holdTimer !== null) clearTimeout(this._holdTimer);
    this._holdTimer = null;
  },

  _press() {
    this._release();
    if (this._held) {
      this._held = false;
      return;
    }
    this.$emit("toggle", {});
  },

  render() {
    return html`
      <button type="button" part="carlos-quick-toggle-tile" class=${"qs-tile" + (this.on ? " on" : "")}
        aria-pressed=${this.on ? "true" : "false"} @click=${() => this._press()}
        @pointerdown=${() => this._down()} @pointerup=${() => this._release()} @pointercancel=${() => this._release()} @pointerleave=${() => this._release()}
        @contextmenu=${(/** @type {Event} */ event) => event.preventDefault()}>
        <span class="qs-icon" part="carlos-quick-toggle-icon"><lc-icon name=${this.icon}></lc-icon></span><span class="qs-label" part="carlos-quick-toggle-label">${this.label}</span>${this.detail.length === 0 ? nothing : html`<span class="qs-detail" part="carlos-quick-toggle-detail">${this.detail}</span>`}
      </button>
    `;
  },
});

/**
 * Quick toggle
 *
 * @component
 * @tag carlos-quick-toggle
 *
 * One quick settings tile: a button holding the glyph above its label, lit in the accent while
 * `on`. It draws only what it is handed and answers a press with a `toggle`; the view that owns it
 * keeps the controller and acts on it.
 *
 * @prop {string} icon The `lc-icon` name, as the icon set writes it (`os-wifi`).
 * @prop {string} label The tile's label.
 * @prop {string} detail An optional state line under the label.
 * @prop {boolean} on Use the accent, and mark the button pressed.
 *
 * @event toggle - The tile was pressed.
 * @event hold - The tile was kept pressed for half a second; no toggle follows.
 *
 * @part carlos-quick-toggle-tile - The tile's button.
 * @part carlos-quick-toggle-icon - The glyph's box.
 * @part carlos-quick-toggle-label - The label.
 * @part carlos-quick-toggle-detail - The optional state line.
 */
