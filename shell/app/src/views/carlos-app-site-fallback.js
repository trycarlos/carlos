/** @file What an installed app's window says when the app cannot run in it: carlOS itself, or a
 * browser tab that cannot frame the site. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

/** @import { Installed } from "../../../contract.ts" */

class AppSiteFallback extends View.props({
  record: /** @type {import("@lightstart/light/types").TypeDefinition<Installed | null>} */ (T.object({ attribute: false, defaultValue: null })),
  mode: T.string({ defaultValue: "carlos" }),
}) {
  render() {
    const record = this.record;
    if (record === null) return html``;
    if (this.mode === "carlos")
      return html`
        <div class="view outside">
          <div class="outside-card">
            <carlos-app-mark class="outside-mark" .app=${record}></carlos-app-mark>
            <h2>${record.name} runs on carlOS</h2>
            <p>On a carlOS phone it opens right here, in its own window. A browser tab cannot run an installed app.</p>
          </div>
        </div>
      `;
    const host = (() => {
      try {
        return new URL(record.entry).hostname.replace(/^www\./, "");
      } catch {
        return record.name;
      }
    })();
    return html`
      <div class="view outside">
        <div class="outside-card">
          <carlos-app-mark class="outside-mark" .app=${record}></carlos-app-mark>
          <h2>${record.name} opens in a new tab</h2>
          <p>On a carlOS phone it opens right here. In a browser tab, ${host} doesn't allow being shown inside another page.</p>
          <button type="button" class="outside-open" @click=${() => window.open(record.entry, "_blank", "noopener")}>Open ${host}</button>
        </div>
      </div>
    `;
  }
}

View.register("carlos-app-site-fallback", AppSiteFallback);
