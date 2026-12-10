/**
 * @file `<games-stats>`: a game's statistics dialog. A big light heading and a grid of big numbers
 * with small-caps labels, on the system's second colour, with one button that closes it. The game
 * passes the figures and the words.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

/** @typedef {{ label: string, value: string }} Figure */

export default defineComponent({
  tag: "games-stats",
  props: {
    open: T.boolean({ defaultValue: false }),
    title: T.string({ defaultValue: "Statistics" }),
    figures: /** @type {import("@lightstart/light/types").TypeDefinition<Figure[]>} */ (T.array({ defaultValue: [] })),
    closeLabel: T.string({ defaultValue: "Close" }),
  },
  events: {
    close: T.object({}),
  },

  render() {
    if (this.open !== true) return html``;
    const figures = /** @type {Figure[]} */ (this.figures);
    return html`
      <div class="games-scrim" @click=${(/** @type {Event} */ event) => { if (event.target === event.currentTarget) this.$emit("close", {}); }}>
        <section class="games-panel games-stats on-layer" role="dialog" aria-label=${this.title}>
          <h2 class="games-heading">${this.title}</h2>
          <dl class="games-figures">
            ${figures.map((figure) => html`<div><dt>${figure.label}</dt><dd>${figure.value}</dd></div>`)}
          </dl>
          <button type="button" class="games-button secondary" @click=${() => this.$emit("close", {})}>${this.closeLabel}</button>
        </section>
      </div>`;
  },
});
