import { Controller } from "@lightstart/light/controller/class";
import { computed, effect, signal } from "@lightstart/light/signals";
import device from "./device.js";
import lock from "./lock.js";
import navigation, { LAYER } from "./navigation.js";
import preferences from "./preferences.js";
import system from "./system.js";
import { backend } from "../lib/backend/index.js";
import { screenOffSecondsNow } from "../lib/power.js";

/** What counts as the person using the phone (carlos-root listens for them); a pointer moving counts only on a desktop. */
export const ACTIVITY = ["pointerdown", "keydown", "wheel", "pointermove"];

const MOVE_EVERY_MS = 1000;

/** How long the screen takes to fade to black before it goes off, in milliseconds. */
export const FADE_OFF_MS = 260;
/** How long the black takes to lift when the screen comes back on, in milliseconds. */
export const FADE_ON_MS = 200;
/** A fade whose screen never went off lifts after this, so a screen that stays on is never left black. @type {number} */
const FADE_GIVE_UP_MS = 1500;

/**
 * @typedef {{ screenOffSeconds: number, screenOffAuto: boolean }} ScreenSettings
 */

class Power extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  sheet = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  screenOn = signal(true);
  /**
   * The black over the screen as it goes off and comes back (carlos-screen-dim): "in" fades to it,
   * "out" lifts it, "" is none.
   * @type {import("@lightstart/light/signals").Signal<"" | "in" | "out">}
   */
  dim = signal(/** @type {"" | "in" | "out"} */ (""));
  stayAwake = computed(() => preferences.saved.value?.stayAwake === true);
  awake = computed(() => this.stayAwake.value && device.now("battery")?.charging === "yes");

  _screenOn = true;
  _screenOffSeconds = 60;
  _screenOffAuto = true;
  _askedOff = false;
  _held = false;
  /** @type {Set<string>} */
  _holds = new Set();
  /** @type {ReturnType<typeof setTimeout> | null} */
  _idle = null;
  /** @type {(() => void) | null} */
  _layer = null;
  /** The idle timer's fade, which a touch still cancels. @type {ReturnType<typeof setTimeout> | null} */
  _fading = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _dimTimer = null;
  /** @type {number} */
  _movedAt = 0;

  constructor() {
    super("power");
  }

  /**
   * The person did something. On a desktop a key, a click or the pointer moving also turns the
   * screen back on, as no power key will; a phone's screen comes on only by its power key, so a touch
   * in a pocket never wakes it.
   * @param {string} [kind] the event's type
   * @returns {void}
   */
  activity(kind = "") {
    const desktop = system.mode.value === "desktop";
    if (kind === "pointermove") {
      if (!desktop) return;
      const now = Date.now();
      if (now - this._movedAt < MOVE_EVERY_MS && this._screenOn) return;
      this._movedAt = now;
    }
    if (desktop && !this._screenOn) {
      this.wake();
      return;
    }
    this._cancelFade();
    this.rearm();
  }

  /** @returns {void} */
  powerKey() {
    void backend().log("info", "power key");
    this.press();
  }

  connected() {
    const listen = backend().on;
    this.$own(listen("screen", (on) => this._screen(on)));
    this.$own(listen("screenFading", () => this._fadeOut()));
    this.$own(listen("powerHold", () => {
      if (this._compact()) this.openSheet();
    }));
    this.$own(() => {
      if (this._fading !== null) clearTimeout(this._fading);
      if (this._dimTimer !== null) clearTimeout(this._dimTimer);
      if (this._idle !== null) clearTimeout(this._idle);
      this._layer?.();
    });
    const sized = effect(() => {
      void system.size.value;
      this.rearm();
    });
    this.$own(() => sized.dispose());
    const timing = effect(() => {
      void system.mode.value;
      void device.now("battery");
      void this.awake.value;
      this.rearm();
    });
    this.$own(() => timing.dispose());
    return this.load();
  }

  /** @returns {boolean} */
  _compact() {
    return system.size.value === "compact";
  }

  /**
   * @param {boolean} on
   * @returns {Promise<boolean>}
   */
  async _setScreen(on) {
    try {
      return (await backend().call.setScreen(on)) === true;
    } catch (error) {
      void backend().log("warn", "screen: " + String(error));
      return false;
    }
  }

  /**
   * The screen on or off; a backend that cannot turn it off (a page in a tab) leaves it on, so the
   * screen comes back from the fade rather than staying dark until a power key no tab has.
   * @param {boolean} on
   */
  async _touchScreen(on) {
    this._screenOn = on;
    this.screenOn.value = on;
    const went = await this._setScreen(on);
    if (!went && !on) {
      this._screenOn = true;
      this.screenOn.value = true;
      this._lift();
      this.rearm();
    }
    return went;
  }

  _sleep() {
    if (this._held) {
      this.rearm();
      return;
    }
    if (this._fading !== null) return;
    this._fadeOut();
    this._fading = setTimeout(() => {
      this._fading = null;
      this._off();
    }, FADE_OFF_MS);
  }

  _off() {
    this._askedOff = true;
    void this._touchScreen(false).then((went) => {
      if (!went) this._askedOff = false;
    });
  }

  press() {
    if (!this._compact()) return;
    if (this._screenOn) {
      this._askedOff = false;
      this._fadeOut();
      setTimeout(() => {
        lock.lock();
        void this._touchScreen(false);
      }, FADE_OFF_MS);
    } else void this._touchScreen(true);
  }

  /** The screen fades to black; it lifts again if the screen never goes off. @returns {void} */
  _fadeOut() {
    this.dim.value = "in";
    if (this._dimTimer !== null) clearTimeout(this._dimTimer);
    this._dimTimer = setTimeout(() => {
      this._dimTimer = null;
      if (this._screenOn && this.dim.value === "in") this._lift();
    }, FADE_GIVE_UP_MS);
  }

  /** The black fades away, the screen back on (or the fade given up). @returns {void} */
  _lift() {
    if (this.dim.value === "") return;
    this.dim.value = "out";
    if (this._dimTimer !== null) clearTimeout(this._dimTimer);
    this._dimTimer = setTimeout(() => {
      this._dimTimer = null;
      this.dim.value = "";
    }, FADE_ON_MS);
  }

  /** A touch during the idle timer's fade keeps the screen on. @returns {void} */
  _cancelFade() {
    if (this._fading === null) return;
    clearTimeout(this._fading);
    this._fading = null;
    this._lift();
  }

  wake() {
    if (this._screenOn) this.rearm();
    else void this._touchScreen(true).then(() => this.rearm());
  }

  /**
   * Keeps the screen on while something needs it (a call ringing or going on, an app's video), or
   * lets the idle timer turn it off again. Holds are counted by reason, so one ending leaves the
   * others' hold.
   * @param {boolean} on
   * @param {string} [reason]
   */
  hold(on, reason = "") {
    if (on) this._holds.add(reason);
    else this._holds.delete(reason);
    this._held = this._holds.size > 0;
    this.rearm();
  }

  rearm() {
    if (this._idle !== null) clearTimeout(this._idle);
    this._idle = null;
    if (this.awake.value) return;
    const seconds = screenOffSecondsNow({
      automatic: this._screenOffAuto,
      seconds: this._screenOffSeconds,
      mode: system.mode.value,
      battery: device.now("battery"),
    });
    if (this._screenOn && seconds > 0) this._idle = setTimeout(() => this._sleep(), seconds * 1000);
  }

  /** @param {boolean} on */
  setStayAwake(on) {
    return preferences.save({ stayAwake: on });
  }

  /** @param {unknown} value */
  _settings(value) {
    if (typeof value !== "object" || value === null) return;
    const settings = /** @type {Partial<ScreenSettings>} */ (value);
    if (typeof settings.screenOffSeconds === "number" && settings.screenOffSeconds >= 0) this._screenOffSeconds = settings.screenOffSeconds;
    if (typeof settings.screenOffAuto === "boolean") this._screenOffAuto = settings.screenOffAuto;
    this.rearm();
  }

  async load() {
    try {
      this._settings(await backend().call.screenSettings());
    } catch {}
  }

  /** @param {boolean} on */
  _screen(on) {
    this._screenOn = on;
    this.screenOn.value = on;
    if (!on) {
      const byIdle = this._askedOff;
      this._askedOff = false;
      if (!byIdle) lock.lock();
    } else {
      this._askedOff = false;
      this._lift();
      this.rearm();
    }
  }

  /** Lock, Sign out, Restart and Power off: the power key's hold on a phone, Start's power on a desktop. */
  openSheet() {
    if (this.sheet.value) return;
    this.sheet.value = true;
    this._layer?.();
    this._layer = navigation.layer({
      priority: LAYER.sheet,
      back: () => {
        if (!this.sheet.value) return false;
        this.closeSheet();
        return true;
      },
      home: () => this.closeSheet(),
    });
  }

  closeSheet() {
    if (!this.sheet.value) return;
    this.sheet.value = false;
    this._layer?.();
    this._layer = null;
  }

  async signOut() {
    this.closeSheet();
    try {
      await backend().call.leaveSession();
    } catch (error) {
      void backend().log("warn", "sign out: " + String(error));
    }
  }

  async restart() {
    this.closeSheet();
    try {
      await backend().call.restart();
    } catch (error) {
      void backend().log("warn", "restart: " + String(error));
    }
  }

  async powerOff() {
    this.closeSheet();
    try {
      await backend().call.powerOff();
    } catch (error) {
      void backend().log("warn", "power off: " + String(error));
    }
  }
}

export default new Power();
