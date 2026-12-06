import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { markOf } from "../lib/mark.js";

/** @import { Installed } from "../../../contract.ts" */

/**
 * A new tab's page: the search field and the installed apps' tiles.
 * @typedef {{ type: "open", value: string }} NewTabEvent
 */
class BrowserNewTab extends View.props({
  apps: /** @type {import("@lightstart/light/types").TypeDefinition<Installed[]>} */ (T.array({ defaultValue: [] })),
  empty: T.boolean({ defaultValue: true }),
}) {
  /** @param {Installed} record */
  _tile(record) {
    const mark = markOf(record);
    const text = mark.image.length === 0 && mark.glyph.length === 0;
    return html`
      <button type="button" class="nt-tile" style=${"--carlos-tile:" + mark.color} title=${record.entry} @click=${() => this.$emit("carlos-browser-newtab", { type: "open", value: record.entry })}>
        <span class="glyph" style=${text ? "font:600 30px 'Noto Sans', sans-serif;color:" + (mark.ink ? "#15171c" : "#fff") : ""}>
          <carlos-app-mark bare .app=${record}></carlos-app-mark>
        </span>
        <span class="name">${record.name}</span>
      </button>
    `;
  }

  render() {
    return html`
      <div class="newtab" ?hidden=${!this.empty}>
        <div class="nt-search">
          <lc-icon name="os-search"></lc-icon>
          <input type="text" spellcheck="false" autocomplete="off" placeholder=${t("browser.address.placeholder")} aria-label=${t("browser.address.placeholder")}
            @keydown=${(/** @type {KeyboardEvent} */ event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              const input = /** @type {HTMLInputElement} */ (event.target);
              const value = input.value;
              input.value = "";
              this.$emit("carlos-browser-newtab", { type: "open", value });
            }} />
        </div>
        <div class="nt-tiles">${this.apps.map((record) => this._tile(record))}</div>
      </div>
    `;
  }
}

View.register("carlos-browser-newtab", BrowserNewTab);
