/**
 * @file Files' head: the eyebrow, the places as pivots, and the search field that replaces them.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { placeName } from "../lib/files.js";

/** @import { Place } from "../../../../shell/contract.ts" */

/** @typedef {{ type: "navigate", path: string } | { type: "filter", value: string } | { type: "close-search" }} HeadEvent */

/**
 * @param {Event} event
 * @returns {string}
 */
const inputValue = (event) => (event.target instanceof HTMLInputElement ? event.target.value : "");

class FilesHead extends View.props({
  places: /** @type {import("@lightstart/light/types").TypeDefinition<Place[]>} */ (T.array({ defaultValue: [] })),
  path: T.string({ defaultValue: "" }),
  searching: T.boolean({ defaultValue: false }),
  filter: T.string({ defaultValue: "" }),
  folderName: T.string({ defaultValue: "" }),
}) {
  render() {
    return html`
      <div class="files-head">
        <div class="files-eyebrow">${t("files.eyebrow")}</div>
        <lc-segmented class="pivots files-pivots" block scrollable aria-label=${t("files.places.label")} ?hidden=${this.searching}
          .options=${this.places.map((place) => ({ value: place.path, label: placeName(place.id, place.name) }))}
          value=${this.path}
          @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.$emit("carlos-files-head", { type: "navigate", path: event.detail.value })}></lc-segmented>
        <div class="files-search" ?hidden=${!this.searching}>
          <lc-icon name="os-search"></lc-icon>
          <input type="text" spellcheck="false" autocomplete="off" aria-label=${t("files.search.thisFolder")} .value=${this.filter} @input=${(/** @type {Event} */ event) => this.$emit("carlos-files-head", { type: "filter", value: inputValue(event) })}>
          <button type="button" class="files-search-close" aria-label=${t("files.search.close")} @click=${() => this.$emit("carlos-files-head", { type: "close-search" })}><lc-icon name="os-x"></lc-icon></button>
        </div>
      </div>
    `;
  }
}

View.register("carlos-files-head", FilesHead);
