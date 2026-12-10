/**
 * @file `<games-win>`: the panel after a win, or after a game over when the game opens it that way.
 * A centred 440 px panel on the system's second colour, a big light heading, the figures as a grid
 * of big numbers with small-caps labels, and the game's actions. It answers `action` with the id of
 * the button pressed; the game decides what each one does.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @typedef {{ label: string, value: string }} Figure */
/** @typedef {{ id: string, label: string, primary?: boolean }} Action */

export default defineComponent({
  tag: "games-win",
  props: {
    open: T.boolean({ defaultValue: false }),
    title: T.string({ defaultValue: "You won" }),
    subtitle: T.string({ defaultValue: "" }),
    figures: /** @type {import("@lightstart/light/types").TypeDefinition<Figure[]>} */ (T.array({ defaultValue: [] })),
    actions: /** @type {import("@lightstart/light/types").TypeDefinition<Action[]>} */ (T.array({ defaultValue: [] })),
    note: T.string({ defaultValue: "" }),
  },
  events: {
    action: T.object({ id: T.string() }),
  },

  render() {
    if (this.open !== true) return nothing;
    const figures = /** @type {Figure[]} */ (this.figures);
    const actions = /** @type {Action[]} */ (this.actions);
    return html`
      <div class="games-scrim games-win-scrim">
        <section class="games-panel games-win on-layer" role="dialog" aria-label=${this.title}>
          <h2 class="games-heading">${this.title}</h2>
          ${this.subtitle.length > 0 ? html`<p class="games-subtitle">${this.subtitle}</p>` : nothing}
          <dl class="games-figures">
            ${figures.map((figure) => html`<div><dt>${figure.label}</dt><dd>${figure.value}</dd></div>`)}
          </dl>
          <div class="games-actions">
            ${actions.map((action) => html`
              <button type="button" class=${"games-button" + (action.primary === true ? " primary" : " secondary")} @click=${() => this.$emit("action", { id: action.id })}>${action.label}</button>`)}
          </div>
          ${this.note.length > 0 ? html`<p class="games-note">${this.note}</p>` : nothing}
        </section>
      </div>`;
  },
});
