/**
 * @file Settings › AI: whether Carlos is on, what may run behind the lock, and the pairing flow that
 * gives the phone a computer of its own to ask. The keys and the pairing record are the page's
 * (lib/carlos-keys.js); this holds only what the page shows while the person pairs.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { pairWithHost } from "@carlos/ai/pairing";
import carlos from "./carlos.js";
import { phoneKey, savePairing } from "../lib/carlos-keys.js";
import { isNative } from "../lib/backend/index.js";
import { relayFetch } from "../lib/carlos-relay.js";

/** @typedef {"address" | "working" | "code" | "paired" | "error"} PairStep */
/** @typedef {"off" | "alarms" | "voice"} BehindLock */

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
  /** Whether Carlos answers at all. @type {import("@lightstart/light/signals").Signal<boolean>} */
  enabled = signal(stored("carlos.enabled") !== "off");
  /** What may run behind the lock. @type {import("@lightstart/light/signals").Signal<BehindLock>} */
  behindLock = signal(/** @type {BehindLock} */ (stored("carlos.behindLock") === "voice" ? "voice" : stored("carlos.behindLock") === "off" ? "off" : "alarms"));

  /** Whether the pairing flow is open. @type {import("@lightstart/light/signals").Signal<boolean>} */
  pairingOpen = signal(false);
  /** Where the pairing flow is. @type {import("@lightstart/light/signals").Signal<PairStep>} */
  pairStep = signal(/** @type {PairStep} */ ("address"));
  pairAddress = signal("");
  pairCode = signal("");
  pairError = signal("");
  pairBusy = signal(false);
  pairedHostName = signal("");

  /** @type {AbortController | null} */
  _abort = null;

  constructor() {
    super("carlos-ai");
  }

  /** @param {boolean} on @returns {void} */
  setEnabled(on) {
    this.enabled.value = on;
    store("carlos.enabled", on ? "on" : "off");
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
    this.pairCode.value = "";
    this.pairError.value = "";
    this.pairedHostName.value = "";
    this.pairStep.value = "address";
    this.pairingOpen.value = true;
  }

  closePairing() {
    this.stopPairing();
    this.pairingOpen.value = false;
  }

  stopPairing() {
    const abort = this._abort;
    this._abort = null;
    abort?.abort();
    this.pairBusy.value = false;
  }

  /** @param {string} value @returns {void} */
  setAddress(value) {
    this.pairAddress.value = value;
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
      });
      await carlos.refreshPairing();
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
