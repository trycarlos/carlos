/**
 * @file The device: what the system reports, each reading owned by the backend (the demo's worker
 * in a tab) and mirrored here (`@carlos/models/device.ts`): the battery, the modem, the network, the
 * Wi-Fi radio, mobile data, airplane mode, the volume, the brightness and the privacy choices, each
 * with its last read's error. The backend reads the battery, the modem and the network again on its
 * own; `refresh` asks for the others again, and a change is one of the device's actions, after
 * which the reading holds the new state. The status bar's shapes are computed from them
 * (lib/device.js). `native` says whether the page runs on the phone's own backend; `tap()` is a
 * navigation button's short vibration there. Once at the start it tells the backend the page shows
 * and on what system (the journal's "shown").
 */
import { Controller } from "@lightstart/light/controller/class";
import { worker } from "@lightstart/app/web/worker";
import { computed, signal } from "@lightstart/light/signals";
import { READING_NAMES, readingSignal } from "@carlos/models/device.ts";
import { act } from "../lib/actions.js";
import { backend, isNative } from "../lib/backend/index.js";
import { batteryShown, cellShown, wifiUp } from "../lib/device.js";
import { shownLine } from "../lib/settings.js";

/** @import { DeviceReadings, Reading, ReadingName } from "@carlos/models/device.ts" */
/** @import { Signal } from "@lightstart/light/signals" */
/** @typedef {{ [K in ReadingName]: Signal<Reading<DeviceReadings[K]>> }} Readings */

/** Each reading as a signal the backend's frames set, null until the first one comes. @returns {Readings} */
const mirrored = () => {
  /** @type {Record<string, Signal<Reading<unknown>>>} */
  const readings = {};
  for (const name of READING_NAMES) {
    const reading = signal(/** @type {Reading<unknown>} */ ({ value: null, error: "" }));
    worker.mirror(readingSignal(name), reading, { owner: false });
    readings[name] = reading;
  }
  return /** @type {Readings} */ (/** @type {unknown} */ (readings));
};

class Device extends Controller {
  readings = mirrored();

  /** @type {boolean} */
  native = isNative();
  battery = computed(() => batteryShown(this.readings.battery.value.value ?? undefined));
  cell = computed(() => cellShown(this.readings.modem.value.value ?? undefined));
  wifi = computed(() => wifiUp(this.readings.network.value.value ?? undefined));
  online = computed(() => this.readings.network.value.value?.online === true);

  constructor() {
    super("device");
  }

  connected() {
    void this.announce();
    return null;
  }

  /**
   * A reading's value now, null until the backend's first.
   * @template {ReadingName} K
   * @param {K} name
   * @returns {DeviceReadings[K] | null}
   */
  now(name) {
    return this.readings[name].value.value;
  }

  /**
   * Read these readings again (every one when none is named); the backend answers once they hold
   * what it read.
   * @param {ReadingName[]} names
   * @returns {Promise<void>}
   */
  async refresh(...names) {
    await act("device.refresh", { readings: names });
  }

  async announce() {
    try {
      const info = await backend().call.systemInfo();
      await backend().emit("shown", shownLine(info));
    } catch {}
  }

  /** @returns {void} */
  tap() {
    if (isNative()) void Promise.resolve(backend().call.haptic()).catch(() => false);
  }

  /**
   * A named haptic effect through the same feedbackd path as the navigation bar's tap.
   * @param {"tap" | "drop" | "win"} effect
   * @returns {Promise<boolean>}
   */
  async vibrate(effect) {
    try {
      return (await backend().call.vibrate(effect)) === true;
    } catch {
      return false;
    }
  }
}

export default new Device();
