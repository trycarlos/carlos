/**
 * @file `<games-help>`: a game's How to play dialog. A big light heading, the steps as a list on the
 * system's second colour, and one button that closes it. The game passes the words.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

export default defineComponent({
  tag: "games-help",
  props: {
    open: T.boolean({ defaultValue: false }),
    title: T.string({ defaultValue: "How to play" }),
    steps: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
    closeLabel: T.string({ defaultValue: "Close" }),
  },
  events: {
    close: T.object({}),
  },

  render() {
    if (this.open !== true) return html``;
    const steps = /** @type {string[]} */ (this.steps);
    return html`
      <div class="games-scrim" @click=${(/** @type {Event} */ event) => { if (event.target === event.currentTarget) this.$emit("close", {}); }}>
        <section class="games-panel games-help on-layer" role="dialog" aria-label=${this.title}>
          <h2 class="games-heading">${this.title}</h2>
          <ul class="games-help-list">${steps.map((step) => html`<li>${step}</li>`)}</ul>
          <button type="button" class="games-button secondary" @click=${() => this.$emit("close", {})}>${this.closeLabel}</button>
        </section>
      </div>`;
  },
});
