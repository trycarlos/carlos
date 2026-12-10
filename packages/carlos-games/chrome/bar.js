/**
 * @file `<games-bar>`: a game's slim chrome bar. The game's name in small spaced capitals over a big
 * light stat on the left, the clock in the centre in tabular figures, and square flat icon buttons
 * for New game, Undo (when the game has one) and Menu on the right, each with a tooltip. It answers
 * `command` with the button's id; the game keeps what the words are.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

export default defineComponent({
  tag: "games-bar",
  props: {
    name: T.string({ defaultValue: "" }),
    stat: T.string({ defaultValue: "" }),
    clock: T.string({ defaultValue: "" }),
    undo: T.boolean({ defaultValue: false }),
    undoEnabled: T.boolean({ defaultValue: true }),
    newLabel: T.string({ defaultValue: "New game" }),
    undoLabel: T.string({ defaultValue: "Undo" }),
    menuLabel: T.string({ defaultValue: "Menu" }),
  },
  events: {
    command: T.object({ id: T.string() }),
  },

  /** @param {string} id @returns {void} */
  _command(id) {
    this.$emit("command", { id });
  },

  render() {
    return html`
      <header class="games-bar-inner" part="bar">
        <div class="games-bar-left">
          <span class="games-bar-name">${this.name}</span>
          <span class="games-bar-stat">${this.stat}</span>
        </div>
        <span class="games-bar-clock">${this.clock}</span>
        <div class="games-bar-tools">
          <button type="button" class="games-bar-button" title=${this.newLabel} aria-label=${this.newLabel} @click=${() => this._command("new")}>
            <lc-icon name="plus"></lc-icon>
          </button>
          ${this.undo === true
            ? html`<button type="button" class="games-bar-button" title=${this.undoLabel} aria-label=${this.undoLabel} ?disabled=${this.undoEnabled === false} @click=${() => this._command("undo")}>
                <lc-icon name="rotate-ccw"></lc-icon>
              </button>`
            : nothing}
          <button type="button" class="games-bar-button" title=${this.menuLabel} aria-label=${this.menuLabel} @click=${() => this._command("menu")}>
            <lc-icon name="menu"></lc-icon>
          </button>
        </div>
      </header>`;
  },
});
