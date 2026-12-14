/**
 * @file The system's Bluetooth as the shell page sees it (docs/bluetooth.md): the state BlueZ
 * keeps, pushed on every change, the pairing question the agent asks, and the actions that change
 * it. The pure parts stay here so Settings, Quick settings and the status bar read one picture;
 * the views only draw it.
 */
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import alerts from "./alerts.js";

/** @import { BluetoothAppDevice, BluetoothAppFound, BluetoothAsk, BluetoothDevice, BluetoothResult, BluetoothState, BluetoothStateResult } from "../../../contract.ts" */
/** @import { Signal } from "@lightstart/light/signals" */

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/**
 * Whether a value is a Bluetooth state the page can draw.
 * @param {unknown} value
 * @returns {value is BluetoothState}
 */
const isState = (value) =>
  typeof value === "object" && value !== null && Array.isArray(/** @type {Record<string, unknown>} */ (value)["devices"]);

/**
 * Whether a value is a pairing question the sheet can answer.
 * @param {unknown} value
 * @returns {value is BluetoothAsk}
 */
const isAsk = (value) =>
  typeof value === "object" && value !== null && typeof (/** @type {Record<string, unknown>} */ (value))["askId"] === "string";

/**
 * One app picker's request: the app asking, what it asked for, and how to answer it.
 * @typedef {{
 *   app: string,
 *   appName: string,
 *   services: string[],
 *   name?: string,
 *   namePrefix?: string,
 *   all: boolean,
 *   resolve: (device: { id: string, name: string } | null) => void,
 * }} AppPick
 */

class Bluetooth extends Controller {
  /** The system's picture: null until the backend's first answer. @type {Signal<BluetoothState | null>} */
  state = signal(/** @type {BluetoothState | null} */ (null));
  /** The pairing question to answer, or null. @type {Signal<BluetoothAsk | null>} */
  ask = signal(/** @type {BluetoothAsk | null} */ (null));
  /** The app's picker request on screen, or null. @type {Signal<{ app: string, appName: string } | null>} */
  appPick = signal(/** @type {{ app: string, appName: string } | null} */ (null));
  /** The devices the app picker's scan has found, strongest first. @type {Signal<BluetoothAppFound[]>} */
  appFound = signal(/** @type {BluetoothAppFound[]} */ ([]));
  /** Whether the app picker's scan is running. */
  appScanning = signal(false);
  /** Why the app picker's scan failed, in plain words. */
  appError = signal("");
  /** The devices each app may use, by app id, for Settings. @type {Signal<Record<string, BluetoothAppDevice[]>>} */
  appDevices = signal(/** @type {Record<string, BluetoothAppDevice[]>} */ ({}));
  /** @type {AppPick | null} */
  _appPick = null;
  /** @type {AppPick[]} */
  _appQueue = [];
  /** Why the last change failed, in plain words, shown where it was taken. */
  error = signal("");
  /** Why the pairing sheet's answer failed, in plain words. */
  askError = signal("");
  /** Whether Add a device is open (and the scan runs while it is). */
  adding = signal(false);
  /** Whether the unnamed devices under Nearby are shown. */
  unnamedOpen = signal(false);
  /** Whether a change is under way. */
  busy = signal(false);
  /** The device whose pairing or connection is under way, "" for none. */
  busyDevice = signal("");
  /** Whether the pairing call is waiting on the agent's question. */
  pairing = signal(false);
  /** The paired device whose actions are open, "" for none. */
  selected = signal("");
  /** Whether forgetting the selected device is being confirmed. */
  confirmingForget = signal(false);

  constructor() {
    super("bluetooth");
  }

  connected() {
    this.$own(backend().on("bluetoothState", (value) => this._receive(value)));
    this.$own(backend().on("bluetoothAsk", (value) => this._question(value)));
    this.$own(backend().on("bluetoothAppFound", (value) => this._foundForApp(value)));
    void this.load();
    return null;
  }

  /** Read the state again. @returns {Promise<void>} */
  async load() {
    try {
      const state = await backend().call.bluetoothState();
      if (isState(state)) this.state.value = state;
    } catch (error) {
      this._failed(messageOf(error));
    }
  }

