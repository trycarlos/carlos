/** @file A site that refuses to be framed, shown as the page that opens it in a new tab. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { colourFor, hostOf, letterFor, siteForHost } from "../lib/browser.js";

/** @import { BrowserTab } from "../controllers/browser.js" */
/** @import { Installed } from "../../../contract.ts" */

class BrowserOutside extends View.props({
  tab: /** @type {import("@lightstart/light/types").TypeDefinition<BrowserTab | null>} */ (T.object({ attribute: false, defaultValue: null })),
  sites: /** @type {import("@lightstart/light/types").TypeDefinition<Installed[]>} */ (T.array({ defaultValue: [] })),
  style: T.string({ defaultValue: "" }),
}) {
  render() {
    const tab = this.tab;
    if (tab === null) return html``;
    const host = hostOf(tab.url).replace(/^www\./, "");
    const site = siteForHost(hostOf(tab.url), this.sites);
    const entry = site === null ? null : this.sites.find((record) => record.id === site.id) ?? null;
    const name = site?.name ?? host;
    return html`
      <div class="view outside" data-outside=${tab.id} style=${this.style}>
        <div class="outside-card">
          ${entry === null
            ? html`<span class="outside-mark" style=${"background:" + colourFor(tab.url) + ";color:#fff"}><b>${letterFor(tab.url)}</b></span>`
            : html`<carlos-app-mark class="outside-mark" .app=${entry}></carlos-app-mark>`}
          <h2>${t("browser.outside.opens", { name })}</h2>
          <p>${t("browser.outside.body", { host })}</p>
          <button type="button" class="outside-open" @click=${() => window.open(tab.url, "_blank", "noopener")}>${t("browser.outside.open", { host })}</button>
        </div>
      </div>
    `;
  }
}

View.register("carlos-browser-outside", BrowserOutside);
