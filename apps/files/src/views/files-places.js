/**
 * @file Files' places: the nav pane's destinations and the storage block under them.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { PLACE_ICONS, gigabytes, placeName } from "../lib/files.js";

/** @import { Place, Storage } from "../../../../shell/contract.ts" */

/** @typedef {{ type: "navigate", path: string }} PlacesEvent */

class FilesPlaces extends View.props({
  places: /** @type {import("@lightstart/light/types").TypeDefinition<Place[]>} */ (T.array({ defaultValue: [] })),
  path: T.string({ defaultValue: "" }),
  storage: /** @type {import("@lightstart/light/types").TypeDefinition<Storage | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  render() {
    const storage = this.storage;
    const total = storage !== null && typeof storage.total === "number" ? storage.total : 0;
    const free = storage !== null && typeof storage.free === "number" ? storage.free : 0;
    const used = total > 0 ? Math.max(0, Math.min(100, ((total - free) / total) * 100)) : 0;
    const sections = [{
      label: t("files.places.label"),
      items: this.places.map((place) => ({
        id: place.path,
        icon: "os-" + (PLACE_ICONS[place.id] ?? "folder"),
        text: placeName(place.id, place.name),
        on: place.path === this.path,
      })),
    }];
    return html`
      <carlos-nav-pane class="places" .sections=${sections}
        @navigate=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.$emit("carlos-files-places", { type: "navigate", path: event.detail.id })}>
        <div>
          <div class="label">${t("files.storage.label")}</div>
          <div class="drive">
            <div><b>${t("files.storage.data")}</b><span>${total > 0 ? t("files.storage.freeOf", { free: gigabytes(free), total: gigabytes(total) }) : t("files.storage.unknown")}</span></div>
            <div class="bar"><i style=${"width:" + used + "%"}></i></div>
            <div class="drive-note">${t("files.storage.note")}</div>
          </div>
        </div>
      </carlos-nav-pane>
    `;
  }
}

View.register("carlos-files-places", FilesPlaces);
