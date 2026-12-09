/**
 * @file The Camera's backend: the lenses the phone has and the one in use, the viewfinder's page,
 * taking a photo and opening it in Photos. The chosen lens lives in a prop bound to the `resume`
 * adapter, so an app the shell puts to sleep comes back on the same camera when the backend forgot
 * it; a photo's thumbnail is kept for the session.
 */
import { defineController } from "@lightstart/light/controller";
import { whenCarlos } from "@carlos/host";
import { isCameras, isPhoto, nextCamera, openPhoto, thumbnailAfter } from "../lib/camera.js";

/** @typedef {import("../lib/camera.js").Cameras} Cameras */
/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, ready: Promise<unknown>, can: (name: string) => boolean }} Carlos */

export const camera = defineController({
  name: "camera",

  props: {
    cameras: /** @type {Cameras} */ ({ current: "", cameras: [] }),
    chosen: "",
    viewfinder: "",
    problem: "",
    toastKey: "",
    preview: "",
    lastPath: "",
    saving: false,
    switching: false,
    paused: false,
  },

  sync: { chosen: "resume" },

  _carlos: /** @type {Carlos | null} */ (null),
  /** @type {ReturnType<typeof setTimeout> | null} */
  _toastTimer: null,

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  },

  /**
   * Load the lenses, restore the chosen one, and put the viewfinder on the page.
   * @returns {Promise<void>}
   */
  async start() {
    this.problem = "";
    const carlos = await this.host();
    if (carlos === null) {
      this.problem = "noCamera";
      return;
    }
    try {
      await carlos.ready;
    } catch {
      this.problem = "error";
      return;
    }
    if (!carlos.can("camera")) {
      this.problem = "noCamera";
      return;
    }
    let list = null;
    try {
      list = await carlos.request("camera.list", []);
    } catch {
      this.problem = "error";
      return;
    }
    if (!isCameras(list)) {
      this.problem = "error";
      return;
    }
    this.cameras = list;
    if (list.cameras.length === 0) {
      this.problem = "noCamera";
      return;
    }
    const chosen = this.chosen;
    if (chosen.length > 0 && chosen !== list.current && list.cameras.some((camera) => camera.id === chosen)) await this._restore(carlos, chosen);
    else this.chosen = list.current;
    await this._loadViewfinder(carlos);
  },

  /**
   * @param {Carlos} carlos
   * @param {string} chosen
   * @returns {Promise<void>}
   */
  async _restore(carlos, chosen) {
    try {
      const answer = await carlos.request("camera.select", [chosen]);
      if (isCameras(answer)) this.cameras = answer;
      else this.chosen = this.cameras.current;
    } catch {
      this.chosen = this.cameras.current;
    }
  },

  /**
   * The viewfinder's address, today the camera page the shell's loopback server serves.
   * @param {Carlos} carlos
   * @returns {Promise<void>}
   */
  async _loadViewfinder(carlos) {
    try {
      const url = await carlos.request("camera.viewfinder", []);
      if (typeof url === "string" && url.length > 0) {
        this.viewfinder = url;
        return;
      }
    } catch {
      this.problem = "error";
      return;
    }
    this.problem = "noCamera";
  },

  async shoot() {
    if (this.saving) return;
    this.saving = true;
    try {
      const carlos = await this.host();
      if (carlos === null) {
        this.problem = "noCamera";
        return;
      }
      const photo = await carlos.request("camera.take", []);
      if (!isPhoto(photo)) throw new Error("camera.take answered no photo");
      const thumbnail = thumbnailAfter({ preview: this.preview, path: this.lastPath }, photo);
      this.preview = thumbnail.preview;
      this.lastPath = thumbnail.path;
      this._toast("saved");
    } catch {
      this._toast("saveFailed");
    } finally {
      this.saving = false;
    }
  },

  async switchCamera() {
    if (this.switching || this.saving) return;
    const next = nextCamera(this.cameras);
    if (next === null) return;
    this.switching = true;
    try {
      const carlos = await this.host();
      if (carlos === null) return;
      const answer = await carlos.request("camera.select", [next.id]);
      if (isCameras(answer)) {
        this.cameras = answer;
        this.chosen = answer.current;
      }
    } catch {
      this._toast("switchFailed");
    } finally {
      this.switching = false;
    }
  },

  async openPhotos() {
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      if (this.lastPath.length > 0) await openPhoto(carlos, this.lastPath);
      else await carlos.request("apps.open", ["photos"]);
    } catch {
    }
  },

  /**
   * Stop the viewfinder while the app is not the one in front.
   * @param {boolean} paused
   */
  setPaused(paused) {
    this.paused = paused;
  },

  stop() {
    if (this._toastTimer !== null) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
    this.paused = true;
  },

  /** @param {string} key */
  _toast(key) {
    this.toastKey = key;
    if (this._toastTimer !== null) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toastTimer = null;
      this.toastKey = "";
    }, 2000);
  },
});

export default camera;
