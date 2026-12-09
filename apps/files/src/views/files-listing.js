/**
 * @file Files' listing: the columns, the rows of the folder and the empty state of a search or a
 * home that cannot be read. The rows' scroll is reported to the app, which keeps it for `resume`.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @import { Entry } from "../../../../shell/contract.ts" */
/** @import { RowEvent } from "./files-row.js" */

/** @typedef {{ type: "click" | "open" | "enter" | "select", entry: Entry } | { type: "scroll", top: number }} ListingEvent */

class FilesListing extends View.props({
  entries: /** @type {import("@lightstart/light/types").TypeDefinition<Entry[]>} */ (T.array({ defaultValue: [] })),
  compact: T.boolean({ defaultValue: false }),
  selectMode: T.boolean({ defaultValue: false }),
  selected: /** @type {import("@lightstart/light/types").TypeDefinition<Entry | null>} */ (T.object({ attribute: false, defaultValue: null })),
  selection: /** @type {import("@lightstart/light/types").TypeDefinition<Entry[]>} */ (T.array({ defaultValue: [] })),
  filter: T.string({ defaultValue: "" }),
  error: T.string({ defaultValue: "" }),
}) {
  /**
   * @param {Entry} entry
   * @param {RowEvent} detail
   */
  _row(entry, detail) {
    this.$emit("carlos-files-listing", { type: detail.type, entry });
  }

  /** @param {Entry} entry */
  _selected(entry) {
    return this.selectMode ? this.selection.some((item) => item.name === entry.name) : this.selected?.name === entry.name;
  }

  render() {
    const unreadable = this.error.length > 0 && this.entries.length === 0;
    return html`
      <main class="file-list">
        <div class="cols">
          <span>${t("files.columns.name")}</span><span>${t("files.columns.modified")}</span><span>${t("files.columns.type")}</span><span>${t("files.columns.size")}</span>
        </div>
        <div class="rows" data-cascade @scroll=${(/** @type {Event} */ event) => {
          if (event.currentTarget instanceof HTMLElement) this.$emit("carlos-files-listing", { type: "scroll", top: event.currentTarget.scrollTop });
        }}>
          ${this.entries.map((entry) => key(entry.name, html`<carlos-files-row .entry=${entry} .selected=${this._selected(entry)}
            .compact=${this.compact} .selectMode=${this.selectMode}
            @carlos-files-row=${(/** @type {CustomEvent<RowEvent>} */ event) => this._row(entry, event.detail)}></carlos-files-row>`))}
          ${unreadable ? html`<lc-empty-state description=${this.error}></lc-empty-state>` : nothing}
          ${!unreadable && this.compact && this.entries.length === 0 && this.filter.trim().length > 0 ? html`<lc-empty-state description=${t("files.empty.noMatch")}></lc-empty-state>` : nothing}
        </div>
      </main>
    `;
  }
}

View.register("carlos-files-listing", FilesListing);
