/**
 * @file A nav pane: labelled sections of destinations, the current one lit, with room after the
 * list for extra content. Presentational: the view above it keeps the controller and acts on a
 * `navigate`.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/**
 * @typedef {Object} NavPaneItem
 * @property {string} id The word `navigate` carries when the item is pressed.
 * @property {string} icon An `lc-icon` name.
 * @property {string} text The item's label.
 * @property {boolean} [on] Whether the item is the current one.
 */

/**
 * @typedef {Object} NavPaneSection
 * @property {string} [label] The section's heading; empty draws none.
 * @property {NavPaneItem[]} items The section's destinations, in order.
 */

export default defineComponent({
  tag: "carlos-nav-pane",
  style: true,
  props: {
    sections: /** @type {import("@lightstart/light/types").TypeDefinition<NavPaneSection[]>} */ (T.array({ defaultValue: [] })),
  },
  events: {
    navigate: T.object({ id: T.string() }),
  },

  /** @param {NavPaneItem} item */
  _navigate(item) {
    this.$emit("navigate", { id: item.id });
  },

  render() {
    const sections = /** @type {NavPaneSection[]} */ (this.sections);
    return html`
      <aside class="nav">
        <div class="nav-list">
          ${sections.map((section) => html`
            ${section.label ? html`<div class="label">${section.label}</div>` : nothing}
            ${section.items.map((item) => html`
              <button type="button" class=${"item" + (item.on === true ? " on" : "")} @click=${() => this._navigate(item)}>
                <lc-icon name=${item.icon}></lc-icon>
                <span>${item.text}</span>
              </button>
            `)}
          `)}
        </div>
        <slot></slot>
      </aside>
    `;
  },
});

/**
 * Nav pane
 *
 * @component
 * @tag carlos-nav-pane
 *
 * A pane of destinations, grouped into labelled sections: each item is its icon and its text, and
 * the current one is lit. A default slot after the list holds anything the view adds below it,
 * such as a storage block. A press answers with a `navigate` event carrying the item's `id`.
 *
 * @prop {NavPaneSection[]} sections The sections, in order: `{ label?, items: [{ id, icon, text, on? }] }`
 *
 * @event navigate {{ id: string }} An item was pressed.
 *
 * @slot - Content under the list.
 */
