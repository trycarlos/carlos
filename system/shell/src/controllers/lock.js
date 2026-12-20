/**
 * @file The lock as the page follows it: locked while the backend's `session` reading says the lock
 * client holds the screen, and until the reading first says otherwise. The page draws no lock; it
 * asks the backend to lock, and a route that carries no secret asks it to unlock with none.
 */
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
    return null;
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
