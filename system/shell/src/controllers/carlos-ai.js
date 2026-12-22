/**
 * @file Settings › AI: whether Carlos is on, what may run behind the lock, and the pairing flow that
 * gives the phone a computer of its own to ask. The keys and the pairing record are the page's
 * (lib/carlos-keys.js); this holds only what the page shows while the person pairs.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { pairWithHost, pairWithLink } from "@carlos/ai/pairing";
import { parsePairLink } from "@carlos/pair";
import carlos from "./carlos.js";
import { forgetPairingRecord, pairedComputers, phoneKey, savePairing } from "../lib/carlos-keys.js";
import { backend, isNative } from "../lib/backend/index.js";
import { relayFetch } from "../lib/carlos-relay.js";
import { startScan } from "../lib/carlos-scan.js";
import { NOTIFY_FINISHED_KEY } from "../lib/computer-sessions.js";
import { registerEndpoints } from "../lib/host-routes.js";

/** @import { ScanCall } from "../lib/carlos-scan.js" */
/** @import { PairWithLinkOptions, PairedHost } from "@carlos/ai/pairing" */
/** @import { PairingRecord } from "../lib/carlos-keys.js" */

/** @typedef {"choose" | "working" | "code" | "paired" | "error"} PairStep */
/** @typedef {"scan" | "paste" | "address"} PairMethod */
/** @typedef {"off" | "alarms" | "voice"} BehindLock */
/** @typedef {{ call?: ScanCall, pairWithLink?: (options: PairWithLinkOptions) => Promise<PairedHost> }} Options */

/** @param {string} key @returns {string} */
const stored = (key) => {
  try {
    return globalThis.localStorage?.getItem(key) ?? "";
  } catch {
    return "";
  }
};

/** @param {string} key @param {string} value @returns {void} */
const store = (key, value) => {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {}
};

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

class CarlosAi extends Controller {
  /** Whether Carlos answers at all: off until the person turns him on in Settings › AI. @type {import("@lightstart/light/signals").Signal<boolean>} */
  enabled = signal(stored("carlos.enabled") === "on");
  /** What may run behind the lock. @type {import("@lightstart/light/signals").Signal<BehindLock>} */
  behindLock = signal(/** @type {BehindLock} */ (stored("carlos.behindLock") === "voice" ? "voice" : stored("carlos.behindLock") === "off" ? "off" : "alarms"));
  /** Whether the shell notifies when a lightcode turn finishes. @type {import("@lightstart/light/signals").Signal<boolean>} */
  notifyFinished = signal(stored(NOTIFY_FINISHED_KEY) === "on");
  /** Bumped when a computer is paired or forgotten, so the sessions poller and other controllers follow. @type {import("@lightstart/light/signals").Signal<number>} */
  pairingsVersion = signal(0);

  /** Whether the pairing flow is open. @type {import("@lightstart/light/signals").Signal<boolean>} */
  pairingOpen = signal(false);
  /** Where the pairing flow is. @type {import("@lightstart/light/signals").Signal<PairStep>} */
  pairStep = signal(/** @type {PairStep} */ ("choose"));
  /** Which way the person is pairing. @type {import("@lightstart/light/signals").Signal<PairMethod>} */
  pairMethod = signal(/** @type {PairMethod} */ ("paste"));
  /** Whether this backend has a camera to scan with. @type {import("@lightstart/light/signals").Signal<boolean>} */
  canScan = signal(isNative());
  pairAddress = signal("");
  /** The link the host printed, for the paste field. @type {import("@lightstart/light/signals").Signal<string>} */
  pairLink = signal("");
  /** The latest frame's data URL, for the viewfinder. @type {import("@lightstart/light/signals").Signal<string>} */
  pairPreview = signal("");
  /** The host's name from the link, for "Pairing with …". @type {import("@lightstart/light/signals").Signal<string>} */
  pairHostName = signal("");
  pairCode = signal("");
  pairError = signal("");
  pairBusy = signal(false);
  pairedHostName = signal("");
  /** Every paired computer, for Settings › AI's list. @type {import("@lightstart/light/signals").Signal<PairingRecord[]>} */
  computers = signal(/** @type {PairingRecord[]} */ ([]));

