/**
 * @file A quick settings toggle: one tile with its glyph and label, lit when on. Presentational:
 * the view above it keeps the controller and acts on a `toggle`.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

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
  },

  _press() {
    this.$emit("toggle", {});
  },

  render() {
    return html`
      <button type="button" part="carlos-quick-toggle-tile" class=${"qs-tile" + (this.on ? " on" : "")}
        aria-pressed=${this.on ? "true" : "false"} @click=${() => this._press()}>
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
 *
 * @part carlos-quick-toggle-tile - The tile's button.
 * @part carlos-quick-toggle-icon - The glyph's box.
 * @part carlos-quick-toggle-label - The label.
 * @part carlos-quick-toggle-detail - The optional state line.
 */