  /** The devices BlueZ knows, paired or found while scanning. @returns {BluetoothDevice[]} */
  devices() {
    return this.state.value?.devices ?? [];
  }

  /**
   * Read the devices some apps may use into `appDevices`, for Settings; a failed app answers no
   * devices. The other apps' lists stay.
   * @param {string[]} appIds
   * @returns {Promise<void>}
   */
  async loadAppDevices(appIds) {
    /** @type {Record<string, BluetoothAppDevice[]>} */
    const read = {};
    await Promise.all(appIds.map(async (id) => {
      try {
        const list = await backend().call.bluetoothAppDevices(id);
        read[id] = Array.isArray(list) ? list : [];
      } catch {
        read[id] = [];
      }
    }));
    // Peeked, not read: Settings calls this from an effect, which must not follow the list it sets.
    this.appDevices.value = { ...this.appDevices.peek(), ...read };
  }

  /**
   * Take a device back from an app (Settings); the app picks it again to get it back.
   * @param {string} app
   * @param {string} device
   * @returns {Promise<boolean>}
   */
  async removeAppDevice(app, device) {
    try {
      const ok = await backend().call.bluetoothAppForget(app, device).catch(() => false);
      await this.loadAppDevices([app]);
      return ok;
    } catch (error) {
      return this._failed(messageOf(error), "bluetooth.errors.change");
    }
  }

  /** The paired devices, connected or not. @returns {BluetoothDevice[]} */
  paired() {
    return this.devices().filter((device) => device.paired);
  }

  /** The devices found while Add a device is open, not yet paired. @returns {BluetoothDevice[]} */
  found() {
    return this.devices().filter((device) => !device.paired);
  }

  /** The paired device whose actions are open, or null. @returns {BluetoothDevice | null} */
  selectedDevice() {
    return this.paired().find((device) => device.id === this.selected.value) ?? null;
  }

  /** Whether the system's Bluetooth is available at all. @returns {boolean} */
  available() {
    return this.state.value?.available === true;
  }

  /** Whether any device is connected. @returns {boolean} */
  anyConnected() {
    return this.devices().some((device) => device.connected);
  }

  /** @param {unknown} value */
  _receive(value) {
    if (!isState(value)) return;
    this.state.value = value;
  }

  /** @param {unknown} value */
  _question(value) {
    if (!isAsk(value)) return;
    this.askError.value = "";
    this.ask.value = value;
  }

  /** @param {unknown} value */
  _foundForApp(value) {
    if (this._appPick === null || !Array.isArray(value)) return;
    this.appFound.value = this._visibleForApp(value);
  }

  /**
   * The devices a scan found, kept only while they match the app's filter and sorted strongest
   * first.
   * @param {unknown[]} list
   * @returns {BluetoothAppFound[]}
   */
  _visibleForApp(list) {
    const entry = this._appPick;
    if (entry === null) return [];
    /** @type {BluetoothAppFound[]} */
    const found = [];
    for (const item of list) {
      if (typeof item !== "object" || item === null) continue;
      const device = /** @type {BluetoothAppFound} */ (item);
      if (typeof device.id !== "string") continue;
      const name = typeof device.name === "string" ? device.name : "";
      if (typeof entry.name === "string" && name !== entry.name) continue;
      if (typeof entry.namePrefix === "string" && !name.startsWith(entry.namePrefix)) continue;
      if (name.length === 0 && entry.all !== true && entry.services.length === 0) continue;
      found.push({ ...device, name });
    }
    // Named devices first, as Add a device lists them, then each group strongest first.
    found.sort((a, b) => Number(b.name.length > 0) - Number(a.name.length > 0) || (Number(b.rssi) || 0) - (Number(a.rssi) || 0));
    return found;
  }

  /**
   * Show the picker for an app and resolve the device the person picks, or null when they cancel.
   * One request is on screen at a time; later ones wait their turn.
   * @param {string} app
   * @param {string} appName
   * @param {{ services: string[], name?: string, namePrefix?: string, all: boolean }} filter
   * @returns {Promise<{ id: string, name: string } | null>}
   */
  pickForApp(app, appName, filter) {
    return new Promise((resolve) => {
      const request = { app, appName, services: filter.services, name: filter.name, namePrefix: filter.namePrefix, all: filter.all === true, resolve };
      if (this._appPick === null) this._startAppPick(request);
      else this._appQueue.push(request);
    });
  }

