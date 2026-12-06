import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import camera from "../controllers/camera.js";
import windows from "../controllers/windows.js";

class CameraApp extends View {
  connected() {
    this.$own(windows.onBack("camera", () => camera.back()));
    const frame = this.closest(".fwin");
    const content = this.parentElement;
    if (frame !== null) frame.classList.add("camera-win");
    if (content instanceof HTMLElement) content.dataset.statusbar = "clear";
    camera.activate();
    this.$own(() => {
      camera.deactivate();
      if (frame !== null) frame.classList.remove("camera-win");
      if (content instanceof HTMLElement) delete content.dataset.statusbar;
    });
    return null;
  }

  firstUpdated() {
    const frame = this.$(".camera-view");
    if (!(frame instanceof HTMLElement)) return;
    camera.attachFrame(/** @type {Parameters<typeof camera.attachFrame>[0]} */ (/** @type {unknown} */ (frame)));
    const permission = (/** @type {Event} */ event) => {
      try {
        const request = /** @type {{ request?: { deny?: () => void } }} */ (event).request;
        if (request !== undefined && typeof request.deny === "function") request.deny();
        else event.preventDefault();
      } catch {

      }
    };
    const aborted = (/** @type {Event} */ event) => {
      const reason = /** @type {{ reason?: unknown }} */ (event).reason;
      camera.frameAborted(typeof reason === "string" ? reason : "");
    };
    const loaded = () => camera.frameLoaded();
    frame.addEventListener("permissionrequest", permission);
    frame.addEventListener("loadabort", aborted);
    frame.addEventListener("loadstop", loaded);
    this.$own(() => {
      frame.removeEventListener("permissionrequest", permission);
      frame.removeEventListener("loadabort", aborted);
      frame.removeEventListener("loadstop", loaded);
    });
  }

  render() {
    const preview = camera.lastPreview.value;
    const list = camera.cameras.value;
    return html`<div class="camera-app">
      <controlledframe class="camera-view" partition="camera"></controlledframe>
      <div class="cam-shade"></div>
      <div class="camtop">
        <span class="camchip"><lc-icon name="os-camera" size="14"></lc-icon><span>${camera.label}</span></span>
      </div>
      <div class="camtoast" ?hidden=${camera.toast.value === ""}>${camera.toast.value}</div>
      <div class="camband">
        <button type="button" class=${"lastshot" + (preview.length > 0 ? " filled" : "")} style=${preview.length > 0 ? 'background-image:url("' + preview + '")' : ""} aria-label=${t("camera.lastPhoto")} title=${t("camera.photos")} @click=${() => camera.openPhotos()}></button>
        <button type="button" class=${"shutter" + (camera.saving.value ? " pressed" : "")} aria-label=${t("camera.take")} title=${t("camera.take")} @click=${() => void camera.shoot()}><i></i></button>
        <button type="button" class=${"camside" + (camera.switching.value ? " turning" : "")} aria-label=${t("camera.switch")} title=${t("camera.switch")} ?disabled=${list.cameras.length < 2} @click=${() => void camera.switchCamera()}><lc-icon name="os-reload" size="24"></lc-icon></button>
      </div>
    </div>`;
  }
}

View.register("carlos-app-camera", CameraApp);