  /** @type {AbortController | null} */
  _abort = null;
  /** @type {AbortController | null} */
  _scanAbort = null;
  /** @type {ScanCall | null} */
  _call = null;
  /** @type {((options: PairWithLinkOptions) => Promise<PairedHost>) | null} */
  _pairWithLinkFn = null;

  constructor() {
    super("carlos-ai");
  }

  /**
   * Replace how the flow scans and pairs by a link, for a test.
   * @param {Options} [options]
   * @returns {this}
   */
  use({ call, pairWithLink: linkPairing } = {}) {
    if (call !== undefined) {
      this._call = call;
      this.canScan.value = true;
    }
    if (linkPairing !== undefined) this._pairWithLinkFn = linkPairing;
    return this;
  }

  connected() {
    void this.refreshComputers();
    return null;
  }

  /** Read the paired computers again for the Settings list. @returns {Promise<void>} */
  async refreshComputers() {
    try {
      this.computers.value = await pairedComputers();
    } catch {
      this.computers.value = [];
    }
    void registerEndpoints(this.computers.value);
  }

  /** Forget one paired computer and refresh the list and Carlos's active pairing. @param {string} id @returns {Promise<void>} */
  async forgetComputer(id) {
    await forgetPairingRecord(id);
    await carlos.refreshPairing();
    await this.refreshComputers();
    this.pairingsVersion.value += 1;
  }

  /** @param {boolean} on @returns {void} */
  setEnabled(on) {
    this.enabled.value = on;
    store("carlos.enabled", on ? "on" : "off");
  }

  /** @param {boolean} on @returns {void} */
  setNotifyFinished(on) {
    this.notifyFinished.value = on;
    store(NOTIFY_FINISHED_KEY, on ? "on" : "off");
  }

  /** @param {string} value @returns {void} */
  setBehindLock(value) {
    const choice = value === "voice" ? "voice" : value === "off" ? "off" : "alarms";
    this.behindLock.value = choice;
    store("carlos.behindLock", choice);
  }

  openPairing() {
    this.stopPairing();
    this.pairAddress.value = "";
    this.pairLink.value = "";
    this.pairPreview.value = "";
    this.pairHostName.value = "";
    this.pairCode.value = "";
    this.pairError.value = "";
    this.pairedHostName.value = "";
    this.pairStep.value = "choose";
    this.pairMethod.value = isNative() ? "scan" : "paste";
    this.pairingOpen.value = true;
    if (this.pairMethod.value === "scan") this._startScan();
  }

  closePairing() {
    this.stopPairing();
    this.pairingOpen.value = false;
  }

  stopPairing() {
    this._closeScan();
    const abort = this._abort;
    this._abort = null;
    abort?.abort();
    this.pairBusy.value = false;
  }

  /** @returns {void} */
  _closeScan() {
    const abort = this._scanAbort;
    this._scanAbort = null;
    abort?.abort();
  }

  /** Start reading the camera's frames, if this backend has one. @returns {void} */
  _startScan() {
    this._closeScan();
    this.pairPreview.value = "";
    if (this._call === null && !isNative()) return;
    const abort = new AbortController();
    this._scanAbort = abort;
    const call = this._call ?? backend().call;
    void startScan({
      call,
      signal: abort.signal,
      onFrame: (url) => {
        if (this._scanAbort === abort) this.pairPreview.value = url;
      },
      onLink: (link) => {
        if (this._scanAbort !== abort) return;
        this._closeScan();
        void this.pairByLink(link);
      },
    })
      .catch((error) => {
        if (!abort.signal.aborted && this.pairingOpen.value) {
          this.pairError.value = messageOf(error);
          this.pairStep.value = "error";
        }
      })
      .finally(() => {
        if (this._scanAbort === abort) this._scanAbort = null;
      });
  }

  /** Switch between scanning, pasting a link and typing an address. @param {PairMethod} method @returns {void} */
  setPairMethod(method) {
    if (method === this.pairMethod.value) return;
    if (this.pairMethod.value === "scan") this._closeScan();
    this.pairMethod.value = method;
    if (method === "scan") this._startScan();
  }