  /** @param {AppPick} entry */
  _startAppPick(entry) {
    this._appPick = entry;
    this.appPick.value = { app: entry.app, appName: entry.appName };
    this.appFound.value = [];
    this.appError.value = "";
    this._scanForApp();
  }

  _scanForApp() {
    const entry = this._appPick;
    if (entry === null) return;
    this.appScanning.value = true;
    this.appFound.value = [];
    this.appError.value = "";
    backend().call.bluetoothAppScan(entry.services, 20).then((found) => {
      if (this._appPick !== entry) return;
      this.appScanning.value = false;
      this.appFound.value = this._visibleForApp(Array.isArray(found) ? found : []);
    }).catch((error) => {
      if (this._appPick !== entry) return;
      this.appScanning.value = false;
      this.appError.value = messageOf(error);
    });
  }

  /** Look again for devices nearby. */
  scanAppAgain() {
    this._scanForApp();
  }

  /** Pick one device for the asking app. @param {string} id */
  pickApp(id) {
    const entry = this._appPick;
    if (entry === null) return;
    const device = this.appFound.value.find((found) => found.id === id);
    if (device === undefined) return;
    this._finishAppPick(entry, { id: device.id, name: device.name });
  }

  /** Close the picker without a device. */
  cancelAppPick() {
    const entry = this._appPick;
    if (entry === null) return;
    this._finishAppPick(entry, null);
  }

  /** @param {AppPick} entry @param {{ id: string, name: string } | null} answer */
  _finishAppPick(entry, answer) {
    if (this._appPick === entry) {
      this._appPick = null;
      this.appPick.value = null;
      this.appScanning.value = false;
      this.appFound.value = [];
      this.appError.value = "";
      try {
        backend().call.bluetoothAppScanStop();
      } catch {}
      const next = this._appQueue.shift();
      if (next !== undefined) this._startAppPick(next);
    }
    entry.resolve(answer);
  }

  /**
   * Keep a failure in plain words and, for an action, raise the alert instead.
   * @param {string} reason
   * @param {string | null} [lead] the locale key of the alert's lead sentence, null to stay inline
   * @returns {false}
   */
  _failed(reason, lead = null) {
    if (lead === null) this.error.value = reason;
    else {
      this.error.value = "";
      alerts.show(t(lead, { reason }), { tone: "error" });
    }
    return false;
  }

  /**
   * @param {unknown} result
   * @param {string | null} [lead]
   * @returns {boolean}
   */
  _apply(result, lead = "bluetooth.errors.change") {
    if (typeof result !== "object" || result === null) return true;
    const answer = /** @type {BluetoothResult & Partial<BluetoothStateResult>} */ (result);
    if (answer.state !== undefined && isState(answer.state)) this.state.value = answer.state;
    if (answer.ok === false) {
      const reason = typeof answer.reason === "string" && answer.reason.length > 0 ? answer.reason : t("bluetooth.errors.failed");
      return this._failed(reason, lead);
    }
    return true;
  }

  /**
   * Run one change, once at a time, keeping its failure in plain words.
   * @param {() => Promise<BluetoothResult | BluetoothStateResult>} call
   * @param {string} [lead]
   * @param {string} [device] the device whose icon turns while the change runs
   * @returns {Promise<boolean>}
   */
  async _change(call, lead = "bluetooth.errors.change", device = "") {
    if (this.busy.value) return false;
    this.busy.value = true;
    if (device.length > 0) this.busyDevice.value = device;
    this.error.value = "";
    try {
      return this._apply(await call(), lead);
    } catch (error) {
      return this._failed(messageOf(error), lead);
    } finally {
      this.busy.value = false;
      if (device.length > 0) this.busyDevice.value = "";
    }
  }

  /** @param {boolean} on @returns {Promise<boolean>} */
  setPowered(on) {
    return this._change(() => backend().call.bluetoothSetPowered(on), "bluetooth.errors.power");
  }

