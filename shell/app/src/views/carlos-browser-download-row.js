/** @file One download in the Browser's flyout or tabs page. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { downloadIcon, downloadMeta } from "../lib/browser.js";

/** @import { DownloadItem } from "../lib/browser.js" */

class BrowserDownloadRow extends View.props({
  item: /** @type {import("@lightstart/light/types").TypeDefinition<DownloadItem | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  render() {
    const item = this.item;
    if (item === null) return nothing;
    const [glyph, colour] = downloadIcon(item.file);
    const name = item.file.split("/").pop() ?? item.file;
    const percent = item.total > 0 ? Math.max(0, Math.min(100, Math.round((item.received / item.total) * 100))) : 0;
    return html`
      <lc-list-row static class="dl">
        <span slot="leading" class="k" style=${"background:" + colour}><lc-icon name=${"os-" + (glyph)}></lc-icon></span>
        <div slot="label">
          <div class="n" title=${item.state === "failed" ? t("browser.outside.failed", { url: item.url }) : item.url}>${name}</div>
          <div class="m">${downloadMeta(item)}</div>
          ${item.state === "progress" && item.total > 0 ? html`<div class="bar"><i style=${"width:" + percent + "%"}></i></div>` : nothing}
        </div>
      </lc-list-row>
    `;
  }
}

View.register("carlos-browser-download-row", BrowserDownloadRow);
