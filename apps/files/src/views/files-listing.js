/**
 * @file Files' listing: the details columns and rows or the icons grid, the empty states, and the
 * scroll, sort, menu and rename events the app acts on.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPullToRefresh } from "@lightstart/components/mixins/pull-to-refresh.js";
import files from "../controllers/files.js";

/** @import { Entry } from "../../../../shell/contract.ts" */
/** @import { SortKey } from "../lib/files.js" */
/** @import { RowEvent } from "./files-row.js" */

/** @typedef {{ type: "click" | "open" | "enter" | "select" | "rename" | "rename-cancel", entry: Entry, ctrl?: boolean, meta?: boolean, shift?: boolean, name?: string } | { type: "menu", entry?: Entry, x: number, y: number } | { type: "clear" } | { type: "sort", key: SortKey } | { type: "scroll", top: number }} ListingEvent */

const ListingProps = View.props({
  entries: /** @type {import("@lightstart/light/types").TypeDefinition<Entry[]>} */ (T.array({ defaultValue: [] })),
  compact: T.boolean({ defaultValue: false }),
  selectMode: T.boolean({ defaultValue: false }),
  selected: /** @type {import("@lightstart/light/types").TypeDefinition<Entry | null>} */ (T.object({ attribute: false, defaultValue: null })),
  selection: /** @type {import("@lightstart/light/types").TypeDefinition<Entry[]>} */ (T.array({ defaultValue: [] })),
  filter: T.string({ defaultValue: "" }),
  error: T.string({ defaultValue: "" }),
  view: T.string({ defaultValue: "details" }),
  sortKey: T.string({ defaultValue: "name" }),
  sortAscending: T.boolean({ defaultValue: true }),
  renaming: T.string({ defaultValue: "" }),
});

const FilesListingBase = /** @type {typeof ListingProps} */ (View.createClass("carlos-files-listing", {
  mixins: [withPullToRefresh({ enabled: "compact", scroller: ".rows" })],
}, ListingProps));

class FilesListing extends FilesListingBase {
  static $trackRender = true;
  static $methodHooks = true;

  async onRefresh() {
    await files.refresh();
  }

  _indicator() {
    const pull = /** @type {{ pullY: number, refreshing: boolean }} */ (/** @type {unknown} */ (this));
    return html`<lc-pull-indicator variant="line" .pull=${pull.pullY} ?refreshing=${pull.refreshing}></lc-pull-indicator>`;
  }

  /**
   * @param {Entry} entry
   * @param {RowEvent} detail
   */
  _row(entry, detail) {
    const event = /** @type {ListingEvent} */ (/** @type {unknown} */ (detail));
    this.$emit("carlos-files-listing", { ...event, entry });
  }

  /** @param {Entry} entry */
  _selected(entry) {
    if (!this.compact) return this.selection.some((item) => item.name === entry.name);
    return this.selectMode ? this.selection.some((item) => item.name === entry.name) : this.selected?.name === entry.name;
  }

  /** @param {SortKey} name @param {string} label */
  _head(name, label) {
    const on = this.sortKey === name;
    return html`<button type="button" class=${"col" + (on ? " on" : "")} aria-sort=${on ? (this.sortAscending ? "ascending" : "descending") : "none"}
      @click=${() => this.$emit("carlos-files-listing", { type: "sort", key: name })}>
      <span>${label}</span>${on ? html`<span class="arrow">${this.sortAscending ? "\u25b2" : "\u25bc"}</span>` : nothing}
    </button>`;
  }

  _details() {
    return html`
      <div class="cols">
        ${this._head("name", t("files.columns.name"))}
        ${this._head("modified", t("files.columns.modified"))}
        ${this._head("kind", t("files.columns.type"))}
        ${this._head("size", t("files.columns.size"))}
      </div>
      <div class="rows" data-cascade @scroll=${(/** @type {Event} */ event) => {
        if (event.currentTarget instanceof HTMLElement) this.$emit("carlos-files-listing", { type: "scroll", top: event.currentTarget.scrollTop });
      }} @click=${(/** @type {MouseEvent} */ event) => this._background(event)}
        @contextmenu=${(/** @type {MouseEvent} */ event) => this._backgroundMenu(event)}>
        ${this._indicator()}
        ${this.entries.map((entry) => key(entry.name, html`<carlos-files-row .entry=${entry} .selected=${this._selected(entry)}
          .compact=${this.compact} .selectMode=${this.selectMode} .renaming=${this.renaming === entry.name}
          @carlos-files-row=${(/** @type {CustomEvent<RowEvent>} */ event) => this._row(entry, event.detail)}></carlos-files-row>`))}
        ${this._empty()}
      </div>
    `;
  }

  _icons() {
    return html`
      <div class="rows icons" @scroll=${(/** @type {Event} */ event) => {
        if (event.currentTarget instanceof HTMLElement) this.$emit("carlos-files-listing", { type: "scroll", top: event.currentTarget.scrollTop });
      }} @click=${(/** @type {MouseEvent} */ event) => this._background(event)}
        @contextmenu=${(/** @type {MouseEvent} */ event) => this._backgroundMenu(event)}>
        ${this._indicator()}
        <div class="grid">
          ${this.entries.map((entry) => key(entry.name, html`<carlos-files-tile .entry=${entry} .selected=${this._selected(entry)} .renaming=${this.renaming === entry.name}
            @carlos-files-tile=${(/** @type {CustomEvent<RowEvent>} */ event) => this._row(entry, event.detail)}></carlos-files-tile>`))}
        </div>
        ${this._empty()}
      </div>
    `;
  }

  _empty() {
    const unreadable = this.error.length > 0 && this.entries.length === 0;
    if (unreadable) return html`<lc-empty-state description=${this.error}></lc-empty-state>`;
    if (this.entries.length === 0 && this.filter.trim().length > 0) return html`<lc-empty-state description=${t("files.empty.noMatch")}></lc-empty-state>`;
    return nothing;
  }

  /** @param {MouseEvent} event */
  _background(event) {
    if (this.compact) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("[data-name]") !== null) return;
    this.$emit("carlos-files-listing", { type: "clear" });
  }

  /** @param {MouseEvent} event */
  _backgroundMenu(event) {
    if (this.compact) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("[data-name]") !== null) return;
    event.preventDefault();
    this.$emit("carlos-files-listing", { type: "menu", x: event.clientX, y: event.clientY });
  }

  render() {
    const icons = !this.compact && this.view === "icons";
    return html`
      <main class="file-list">
        ${icons ? this._icons() : this._details()}
      </main>
    `;
  }
}

View.register("carlos-files-listing", FilesListing);
