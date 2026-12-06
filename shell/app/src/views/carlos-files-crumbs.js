/**
 * @file Files' breadcrumb: Home and each folder of the path, each a button that goes there.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @typedef {{ type: "navigate", path: string }} CrumbsEvent */

class FilesCrumbs extends View.props({
  path: T.string({ defaultValue: "" }),
}) {
  render() {
    let walked = "";
    const segments = this.path.split("/").filter((part) => part.length > 0);
    return html`
      <button type="button" class="crumb home" @click=${() => this.$emit("carlos-files-crumbs", { type: "navigate", path: "" })}>${t("files.crumb.home")}</button>
      ${segments.map((segment) => {
        walked = walked.length > 0 ? walked + "/" + segment : segment;
        const target = walked;
        return html`<lc-icon name="os-chevron" class="crumb-sep"></lc-icon><button type="button" class="crumb" @click=${() => this.$emit("carlos-files-crumbs", { type: "navigate", path: target })}>${segment}</button>`;
      })}
    `;
  }
}

View.register("carlos-files-crumbs", FilesCrumbs);