  /** @param {string} value @returns {void} */
  setAddress(value) {
    this.pairAddress.value = value;
  }

  /** The link the host printed, as the person pasted it. @param {string} value @returns {void} */
  setLink(value) {
    this.pairLink.value = value;
  }

  /** The address as the host printed it, with a scheme when the person left it out. @param {string} value @returns {string} */
  _address(value) {
    const text = value.trim();
    if (text.length === 0) return "";
    return /^https?:\/\//i.test(text) ? text.replace(/\/+$/, "") : "http://" + text.replace(/\/+$/, "");
  }

  /** @returns {Promise<string>} */
  async _phoneName() {
    try {
      const { default: person } = await import("./person.js");
      const name = person.name.value.trim();
      if (name.length > 0) return name;
    } catch {}
    return "carlOS";
  }

  /** Pair with the address typed: show the code, then wait for the person on the computer. @returns {Promise<void>} */
  async pair() {
    const url = this._address(this.pairAddress.value);
    if (url.length === 0 || this.pairBusy.value) return;
    this.stopPairing();
    const abort = new AbortController();
    this._abort = abort;
    this.pairHostName.value = "";
    this.pairError.value = "";
    this.pairBusy.value = true;
    this.pairStep.value = "working";
    try {
      const key = await phoneKey();
      if (abort.signal.aborted) return;
      const pairing = await pairWithHost({ url, name: await this._phoneName(), staticKey: key, fetch: isNative() ? relayFetch : (input, init) => fetch(input, init) });
      this.pairCode.value = pairing.code;
      this.pairStep.value = "code";
      const paired = await pairing.waitUntilPaired(abort.signal);
      await savePairing({
        url: paired.url,
        hostKey: paired.hostKey,
        hostName: paired.hostName,
        phoneId: paired.phoneId,
        pairedAt: new Date().toISOString(),
        endpoints: { home: paired.url, internet: paired.internet ?? "", lastHomeMs: 0, lastInternetMs: 0 },
      });
      await carlos.refreshPairing();
      await this.refreshComputers();
      this.pairingsVersion.value += 1;
      this.pairedHostName.value = paired.hostName;
      this.pairStep.value = "paired";
    } catch (error) {
      if (!abort.signal.aborted) {
        this.pairError.value = messageOf(error);
        this.pairStep.value = "error";
      }
    } finally {
      if (this._abort === abort) this._abort = null;
      if (!abort.signal.aborted) this.pairBusy.value = false;
    }
  }

  /** Pair with the link the host printed or a QR code holds. @param {string} link @returns {Promise<void>} */
  async pairByLink(link) {
    const text = link.trim();
    if (text.length === 0 || this.pairBusy.value) return;
    this._closeScan();
    this.stopPairing();
    const abort = new AbortController();
    this._abort = abort;
    const parsed = parsePairLink(text);
    this.pairHostName.value = parsed?.hostName ?? "";
    this.pairError.value = "";
    this.pairBusy.value = true;
    this.pairStep.value = "working";
    try {
      const key = await phoneKey();
      if (abort.signal.aborted) return;
      const pair = this._pairWithLinkFn ?? pairWithLink;
      const paired = await pair({ link: text, name: await this._phoneName(), staticKey: key, fetch: isNative() ? relayFetch : (input, init) => fetch(input, init) });
      if (abort.signal.aborted) return;
      await savePairing({
        url: paired.url,
        hostKey: paired.hostKey,
        hostName: paired.hostName,
        phoneId: paired.phoneId,
        pairedAt: new Date().toISOString(),
        endpoints: { home: paired.url, internet: paired.internet ?? "", lastHomeMs: 0, lastInternetMs: 0 },
      });
      await carlos.refreshPairing();
      await this.refreshComputers();
      this.pairingsVersion.value += 1;
      this.pairedHostName.value = paired.hostName;
      this.pairStep.value = "paired";
    } catch (error) {
      if (!abort.signal.aborted) {
        this.pairError.value = messageOf(error);
        this.pairStep.value = "error";
      }
    } finally {
      if (this._abort === abort) this._abort = null;
      if (!abort.signal.aborted) this.pairBusy.value = false;
    }
  }
}

export default new CarlosAi();
