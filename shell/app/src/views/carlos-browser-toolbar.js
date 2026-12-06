import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/**
 * The Browser's toolbar: Back, Forward, Reload or Stop, the address field, the zoom and blocked
 * badges, Downloads, the tab count and More.
 * @typedef {{
 *   type: "back" | "forward" | "reload" | "address-focus" | "address-input" | "address-blur" | "address-submit" | "reset-zoom" | "downloads" | "tabs" | "more",
 *   value?: string,
 * }} ToolbarEvent
 * @import { AddressEvent } from "./carlos-browser-address.js"
 */
class BrowserToolbar extends View.props({
  url: T.string({ defaultValue: "" }),
  focused: T.boolean({ defaultValue: false }),
  text: T.string({ defaultValue: "" }),
  loading: T.boolean({ defaultValue: false }),
  canBack: T.boolean({ defaultValue: false }),
  canForward: T.boolean({ defaultValue: false }),
  zoom: T.number({ defaultValue: 1 }),
  blocked: T.number({ defaultValue: 0 }),
  tabCount: T.number({ defaultValue: 0 }),
}) {
  /** @param {AddressEvent} detail */
  _address(detail) {
    this.$emit("carlos-browser-toolbar", { type: "address-" + detail.type, value: detail.value ?? "" });
  }

  render() {
    const zoom = this.zoom;
    const blocked = this.blocked;
    return html`
      <div class="toolbar">
        <button type="button" class="nb" aria-label=${t("browser.toolbar.back")} title=${t("browser.toolbar.back")} ?disabled=${!this.canBack} @click=${() => this.$emit("carlos-browser-toolbar", { type: "back" })}><lc-icon name="os-left"></lc-icon></button>
        <button type="button" class="nb" aria-label=${t("browser.toolbar.forward")} title=${t("browser.toolbar.forward")} ?disabled=${!this.canForward} @click=${() => this.$emit("carlos-browser-toolbar", { type: "forward" })}><lc-icon name="os-right"></lc-icon></button>
        <button type="button" class="nb" aria-label=${this.loading ? t("browser.toolbar.stop") : t("browser.toolbar.reload")} title=${this.loading ? t("browser.toolbar.stop") : t("browser.toolbar.reload")} @click=${() => this.$emit("carlos-browser-toolbar", { type: "reload" })}><lc-icon name=${"os-" + (this.loading ? "x" : "reload")}></lc-icon></button>
        <carlos-browser-address .url=${this.url} .focused=${this.focused} .text=${this.text} @carlos-browser-address=${(/** @type {CustomEvent<AddressEvent>} */ event) => this._address(event.detail)}></carlos-browser-address>
        <button type="button" class="badge zoom-badge" ?hidden=${Math.abs(zoom - 1) < 0.001} title=${t("browser.toolbar.resetZoom")} aria-label=${t("browser.toolbar.resetZoom")} @click=${() => this.$emit("carlos-browser-toolbar", { type: "reset-zoom" })}>${String(Math.round(zoom * 100)) + "%"}</button>
        <span id="blocked" class="badge blocked-badge" ?hidden=${blocked === 0} title=${t("browser.toolbar.blockedTitle")}>${blocked > 0 ? t("browser.toolbar.blockedCount", { count: String(blocked) }) : ""}</span>
        <button type="button" class="nb" id="downloads" aria-label=${t("browser.toolbar.downloads")} title=${t("browser.toolbar.downloads")} @click=${() => this.$emit("carlos-browser-toolbar", { type: "downloads" })}><lc-icon name="os-download"></lc-icon></button>
        <button type="button" class="nb tabs-count" aria-label=${t("browser.toolbar.tabs")} title=${t("browser.toolbar.tabs")} @click=${() => this.$emit("carlos-browser-toolbar", { type: "tabs" })}>${String(this.tabCount)}</button>
        <button type="button" class="nb" aria-label=${t("browser.toolbar.more")} title=${t("browser.toolbar.more")} @click=${() => this.$emit("carlos-browser-toolbar", { type: "more" })}><lc-icon name="os-more"></lc-icon></button>
      </div>
    `;
  }
}

View.register("carlos-browser-toolbar", BrowserToolbar);
