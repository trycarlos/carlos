/**
 * @file `<games-menu>`: an anchored flyout list under the menu button. A setting carries `checked`
 * and shows a check mark, an action carries none. It answers `pick` with the item's id and `close`
 * when the ground or a choice closes it; the game decides what each item does.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @typedef {{ id: string, label: string, checked?: boolean }} MenuItem */

export default defineComponent({
  tag: "games-menu",
  props: {
    open: T.boolean({ defaultValue: false }),
    title: T.string({ defaultValue: "" }),
    items: /** @type {import("@lightstart/light/types").TypeDefinition<MenuItem[]>} */ (T.array({ defaultValue: [] })),
  },
  events: {
    pick: T.object({ id: T.string() }),
    close: T.object({}),
  },

  /** @param {MenuItem} item @returns {void} */
  _pick(item) {
    this.$emit("pick", { id: item.id });
  },

  /** @param {Event} event @returns {void} */
  _ground(event) {
    if (event.target === event.currentTarget) this.$emit("close", {});
  },

  render() {
    if (this.open !== true) return nothing;
    const items = /** @type {MenuItem[]} */ (this.items);
    return html`
      <div class="games-menu-scrim" @click=${(event) => this._ground(event)}>
        <section class="games-menu-panel on-layer" role="menu" aria-label=${this.title}>
          ${this.title.length > 0 ? html`<h2 class="games-menu-title">${this.title}</h2>` : nothing}
          ${items.map((item) => html`
            <button type="button" role="menuitem" class="games-menu-item" @click=${() => this._pick(item)}>
              <span class="games-menu-check">${item.checked === undefined ? nothing : item.checked === true ? html`<lc-icon name="check"></lc-icon>` : nothing}</span>
              <span class="games-menu-label">${item.label}</span>
            </button>`)}
        </section>
      </div>`;
  },
});
