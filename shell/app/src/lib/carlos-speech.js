/**
 * @file Carlos's voice: whether he says his answers aloud, and the backend calls that speak them.
 * The choice is kept on the phone (on by default). The voice is asked once whether it can speak,
 * and asked again when the person turns the choice on. Only the face's headline is said.
 */
import { signal } from "@lightstart/light/signals";
import { backend } from "./backend/index.js";

/** @typedef {{ ready: boolean, reason: string }} VoiceStatus */
/** @typedef {{
 *   call: {
 *     say: (text: string) => unknown,
 *     sayStop: () => unknown,
 *     voiceStatus: () => VoiceStatus | Promise<VoiceStatus>,
 *   },
 * }} VoiceBackend
 */
/** @typedef {{
 *   say: (text: string) => unknown,
 *   sayStop: () => unknown,
 *   voiceStatus: () => VoiceStatus | Promise<VoiceStatus>,
 * }} VoiceCall */
/** @typedef {{ call?: VoiceCall }} Options */

/** The backend, typed with just the voice's calls, until the contract names them. @returns {VoiceBackend} */
const voiceBackend = () => /** @type {VoiceBackend} */ (/** @type {unknown} */ (backend()));

const KEY = "carlos.speaks";

/** @returns {boolean} */
const storedSpeaks = () => {
  try {
    return globalThis.localStorage?.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};

/** @param {boolean} on @returns {void} */
const storeSpeaks = (on) => {
  try {
    globalThis.localStorage?.setItem(KEY, on ? "on" : "off");
  } catch {}
};

export class CarlosSpeech {
  /** Whether Carlos says his answers aloud. @type {import("@lightstart/light/signals").Signal<boolean>} */
  speaks = signal(storedSpeaks());
  /** Whether the voice can speak. @type {import("@lightstart/light/signals").Signal<boolean>} */
  ready = signal(false);
  /** Why the voice cannot speak, in plain words. @type {import("@lightstart/light/signals").Signal<string>} */
  reason = signal("");

  /** The backend's voice calls, over another implementation in a test. @type {VoiceCall} */
  call = {
    say: (text) => voiceBackend().call.say(text),
    sayStop: () => voiceBackend().call.sayStop(),
    voiceStatus: () => voiceBackend().call.voiceStatus(),
  };

  /** The last answer from `voiceStatus`, kept until the choice is turned on again. @type {VoiceStatus | null} */
  _status = null;

  /** @param {Options} [options] */
  constructor(options = {}) {
    this.use(options);
  }

  /** Replace how the voice is reached, for a test. @param {Options} [options] @returns {this} */
  use({ call } = {}) {
    if (call !== undefined) {
      this.call = call;
      this._status = null;
    }
    return this;
  }

  /** Turn speaking on or off and keep the choice. Turning it on asks the voice again. @param {boolean} on @returns {void} */
  setSpeaks(on) {
    this.speaks.value = on;
    storeSpeaks(on);
    if (on) void this.refresh();
  }

  /** Ask whether the voice can speak, and keep the answer. @returns {Promise<VoiceStatus>} */
  async refresh() {
    /** @type {VoiceStatus} */
    let status;
    try {
      const answer = await this.call.voiceStatus();
      status = { ready: answer.ready === true, reason: String(answer.reason ?? "") };
    } catch {
      status = { ready: false, reason: "" };
    }
    this._status = status;
    this.ready.value = status.ready;
    this.reason.value = status.reason;
    return status;
  }

  /** Say a headline, when speaking is on and the voice is ready. @param {string} text @returns {Promise<void>} */
  async sayAnswer(text) {
    const words = String(text ?? "").trim();
    if (words.length === 0 || !this.speaks.value) return;
    const status = this._status ?? (await this.refresh());
    if (!status.ready) return;
    try {
      await this.call.say(words);
    } catch {}
  }

  /** Stop whatever the voice is saying. @returns {void} */
  stop() {
    try {
      void this.call.sayStop();
    } catch {}
  }
}

export default new CarlosSpeech();