  /** @param {string} name @returns {Promise<boolean>} */
  setName(name) {
    const value = name.trim();
    if (value.length === 0 || value === this.state.value?.name) return Promise.resolve(true);
    return this._change(() => backend().call.bluetoothSetName(value));
  }

  /** Open Add a device and start the scan. @returns {Promise<boolean>} */
  openAdd() {
    this.adding.value = true;
    this.unnamedOpen.value = false;
    return this._change(() => backend().call.bluetoothScan(true));
  }

  /** Show or hide the unnamed devices under Nearby. */
  toggleUnnamed() {
    this.unnamedOpen.value = !this.unnamedOpen.value;
  }

  /** Leave Add a device and stop the scan. @returns {Promise<boolean>} */
  closeAdd() {
    this.adding.value = false;
    this.unnamedOpen.value = false;
    return this._change(() => backend().call.bluetoothScan(false));
  }

  /** Stop the scan quietly when the page closes. @returns {Promise<void>} */
  async leave() {
    this.adding.value = false;
    this.unnamedOpen.value = false;
    this.selected.value = "";
    this.confirmingForget.value = false;
    this._appPick = null;
    this._appQueue = [];
    this.appPick.value = null;
    this.appScanning.value = false;
    this.appFound.value = [];
    if (this.state.value?.scanning !== true) return;
    try {
      const result = await backend().call.bluetoothScan(false);
      this._apply(result, null);
    } catch {}
  }

  /** Pair a device found while scanning; the agent's question opens the sheet. @param {string} id @returns {Promise<boolean>} */
  async pair(id) {
    if (this.pairing.value) return false;
    this.pairing.value = true;
    this.busyDevice.value = id;
    this.error.value = "";
    try {
      return this._apply(await backend().call.bluetoothPair(id), "bluetooth.errors.pair");
    } catch (error) {
      return this._failed(messageOf(error), "bluetooth.errors.pair");
    } finally {
      this.pairing.value = false;
      if (this.busyDevice.value === id) this.busyDevice.value = "";
    }
  }

  /** @param {string} id */
  openDevice(id) {
    this.selected.value = id;
    this.confirmingForget.value = false;
    this.error.value = "";
  }

  closeDevice() {
    this.selected.value = "";
    this.confirmingForget.value = false;
  }

  /** Connect the paired device whose actions are open. @returns {Promise<boolean>} */
  connectSelected() {
    const id = this.selected.value;
    if (id.length === 0) return Promise.resolve(false);
    return this._change(() => backend().call.bluetoothConnect(id), "bluetooth.errors.connect", id);
  }

  /** Disconnect the paired device whose actions are open. @returns {Promise<boolean>} */
  disconnectSelected() {
    const id = this.selected.value;
    if (id.length === 0) return Promise.resolve(false);
    return this._change(() => backend().call.bluetoothDisconnect(id), "bluetooth.errors.disconnect", id);
  }

  askForget() {
    this.confirmingForget.value = true;
  }

  cancelForget() {
    this.confirmingForget.value = false;
  }

  /** Forget the selected device after the confirmation. @returns {Promise<boolean>} */
  async forgetSelected() {
    const id = this.selected.value;
    if (id.length === 0) return false;
    const ok = await this._change(() => backend().call.bluetoothForget(id), "bluetooth.errors.forget");
    if (ok) this.closeDevice();
    return ok;
  }

  /**
   * Answer the pairing question; a missing PIN is empty.
   * @param {boolean} accept
   * @param {string} [pin]
   * @returns {Promise<void>}
   */
  async answer(accept, pin) {
    const ask = this.ask.value;
    if (ask === null) return;
    this.askError.value = "";
    try {
      await backend().call.bluetoothAnswer(ask.askId, accept, pin);
      if (this.ask.value?.askId === ask.askId) this.ask.value = null;
    } catch (error) {
      this.askError.value = messageOf(error);
    }
  }

  /** Closing the sheet answers no. @returns {Promise<void>} */
  closeAsk() {
    return this.answer(false);
  }
}

export default new Bluetooth();
