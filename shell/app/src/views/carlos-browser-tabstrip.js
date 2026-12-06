import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { colourFor, letterFor } from "../lib/browser.js";

/** @import { BrowserTab } from "../controllers/browser.js" */

/**
 * The Browser's tab strip: one button per tab, its favicon, title and close, and New tab.
 * @typedef {{ type: "select" | "close" | "new" | "icon-failed", id?: string }} TabstripEvent
 */
class BrowserTabstrip extends View.props({
  tabs: /** @type {import("@lightstart/light/types").TypeDefinition<BrowserTab[]>} */ (T.array({ defaultValue: [] })),
  activeId: T.string({ defaultValue: "" }),
}) {
  /** @param {BrowserTab} tab */
  _favicon(tab) {
    if (tab.iconUrl.length > 0)
      return html`<span class="fav"><img class="favimg" width="16" height="16" alt="" src=${tab.iconUrl} @error=${() => this.$emit("carlos-browser-tabstrip", { type: "icon-failed", id: tab.id })} /></span>`;
    const letter = letterFor(tab.url);
    if (letter.length === 0) return html`<span class="fav"><lc-icon name="os-globe"></lc-icon></span>`;
    return html`<span class="fav" style=${"background:" + colourFor(tab.url) + ";color:#fff"}>${letter}</span>`;
  }

  /** @param {BrowserTab} tab */
  _tab(tab) {
    return html`
      <button type="button" class=${"tab" + (tab.id === this.activeId ? " on" : "")} title=${tab.url.length > 0 ? tab.url : t("browser.newTab")} @click=${() => this.$emit("carlos-browser-tabstrip", { type: "select", id: tab.id })}>
        ${this._favicon(tab)}
        <span class="title">${tab.title.length > 0 ? tab.title : t("browser.newTab")}</span>
        <span class="tab-close" role="button" aria-label=${t("browser.tab.close")} title=${t("browser.tab.close")} @click=${(/** @type {Event} */ event) => {
          event.stopPropagation();
          this.$emit("carlos-browser-tabstrip", { type: "close", id: tab.id });
        }}>×</span>
      </button>
    `;
  }

  render() {
    return html`
      <div class="titlebar tabbar" style="height:var(--layout-titlebar)">
        ${this.tabs.map((tab) => key(tab.id, this._tab(tab)))}
        <button type="button" class="new" style="height:100%" aria-label=${t("browser.tab.newTab")} title=${t("browser.tab.newTab")} @click=${() => this.$emit("carlos-browser-tabstrip", { type: "new" })}><lc-icon name="os-plus"></lc-icon></button>
      </div>
    `;
  }
}

View.register("carlos-browser-tabstrip", BrowserTabstrip);
