/**
 * @file Photos' grid: the photos gathered into the days their headings name, the empty state when
 * there are none, and the scroll that the day cells watch to ask for their thumbnails.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { groupByDay } from "../lib/photos.js";

/** @import { PhotoEntry } from "../../../contract.ts" */
/** @import { DayEvent } from "./carlos-photos-day.js" */

/** @typedef {DayEvent} GridEvent */

class PhotosGrid extends View.props({
  photos: /** @type {import("@lightstart/light/types").TypeDefinition<PhotoEntry[]>} */ (T.array({ defaultValue: [] })),
  thumbs: /** @type {import("@lightstart/light/types").TypeDefinition<Map<string, string>>} */ (T.object({ attribute: false, defaultValue: new Map() })),
}) {
  render() {
    let start = 0;
    return html`<div class="photos-scroll" data-cascade>
      ${this.photos.length === 0
        ? html`<lc-empty-state description=${t("photos.empty")}></lc-empty-state>`
        : groupByDay(this.photos).map((group) => {
          const offset = start;
          start += group.photos.length;
          return key(group.day, html`<carlos-photos-day .label=${group.label} .photos=${group.photos} .startIndex=${offset} .thumbs=${this.thumbs}
            @carlos-photos-day=${(/** @type {CustomEvent<GridEvent>} */ event) => this.$emit("carlos-photos-grid", event.detail)}></carlos-photos-day>`);
        })}
    </div>`;
  }
}

View.register("carlos-photos-grid", PhotosGrid);
