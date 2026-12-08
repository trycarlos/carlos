import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import camera from "../controllers/camera.js";
import { cameraLabel } from "../lib/camera.js";

class CameraRoot extends View {
  /** @type {(() => void) | null} */
  _visibility = null;

  firstUpdated() {
    this._visibility = () => camera.setPaused(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", this._visibility);
    camera.setPaused(document.visibilityState === "hidden");
    void camera.start();
  }

  disconnected() {
    if (this._visibility !== null) {
      document.removeEventListener("visibilitychange", this._visibility);
      this._visibility = null;
    }
    camera.stop();
    return null;
  }

  render() {
    const problem = camera.problem;
    const list = camera.cameras;
    const preview = camera.preview;
    const viewfinder = camera.viewfinder;
    const label = cameraLabel(list, t("camera.label"));
    const live = problem === "" && viewfinder.length > 0 && !camera.paused;
    return html`<div class="camera-app">
      ${live ? html`<iframe class="camera-view" src=${viewfinder} title=${t("camera.viewfinder")} allow="camera"></iframe>` : nothing}
      <div class="cam-shade"></div>
      <div class="camtop">
        <span class="camchip"><i class="glyph glyph-camera"></i><span>${label}</span></span>
      </div>
      ${problem !== "" ? html`<p class="cam-message" role="status">${t("camera." + problem)}</p>` : nothing}
      <div class="camtoast" ?hidden=${camera.toastKey === ""}>${camera.toastKey === "" ? "" : t("camera." + camera.toastKey)}</div>
      ${problem === ""
        ? html`<div class="camband">
            <button type="button" class=${"lastshot" + (preview.length > 0 ? " filled" : "")} style=${preview.length > 0 ? 'background-image:url("' + preview + '")' : ""} aria-label=${t("camera.lastPhoto")} title=${t("camera.photos")} @click=${() => void camera.openPhotos()}></button>
            <button type="button" class=${"shutter" + (camera.saving ? " pressed" : "")} aria-label=${t("camera.take")} title=${t("camera.take")} @click=${() => void camera.shoot()}><i></i></button>
            <button type="button" class=${"camside" + (camera.switching ? " turning" : "")} aria-label=${t("camera.switch")} title=${t("camera.switch")} ?disabled=${list.cameras.length < 2} @click=${() => void camera.switchCamera()}><i class="glyph glyph-reload"></i></button>
          </div>`
        : nothing}
    </div>`;
  }
}

View.register("camera-root", CameraRoot);
