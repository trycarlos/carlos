import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import { cameraLabel, nextCamera } from "../lib/camera.js";
import photos from "./photos.js";
import windows from "./windows.js";

/** @import { Cameras, Photo } from "../../../contract.ts" */

/** @typedef {{ src: string, executeScript?: (options: { code: string }) => Promise<unknown> } & EventTarget} Frame */

const START_CODE = 'document.dispatchEvent(new Event("carlos-camera-start"))';
const STOP_CODE = 'document.dispatchEvent(new Event("carlos-camera-stop"))';

class Camera extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Cameras>} */
  cameras = signal(/** @type {Cameras} */ ({ current: "", cameras: [] }));
  url = signal("");
  toast = signal("");
  lastPreview = signal("");
  saving = signal(false);
  switching = signal(false);

  /** @type {Frame | null} */
  _frame = null;
  _active = false;
  _started = false;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _toastTimer = null;

  constructor() {
    super("camera");
  }

  connected() {
    const applied = effect(() => {
      const visible = windows.front.value === "camera";
      if (!this._active || this._frame === null) return;
      if (visible) {
        if (this._started) void this._script(START_CODE);
        return;
      }
      void this._script(STOP_CODE);
    });
    this.$own(() => applied.dispose());
    this.$own(() => {
      if (this._toastTimer !== null) clearTimeout(this._toastTimer);
      this._toastTimer = null;
    });
    return null;
  }

  get label() {
    return cameraLabel(this.cameras.value);
  }

  activate() {
    this._active = true;
    void this._loadCameras();
    void this._loadUrl();
  }

  deactivate() {
    this._active = false;
    this._started = false;
    void this._script(STOP_CODE);
    this._frame = null;
    this.saving.value = false;
    this.switching.value = false;
    this.toast.value = "";
    this.lastPreview.value = "";
    if (this._toastTimer !== null) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
  }

  /** @param {Frame} frame */
  attachFrame(frame) {
    this._frame = frame;
    if (this.url.value.length > 0) frame.src = this.url.value;
  }

  frameLoaded() {
    this._started = true;
    void this._script(windows.front.value === "camera" ? START_CODE : STOP_CODE);
  }

  /** @param {string} reason */
  frameAborted(reason) {
    void this._log("warn", "camera: the viewfinder did not load" + (reason.length > 0 ? ": " + reason : ""));
  }

  async shoot() {
    if (this.saving.value) return;
    this.saving.value = true;
    try {
      const photo = await backend().call.takePhoto();
      this._saved(photo);
    } catch (error) {
      await this._log("warn", "camera: " + String(error));
      this._toast(t("camera.saveFailed"));
    } finally {
      this.saving.value = false;
    }
  }

  async switchCamera() {
    if (this.switching.value || this.saving.value) return;
    const next = nextCamera(this.cameras.value);
    if (next === null) return;
    this.switching.value = true;
    try {
      const answer = await backend().call.selectCamera(next.id);
      if (answer !== null && typeof answer === "object" && Array.isArray(answer.cameras)) this.cameras.value = answer;
    } catch (error) {
      await this._log("warn", "camera: " + String(error));
    } finally {
      this.switching.value = false;
    }
  }

  openPhotos() {
    windows.open("photos");
    void photos.showLatest();
  }

  /** @returns {boolean} */
  back() {
    void this._script(STOP_CODE);
    windows.close("camera");
    return true;
  }

  /** @param {Photo} photo */
  _saved(photo) {
    if (typeof photo.preview === "string" && photo.preview.length > 0) this.lastPreview.value = photo.preview;
    this._toast(t("camera.saved"));
    void this._log("info", "photo saved to " + String(photo.path));
  }

  /** @param {string} text */
  _toast(text) {
    this.toast.value = text;
    if (this._toastTimer !== null) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toastTimer = null;
      this.toast.value = "";
    }, 2000);
  }

  async _loadCameras() {
    try {
      const list = await backend().call.cameras();
      if (list === null || typeof list !== "object" || !Array.isArray(list.cameras)) return;
      this.cameras.value = list;
    } catch (error) {
      await this._log("warn", "camera: " + String(error));
    }
  }

  async _loadUrl() {
    try {
      const url = await backend().call.cameraUrl();
      if (typeof url !== "string" || url.length === 0) {
        await this._log("warn", "camera: no viewfinder page");
        return;
      }
      this.url.value = url;
      if (this._frame !== null && this._frame.src !== url) this._frame.src = url;
    } catch (error) {
      await this._log("warn", "camera: " + String(error));
    }
  }

  /** @param {string} code @returns {Promise<void>} */
  async _script(code) {
    const frame = this._frame;
    if (frame === null || typeof frame.executeScript !== "function") return;
    try {
      await frame.executeScript({ code });
    } catch {

    }
  }

  /** @param {string} level @param {string} text @returns {Promise<void>} */
  async _log(level, text) {
    try {
      await backend().log(level, text);
    } catch {

    }
  }
}

export default new Camera();
