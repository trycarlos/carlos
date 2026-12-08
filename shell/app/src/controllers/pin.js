/**
 * @file The account's PIN, the lock's password: whether one is set, and the sheet that sets,
 * changes or removes it one step at a time. The backend checks the current PIN and leaves the
 * change for the root helper; the sheet polls the helper's answer until it says done or error.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import navigation, { LAYER } from "./navigation.js";
import { firstStep, nextStep, pinAnswer, pinDigits, pinReady } from "../lib/pin.js";

/** @import { PinState } from "../../../contract.ts" */
/** @import { PinMode, PinStep } from "../lib/pin.js" */

const POLL_MS = 250;
const POLL_TRIES = 120;

/**
 * @typedef {object} PinSheet
 * @property {PinMode} mode
 * @property {PinStep} step
 * @property {string} value The digits typed in the visible step.
 * @property {string} current The current PIN once checked.
 * @property {string} next The new PIN once chosen.
 * @property {string} error
 * @property {number} wait Seconds left of a refused try.
 * @property {string} reason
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
    // Back closes the sheet, as any sheet's; Home too, so it is not waiting when Settings comes back.
    this.$own(navigation.layer({
      priority: LAYER.sheet,
      back: () => {
        if (this.sheet.peek() === null) return false;
        this.close();
        return true;
      },
      home: () => {
        if (this.sheet.peek() !== null) this.close();
      },
    }));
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
    this.sheet.value = { mode, step: firstStep(mode), value: "", current: "", next: "", error: "", wait: 0, reason: "" };
  }

  close() {
    this.sheet.value = null;
  }

  /** @param {string} value */
  type(value) {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.step === "saving" || sheet.step === "done" || sheet.step === "error") return;
    this.sheet.value = { ...sheet, value: pinDigits(value), error: "", wait: 0 };
  }

  /** The sheet's one action: check the current PIN, keep the chosen one, save, or start again. @returns {Promise<void>} */
  async next() {
    const sheet = this.sheet.peek();
    if (sheet === null) return;
    if (sheet.step === "error") {
      this.restart();
      return;
    }
    if (sheet.step === "current") {
      await this._checkCurrent(sheet);
      return;
    }
    if (sheet.step === "choose") {
      if (!pinReady(sheet.value)) {
        this.sheet.value = { ...sheet, error: t("settings.pin.error.length") };
        return;
      }
      this.sheet.value = { ...sheet, next: sheet.value, value: "", step: nextStep(sheet.mode, "choose"), error: "", wait: 0 };
      return;
    }
    if (sheet.step === "confirm") {
      if (!pinReady(sheet.value)) {
        this.sheet.value = { ...sheet, error: t("settings.pin.error.length") };
        return;
      }
      if (sheet.value !== sheet.next) {
        this.sheet.value = { ...sheet, step: "choose", value: "", next: "", error: t("settings.pin.error.mismatch"), wait: 0 };
        return;
      }
      this.sheet.value = { ...sheet, step: "saving", value: "", error: "", wait: 0 };
      await this._save();
    }
  }

  restart() {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.open(sheet.mode);
  }

  /** @param {PinSheet} sheet @returns {Promise<void>} */
  async _checkCurrent(sheet) {
    try {
      const answer = await backend().call.unlock(sheet.value);
      const now = this.sheet.peek();
      if (now === null || now.step !== "current") return;
      if (!answer.ok) {
        this.sheet.value = { ...now, value: "", error: t("settings.pin.error.wrong"), wait: typeof answer.wait === "number" ? answer.wait : 0 };
        return;
      }
      const step = nextStep(now.mode, "current");
      this.sheet.value = { ...now, current: sheet.value, value: "", step, error: "", wait: 0 };
      if (step === "saving") await this._save();
    } catch {
      const now = this.sheet.peek();
      if (now !== null) this.sheet.value = { ...now, value: "", error: t("settings.pin.error.noAnswer"), wait: 0 };
    }
  }

  /** @returns {Promise<void>} */
  async _save() {
    const sheet = this.sheet.peek();
    if (sheet === null) return;
    const current = sheet.mode === "set" ? "" : sheet.current;
    const next = sheet.mode === "remove" ? "" : sheet.next;
    try {
      const before = await backend().call.pinState().catch(() => null);
      const baseline = typeof before?.at === "number" ? before.at : 0;
      const answer = await backend().call.setAccountPin(current, next);
      if (answer.state === "error") {
        this._answer(answer.message);
        return;
      }
      const result = await this._wait(baseline);
      if (result.state === "done") this._done();
      else if (result.state === "error") this._answer(result.message);
      else this._fail(t("settings.pin.error.noAnswer"));
    } catch {
      this._fail(t("settings.pin.error.noAnswer"));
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
        return { state: "idle", message: "", at: 0 };
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
    return { state: "idle", message: "", at: 0 };
  }

  /** @param {string} message */
  _answer(message) {
    const sheet = this.sheet.peek();
    if (sheet === null) return;
    const answer = pinAnswer(message);
    if (answer.kind === "done") {
      this._done();
      return;
    }
    if (answer.kind === "wrong" && sheet.mode !== "set") {
      this.sheet.value = {
        ...sheet,
        step: "current",
        value: "",
        current: "",
        next: "",
        error: t("settings.pin.error.wrong"),
        wait: 0,
        reason: "",
      };
      return;
    }
    this._fail(t("settings.pin.stepError"), answer.kind === "error" ? answer.reason : "");
  }

  /** @param {string} error @param {string} [reason] */
  _fail(error, reason = "") {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.sheet.value = { ...sheet, step: "error", value: "", error, wait: 0, reason };
  }

  _done() {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.sheet.value = { ...sheet, step: "done", value: "", error: "", wait: 0, reason: "" };
    void this.refresh();
  }
}

export default new Pin();
