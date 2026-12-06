/**
 * @file The account's PIN, the lock's password: whether one is set, and the sheet that sets,
 * changes or removes it. The backend checks the current PIN and leaves the change for the root
 * helper; the sheet polls the helper's answer until it says done or error.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";

/** @import { PinState } from "../../../contract.ts" */

const PIN_MIN = 4;
const PIN_MAX = 12;
const POLL_MS = 250;
const POLL_TRIES = 120;

/**
 * @typedef {"set" | "change" | "remove"} PinMode
 * @typedef {{ mode: PinMode, current: string, next: string, repeat: string, busy: boolean, error: string, done: string }} PinSheet
 */

class Pin extends Controller {
  /** Whether the lock asks for a PIN (the account has a password). @type {import("@lightstart/light/signals").Signal<boolean>} */
  required = signal(false);
  /** The sheet on screen, or null. @type {import("@lightstart/light/signals").Signal<PinSheet | null>} */
  sheet = signal(/** @type {PinSheet | null} */ (null));

  constructor() {
    super("pin");
  }

  connected() {
    void this.refresh();
    return null;
  }

  /** Ask again whether a PIN is set (after a change, or when Settings › Lock opens). @returns {Promise<void>} */
  async refresh() {
    try {
      this.required.value = (await backend().call.pinRequired()) === true;
    } catch {
      this.required.value = false;
    }
  }

  /** @param {PinMode} mode */
  open(mode) {
    this.sheet.value = { mode, current: "", next: "", repeat: "", busy: false, error: "", done: "" };
  }

  close() {
    this.sheet.value = null;
  }

  /**
   * One field of the sheet, digits only and no longer than a PIN may be.
   * @param {"current" | "next" | "repeat"} field
   * @param {string} value
   */
  field(field, value) {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.busy || sheet.done.length > 0) return;
    const digits = value.replace(/[^0-9]/g, "").slice(0, PIN_MAX);
    this.sheet.value = { ...sheet, [field]: digits, error: "" };
  }

  /** Check the fields here, then ask the backend, then wait for the helper's answer. @returns {Promise<void>} */
  async submit() {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.busy || sheet.done.length > 0) return;
    if (sheet.mode !== "set" && sheet.current.length < PIN_MIN) {
      this.sheet.value = { ...sheet, error: t("settings.pin.error.current") };
      return;
    }
    if (sheet.mode !== "remove") {
      if (sheet.next.length < PIN_MIN) {
        this.sheet.value = { ...sheet, error: t("settings.pin.error.length") };
        return;
      }
      if (sheet.next !== sheet.repeat) {
        this.sheet.value = { ...sheet, error: t("settings.pin.error.mismatch") };
        return;
      }
    }
    this.sheet.value = { ...sheet, busy: true, error: "" };
    try {
      const current = sheet.mode === "set" ? "" : sheet.current;
      const next = sheet.mode === "remove" ? "" : sheet.next;
      const before = await backend().call.pinState().catch(() => null);
      const baseline = typeof before?.at === "number" ? before.at : 0;
      const answer = await backend().call.setAccountPin(current, next);
      if (answer.state === "error") {
        this._fail(answer.message.length > 0 ? answer.message : t("settings.pin.error.change"));
        return;
      }
      const result = await this._wait(baseline);
      if (result.state === "done") this._finish(result.message.length > 0 ? result.message : t("settings.pin.done"));
      else if (result.state === "error") this._fail(result.message.length > 0 ? result.message : t("settings.pin.error.change"));
      else this._fail(t("settings.pin.error.noAnswer"));
    } catch (error) {
      this._fail(error instanceof Error && error.message.length > 0 ? error.message : t("settings.pin.error.change"));
    }
  }

  /**
   * The helper's report, once it settles; idle when it never does. `baseline` is the answer that
   * was there before the request, so a stale done is not taken for this one.
   * @param {number} baseline
   * @returns {Promise<PinState>}
   */
  async _wait(baseline) {
    for (let tryCount = 0; tryCount < POLL_TRIES; tryCount += 1) {
      try {
        const state = await backend().call.pinState();
        if ((state.state === "done" || state.state === "error") && state.at !== baseline) return state;
      } catch {
        return { state: "error", message: t("settings.pin.error.read"), at: 0 };
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
    return { state: "idle", message: "", at: 0 };
  }

  /** @param {string} message */
  _fail(message) {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.sheet.value = { ...sheet, busy: false, error: message };
  }

  /** @param {string} message */
  _finish(message) {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.sheet.value = { ...sheet, busy: false, error: "", done: message };
    void this.refresh();
  }
}

export default new Pin();
