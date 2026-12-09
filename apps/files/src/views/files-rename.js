/**
 * @file Files' rename in place: the name becomes a field in the row or the tile, Enter saves,
 * Escape cancels, and the name before the extension is picked at first.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { baseName } from "../lib/selection.js";

/** @typedef {{ type: "commit", name: string } | { type: "cancel" }} RenameEvent */

class FilesRename extends View.props({
  value: T.string({ defaultValue: "" }),
}) {
  done = false;

  firstUpdated() {
    const input = this.querySelector("input");
    if (!(input instanceof HTMLInputElement)) return;
    input.focus();
    const stem = baseName(this.value).length;
    input.setSelectionRange(0, stem);
  }

  _commit(/** @type {HTMLInputElement} */ input) {
    if (this.done) return;
    this.done = true;
    this.$emit("carlos-files-rename", { type: "commit", name: input.value });
  }

  _cancel() {
    if (this.done) return;
    this.done = true;
    this.$emit("carlos-files-rename", { type: "cancel" });
  }

  render() {
    return html`
      <input class="rename-input" type="text" spellcheck="false" autocomplete="off" aria-label=${this.value}
        .value=${this.value}
        @keydown=${(/** @type {KeyboardEvent} */ event) => {
          event.stopPropagation();
          if (event.key === "Enter") {
            event.preventDefault();
            this._commit(/** @type {HTMLInputElement} */ (event.currentTarget));
          } else if (event.key === "Escape") {
            event.preventDefault();
            this._cancel();
          }
        }}
        @blur=${(/** @type {FocusEvent} */ event) => {
          if (event.currentTarget instanceof HTMLInputElement) this._commit(event.currentTarget);
        }}>
    `;
  }
}

View.register("carlos-files-rename", FilesRename);
