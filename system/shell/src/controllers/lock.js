/** Restart the page after unlock if the lock interrupted startup. */
import { Controller } from "@lightstart/light/controller/class";
import { computed, effect } from "@lightstart/light/signals";
import app from "../app.js";
import device from "./device.js";
import { backend } from "../lib/backend/index.js";

class Lock extends Controller {
  locked = computed(() => {
    const reading = device.readings.session.value;
    return reading.error !== "" || reading.value === null || reading.value.locked;
  });

  /** @type {boolean | null} */
  _ranUnlocked = null;

  _lockedInStart = false;

  constructor() {
    super("lock");
  }

  async _unlockAfterBoot() {
    const { default: boot } = await import("./boot.js");
    const waiting = effect(() => {
      if (!boot.done.value) return;
      const timer = setTimeout(() => void this.unlock(), 1400);
      this.$own(() => clearTimeout(timer));
    });
    this.$own(() => waiting.dispose());
  }

  connected() {
    if (app.args.string("unlock") === "auto") void this._unlockAfterBoot();
    this._ranUnlocked = null;
    this._lockedInStart = false;
    let wasLocked = this.locked.peek();
    const following = effect(() => {
      const locked = this.locked.value;
      if (this._ranUnlocked === null && device.readings.session.value.value?.locked === true) this._lockedInStart = true;
      if (wasLocked && !locked && this._ranUnlocked === false) this._restart();
      wasLocked = locked;
    });
    this.$own(() => following.dispose());
    return null;
  }

  /** @returns {boolean} */
  finishStart() {
    const locked = this.locked.peek();
    this._ranUnlocked = !locked && !this._lockedInStart;
    if (!locked && !this._ranUnlocked) this._restart();
    return this._ranUnlocked;
  }

  /** @returns {void} */
  restartAtUnlock() {
    this._ranUnlocked = false;
  }

  _restart() {
    this._ranUnlocked = null;
    const timer = setTimeout(() => void app.restart(), 0);
    this.$own(() => clearTimeout(timer));
  }

  /** @returns {void} */
  lock() {
    void backend()
      .call.lock()
      .catch(() => {});
  }

  /** @returns {Promise<void>} */
  async unlock() {
    if (!this.locked.peek()) return;
    const answer = await backend().call.unlock("");
    if (answer.ok) await this._opened();
  }

  /** @returns {Promise<void>} settles once the reading says unlocked */
  _opened() {
    return new Promise((resolve) => {
      /** @type {{ dispose(): void } | null} */
      let stop = null;
      let finished = false;
      stop = effect(() => {
        if (this.locked.value || finished) return;
        finished = true;
        queueMicrotask(() => stop?.dispose());
        resolve();
      });
    });
  }
}

export default new Lock();
