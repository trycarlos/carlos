import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import app from "../app.js";
import preferences from "./preferences.js";
import boot from "./boot.js";
import lock from "./lock.js";
import navigation, { LAYER } from "./navigation.js";
import person from "./person.js";
import { act } from "../lib/actions.js";
import photo from "../models/photo.js";
import { backend } from "../lib/backend/index.js";
import { languageFrom, shouldStart, STEP_COUNT } from "../lib/onboarding.js";
import language from "./language.js";

/** @import { PhotoThumb } from "../../../contract.ts" */

const PHOTO_LIMIT = 24;

class Onboarding extends Controller {
  /** Whether the steps are on screen. @type {import("@lightstart/light/signals").Signal<boolean>} */
  shown = signal(false);
  /** The step being shown, 0 to 3. @type {import("@lightstart/light/signals").Signal<number>} */
  step = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  name = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  picture = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  photoShown = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  photoLoading = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<PhotoThumb[]>} */
  photos = signal(/** @type {PhotoThumb[]} */ ([]));
  /** The last step is folding away. @type {import("@lightstart/light/signals").Signal<boolean>} */
  closing = signal(false);
  /** The browser's language, which the view hands in before the steps start. @type {import("@lightstart/light/signals").Signal<string>} */
  browserLanguage = signal("");

  /** @type {(() => void) | null} */
  _layer = null;
  _autoStarted = false;
  _freshApplied = false;
  _initialized = false;

  constructor() {
    super("onboarding");
  }

  connected() {
    const watch = effect(() => {
      const saved = preferences.saved.value;
      if (saved === null || this._autoStarted || boot.done.value !== true) return;
      const setup = app.args.string("setup");
      const forced = app.args.flag("onboarding");
      if (!shouldStart({ setup, onboarding: forced, onboarded: saved.onboarded })) return;
      this._autoStarted = true;
      void this.start();
    });
    this.$own(() => watch.dispose());
    this.$own(() => this._layer?.());
    return null;
  }

  /** @param {string} navigatorLanguage */
  preselectLanguage(navigatorLanguage) {
    this.browserLanguage.value = navigatorLanguage;
  }

  /** Run the steps again from the person who is there; a forced run starts from an empty person. @returns {Promise<void>} */
  async start() {
    if (!this._initialized) {
      this._initialized = true;
      await super.start();
      return;
    }
    if (this.shown.value) return;
    if (preferences.saved.value?.onboarded === false && languageFrom(this.browserLanguage.value) === "pt" && preferences.saved.value?.language !== "pt") {
      try {
        await language.set("pt");
      } catch {}
    }
    this.closing.value = false;
    this.step.value = 0;
    this.photoShown.value = false;
    this.photoLoading.value = false;
    this.photos.value = [];
    if (app.args.flag("onboarding") && app.args.string("setup") !== "skip" && !this._freshApplied) {
      this._freshApplied = true;
      try {
        await backend().call.setMe({ name: "", picture: null });
      } catch {}
    }
    await person.load();
    this.name.value = person.name.value;
    this.picture.value = person.picture.value;
    this.shown.value = true;
    this._putLayer();
  }

  /** @returns {Promise<void> | null} */
  disconnected() {
    this._initialized = false;
    this.shown.value = false;
    this.closing.value = false;
    this.photoShown.value = false;
    this._layer?.();
    this._layer = null;
    return null;
  }

  _putLayer() {
    this._layer?.();
    this._layer = navigation.layer({
      priority: LAYER.onboarding,
      back: () => {
        if (!this.shown.value) return false;
        this.backStep();
        return true;
      },
    });
  }

  backStep() {
    if (!this.shown.value || this.step.value <= 0) return;
    this.step.value = Math.max(0, this.step.value - 1);
  }

  nextStep() {
    if (!this.shown.value) return;
    if (this.step.value >= STEP_COUNT - 1) {
      void this.finish();
      return;
    }
    this.step.value = this.step.value + 1;
  }

  /** @returns {Promise<void>} */
  async savePerson() {
    try {
      await person.save(this.name.value, this.picture.value);
    } catch (error) {
      void backend().log("warn", "could not save the person: " + String(error));
    }
  }

  /** @param {string | null} picture */
  choosePicture(picture) {
    this.picture.value = picture;
  }

  /** @param {string} data */
  pickPhoto(data) {
    this.picture.value = data;
    this.photoShown.value = false;
    this.step.value = 1;
  }

  /** @returns {Promise<void>} */
  async openPhotos() {
    this.photoShown.value = true;
    this.photoLoading.value = true;
    this.photos.value = [];
    try {
      await act("photos.scan", null);
      const rows = await photo.getAll({ order: [{ field: "takenAt", direction: "desc" }], limit: PHOTO_LIMIT });
      const names = rows.map((row) => row.name).filter((name) => name.length > 0);
      if (names.length === 0) return;
      const thumbs = await backend().call.photoThumbs(names);
      if (this.photoShown.value) this.photos.value = Array.isArray(thumbs) ? thumbs.filter((thumb) => typeof thumb.data === "string") : [];
    } catch {
      this.photos.value = [];
    } finally {
      this.photoLoading.value = false;
    }
  }

  closePhotos() {
    this.photoShown.value = false;
    this.photoLoading.value = false;
  }

  async finish() {
    if (this.closing.value || !this.shown.value) return;
    this.closing.value = true;
  }

  /** @returns {Promise<void>} */
  async complete() {
    await this.savePerson();
    try {
      await preferences.save({ onboarded: true });
    } catch {}
    this.shown.value = false;
    this.closing.value = false;
    this.photoShown.value = false;
    this._layer?.();
    this._layer = null;
    lock.unlock();
  }
}

export default new Onboarding();
