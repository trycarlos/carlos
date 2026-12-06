/**
 * @file Photos: the parent that composes the grid and the viewer, wires their events to the photos
 * controller, and keeps the window's frame clear while a photo is open.
 */
import View from "@lightstart/light";
import { effect } from "@lightstart/light/signals";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import photos from "../controllers/photos.js";
import windows from "../controllers/windows.js";
import { dayLabel, photoCaption, timeLabel } from "../lib/photos.js";

/** @import { GridEvent } from "./carlos-photos-grid.js" */
/** @import { ViewerEvent } from "./carlos-photos-viewer.js" */

class PhotosApp extends View {
  connected() {
    this.$own(windows.onBack("photos", () => photos.back()));
    const applied = effect(() => {
      const open = photos.viewerOpen.value;
      const frame = this.closest(".fwin");
      const content = this.parentElement;
      if (frame !== null) frame.classList.toggle("photos-viewing", open);
      if (content instanceof HTMLElement)
        if (open) content.dataset.statusbar = "clear";
        else delete content.dataset.statusbar;
    });
    this.$own(() => applied.dispose());
    return null;
  }

  /** @param {GridEvent} detail */
  _onGrid(detail) {
    if (detail.type === "open") photos.open(detail.index);
    else photos.requestThumb(detail.name);
  }

  /** @param {ViewerEvent} detail */
  _onViewer(detail) {
    if (detail.type === "next") photos.next();
    else if (detail.type === "previous") photos.previous();
    else if (detail.type === "toggle-bars") photos.toggleBars();
    else if (detail.type === "command") {
      if (detail.id === "info") photos.openInfo();
      else if (detail.id === "delete") photos.openDelete();
    } else if (detail.type === "close-sheet") photos.closeSheet();
    else if (detail.type === "delete") void photos.deleteCurrent();
  }

  render() {
    const photo = photos.currentPhoto.value;
    const src = photo === null ? "" : photos.views.value.get(photo.name) ?? photos.thumbs.value.get(photo.name) ?? "";
    const when = photo === null ? "" : dayLabel(photo.takenAt) + ", " + timeLabel(photo.takenAt);
    const sheet = photos.sheet.value;
    return html`<div class="photos-app" data-view=${photos.viewerOpen.value ? "viewer" : "grid"}>
      <div class="photos-head">
        <div class="photos-eyebrow">${t("photos.eyebrow")}</div>
        <div class="photos-title">${t("photos.title")}</div>
      </div>
      <carlos-photos-grid .photos=${photos.photos.value} .thumbs=${photos.thumbs.value}
        @carlos-photos-grid=${(/** @type {CustomEvent<GridEvent>} */ event) => this._onGrid(event.detail)}></carlos-photos-grid>
      <carlos-photos-viewer .open=${photos.viewerOpen.value} .index=${photos.viewIndex.value} .photo=${photo}
        .src=${src} .when=${when} .caption=${photo === null ? "" : photoCaption(photo)} .barsHidden=${photos.barsHidden.value}
        .sheet=${sheet === null ? "" : sheet.kind}
        @carlos-photos-viewer=${(/** @type {CustomEvent<ViewerEvent>} */ event) => this._onViewer(event.detail)}></carlos-photos-viewer>
    </div>`;
  }
}

View.register("carlos-app-photos", PhotosApp);
