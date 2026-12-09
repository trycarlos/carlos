import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import photos from "../controllers/photos.js";

class PhotosRoot extends View {
  firstUpdated() {
    this._syncSize();
  }

  updated() {
    this._syncSize();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = photos.compact.value ? "compact" : "expanded";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  render() {
    const size = photos.compact.value ? "compact" : "expanded";
    return html`<app-container data-size=${size}></app-container>`;
  }
}

View.register("photos-root", PhotosRoot);
