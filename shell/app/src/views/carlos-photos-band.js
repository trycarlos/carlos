/**
 * @file Photos' viewer band: the day and time over the caption, and the viewer's Info and Delete
 * commands; a press answers the id of the command.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @typedef {{ id: string, icon: string, short: string, long: string }} CommandItem */
/** @typedef {{ id: string }} BandEvent */

class PhotosBand extends View.props({
  when: T.string({ defaultValue: "" }),
  caption: T.string({ defaultValue: "" }),
}) {
  /** @returns {CommandItem[]} */
  commandItems() {
    return [
      { id: "info", icon: "os-info", short: t("photos.command.info"), long: t("photos.command.info") },
      { id: "delete", icon: "os-trash", short: t("photos.command.delete"), long: t("photos.command.delete") },
    ];
  }

  render() {
    return html`
      <div class="pv-top">
        <div class="pv-when">${this.when}</div>
        <div class="pv-caption">${this.caption}</div>
      </div>
      <carlos-command-bar variant="band" .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.$emit("carlos-photos-band", event.detail)}></carlos-command-bar>
    `;
  }
}

View.register("carlos-photos-band", PhotosBand);
