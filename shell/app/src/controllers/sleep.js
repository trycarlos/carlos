/**
 * @file When memory is short, the shell puts installed apps' windows to sleep, least recently used
 * first, until the backend says the level is back to "ok". On "critical" every window that may
 * sleep goes at once. The person can also ask for the same on every window they leave (Settings ›
 * Developer options, "Put apps to sleep at once") to see an app come back as it was. Never the one
 * in front.
 */
import { Controller } from "@lightstart/light/controller/class";
import { effect } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { leastRecent, sleepable } from "../lib/sleep.js";
import preferences from "./preferences.js";
import windows from "./windows.js";

/** @import { MemoryEvent } from "../../../contract.ts" */

/** How long between one window going and the next while memory is still short. */
const STEP_MS = 3000;

class Sleep extends Controller {
  /** @type {ReturnType<typeof setTimeout> | null} */
  _timer = null;

  constructor() {
    super("sleep");
  }

  connected() {
    this.$own(backend().on("memory", (event) => this.memory(event)));
    let front = windows.front.peek();
    const leaving = effect(() => {
      const now = windows.front.value;
      const atOnce = preferences.saved.value?.sleepAtOnce === true;
      if (now === front) return;
      const left = front;
      front = now;
      if (!atOnce || left === null) return;
      const win = windows.list.peek().find((entry) => entry.id === left);
      if (win === undefined || win.asleep === true) return;
      if (this._sleep(win.id)) this._log(win.id, "at once");
    });
    this.$own(() => leaving.dispose());
    this.$own(() => this._stop());
    return null;
  }

  /** @param {MemoryEvent} event */
  memory(event) {
    if (event.level === "ok") {
      this._stop();
      return;
    }
    if (event.level === "critical") {
      this._stop();
      for (const win of sleepable(windows.list.peek(), windows.front.peek())) if (this._sleep(win.id)) this._log(win.id, event.level, event.availableMiB);
      return;
    }
    this._step(event.level, event.availableMiB);
  }

  /**
   * Puts the least recently used window that may sleep to rest, then asks again in a moment while
   * the level is still not "ok".
   * @param {string} level
   * @param {number} availableMiB
   */
  _step(level, availableMiB) {
    const oldest = leastRecent(sleepable(windows.list.peek(), windows.front.peek()), windows.workspace.peek());
    if (oldest === null) return;
    if (this._sleep(oldest.id)) this._log(oldest.id, level, availableMiB);
    if (sleepable(windows.list.peek(), windows.front.peek()).length > 0) this._later();
  }

  _later() {
    if (this._timer !== null) return;
    this._timer = setTimeout(() => {
      this._timer = null;
      void this._again();
    }, STEP_MS);
  }

  async _again() {
    /** @type {MemoryEvent} */
    let event;
    try {
      event = await backend().call.memory();
    } catch {
      return;
    }
    if (event.level === "ok") return;
    if (event.level === "critical") {
      this.memory(event);
      return;
    }
    this._step(event.level, event.availableMiB);
  }

  _stop() {
    if (this._timer !== null) clearTimeout(this._timer);
    this._timer = null;
  }

  /** @param {string} id @returns {boolean} */
  _sleep(id) {
    return windows.sleep(id);
  }

  /**
   * @param {string} id
   * @param {string} level
   * @param {number} [availableMiB]
   */
  _log(id, level, availableMiB) {
    const text = availableMiB === undefined ? "sleep: " + id + " (" + level + ")" : "sleep: " + id + " (" + level + ", " + String(Math.round(availableMiB)) + " MiB)";
    void Promise.resolve(backend().log("info", text)).catch(() => {});
  }
}

export default new Sleep();
