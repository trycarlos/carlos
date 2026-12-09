/**
 * @file Files' address row: back, forward, up and refresh, the breadcrumb, and the desktop search.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @import { CrumbsEvent } from "./files-crumbs.js" */

/** @typedef {{ type: "back" | "forward" | "up" | "refresh" } | { type: "navigate", path: string } | { type: "filter", value: string }} AddressEvent */

class FilesAddress extends View.props({
  path: T.string({ defaultValue: "" }),
  canBack: T.boolean({ defaultValue: false }),
  canForward: T.boolean({ defaultValue: false }),
  canUp: T.boolean({ defaultValue: false }),
  filter: T.string({ defaultValue: "" }),
  searchLabel: T.string({ defaultValue: "" }),
}) {
  /** @param {CrumbsEvent} detail */
  _crumbs(detail) {
    this.$emit("carlos-files-address", detail);
  }

  render() {
    return html`
      <div class="addr">
        <button type="button" class=${"nb" + (this.canBack ? "" : " dim")} aria-label=${t("files.address.back")} title=${t("files.address.back")} @click=${() => this.$emit("carlos-files-address", { type: "back" })}><lc-icon name="os-left"></lc-icon></button>
        <button type="button" class=${"nb" + (this.canForward ? "" : " dim")} aria-label=${t("files.address.forward")} title=${t("files.address.forward")} @click=${() => this.$emit("carlos-files-address", { type: "forward" })}><lc-icon name="os-right"></lc-icon></button>
        <button type="button" class=${"nb" + (this.canUp ? "" : " dim")} aria-label=${t("files.address.up")} title=${t("files.address.up")} @click=${() => this.$emit("carlos-files-address", { type: "up" })}><lc-icon name="os-up"></lc-icon></button>
        <button type="button" class="nb" aria-label=${t("files.address.refresh")} title=${t("files.address.refresh")} @click=${() => this.$emit("carlos-files-address", { type: "refresh" })}><lc-icon name="os-reload"></lc-icon></button>
        <div class="path"><carlos-files-crumbs .path=${this.path}
          @carlos-files-crumbs=${(/** @type {CustomEvent<CrumbsEvent>} */ event) => this._crumbs(event.detail)}></carlos-files-crumbs></div>
        <lc-search id="files-search" class="files-search-field" .query=${this.filter} placeholder=${this.searchLabel.length > 0 ? this.searchLabel : t("files.search.thisFolder")}
          aria-label=${this.searchLabel.length > 0 ? this.searchLabel : t("files.search.thisFolder")} spellcheck="false"
          @search-input=${(/** @type {CustomEvent<string>} */ event) => this.$emit("carlos-files-address", { type: "filter", value: event.detail })}></lc-search>
      </div>
    `;
  }
}

View.register("carlos-files-address", FilesAddress);
