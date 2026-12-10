/**
 * @file The switcher controller.
 *
 * - `ordered`: the open apps, the one last in front first.
 * - `memory` and `appsMemory`: the machine's memory for the foot, and each open app's for its row.
 */
import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import system from "./system.js";
import windows from "./windows.js";
import { backend } from "../lib/backend/index.js";

/**
 * The app switcher's state: whether it is up and the open apps in the order they were last in
 * front. The cards themselves are the view's (attach/switcher.js), which sets `drive` when it connects.
 * @typedef {{ open: () => void, close: (options?: { to?: string | null, home?: boolean }) => Promise<void>, isOpen: () => boolean }} SwitcherDrive
 */

class Switcher extends Controller {
  shown = signal(false);
  /** @type {string[]} */
  recent = [];
  /** @type {SwitcherDrive | null} */
  drive = null;
  /** @type {(() => void) | null} */
  _layer = null;

  constructor() {
    super("switcher");
  }

  connected() {
    const tracked = effect(() => {
      const list = windows.list.value;
      const focused = windows.focused.value;
      const live = new Set(list.map((win) => win.id));
      this.recent = this.recent.filter((id) => live.has(id));
      for (const win of list) if (!this.recent.includes(win.id)) this.recent.unshift(win.id);
      if (focused !== null && !this.shown.value) this.recent = [focused, ...this.recent.filter((id) => id !== focused)];
    });
    this.$own(() => {
      tracked.dispose();
      this._layer?.();
    });
    return null;
  }

  ordered() {
    return [...this.recent];
  }

  open() {
    if (system.size.value !== "compact" || this.drive === null || this.drive.isOpen()) return;
    this.drive.open();
    this.shown.value = true;
    this._layer = navigation.layer({
      priority: LAYER.switcher,
      back: () => {
        if (!this.shown.value) return false;
        void this.close();
        return true;
      },
      home: () => void this.close({ home: true }),
    });
  }

  /**
   * The machine's memory as the backend reads it, for the switcher's foot; null when it can't say.
   * @returns {Promise<import("../../../contract.ts").MemoryEvent | null>}
   */
  memory() {
    return backend().call.memory().then((value) => value, () => null);
  }

  /**
   * What each open app's site holds in memory, for the switcher's rows; null when it can't say.
   * @returns {Promise<import("../../../contract.ts").ProcessMemoryReading | null>}
   */
  appsMemory() {
    return backend().call.memoryApps().then((value) => value, () => null);
  }

  /** @param {{ to?: string | null, home?: boolean }} [options] */
  async close(options) {
    this._layer?.();
    this._layer = null;
    this.shown.value = false;
    await this.drive?.close(options);
  }
}

export default new Switcher();
