import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import power from "./power.js";
import { backend } from "../lib/backend/index.js";

/** @import { CallAudio, CallInfo } from "../../../contract.ts" */

class Call extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<CallInfo | null>} */
  call = signal(/** @type {CallInfo | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<CallAudio>} */
  audio = signal(/** @type {CallAudio} */ ({ available: true, speaker: false, muted: false }));
  keypadOpen = signal(false);
  now = signal(Date.now());
  /** @type {ReturnType<typeof setInterval> | null} */
  ticker = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  hideTimer = null;

  constructor() {
    super("call");
  }

  connected() {
    this.$own(backend().on("call", (info) => this.handle(info)));
    this.$own(() => {
      this.stopTicker();
      this.clearHide();
    });
    void this.loadInitial();
    return null;
  }

  async loadInitial() {
    try {
      await backend().ready();
      const state = await backend().call.calls();
      if (state === null || typeof state !== "object") return;
      if (state.audio !== null && typeof state.audio === "object") this.audio.value = state.audio;
      if (state.current !== null && typeof state.current === "object" && state.current.state !== "ended") this.show(state.current);
    } catch {
    }
  }

  /** @param {CallInfo | null} info */
  handle(info) {
    if (info === null || typeof info !== "object") {
      const current = this.call.value;
      if (current === null) {
        this.hide();
        return;
      }
      this.show({ ...current, state: "ended" });
      return;
    }
    this.show(info);
  }

  /** @param {CallInfo} info */
  show(info) {
    this.clearHide();
    this.call.value = info;
    this.keypadOpen.value = false;
    if (info.state === "active" || info.state === "held") this.startTicker();
    else this.stopTicker();
    if (info.state === "ended") this.scheduleHide();
    power.hold(info.state !== "ended");
    if (info.state === "ringing" && info.direction === "in") power.wake();
    void this.loadAudio();
  }

  hide() {
    this.clearHide();
    this.stopTicker();
    this.call.value = null;
    this.keypadOpen.value = false;
    power.hold(false);
  }

  clearHide() {
    if (this.hideTimer !== null) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }

  scheduleHide() {
    this.clearHide();
    this.hideTimer = setTimeout(() => this.hide(), 1500);
  }

  startTicker() {
    this.stopTicker();
    this.now.value = Date.now();
    this.ticker = setInterval(() => {
      this.now.value = Date.now();
    }, 1000);
  }

  stopTicker() {
    if (this.ticker !== null) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  async loadAudio() {
    try {
      const state = await backend().call.calls();
      if (state !== null && typeof state === "object" && state.audio !== null && typeof state.audio === "object" && this.call.value !== null)
        this.audio.value = state.audio;

    } catch {
    }
  }

  /** @param {boolean} speaker @param {boolean} muted */
  setAudio(speaker, muted) {
    void Promise.resolve(backend().call.setCallAudio(speaker, muted)).then(
      (next) => {
        if (next !== null && typeof next === "object") this.audio.value = next;
      },
      () => {},
    );
  }

  /** @param {string} digits */
  sendTones(digits) {
    void Promise.resolve(backend().call.sendTones(digits)).catch((error) => backend().log("warn", "call: " + String(error)));
  }

  answer() {
    void Promise.resolve(backend().call.answer()).catch(() => {});
  }

  hangup() {
    void Promise.resolve(backend().call.hangup()).catch(() => {});
  }

  toggleKeypad() {
    this.keypadOpen.value = !this.keypadOpen.value;
  }
}

export default new Call();
