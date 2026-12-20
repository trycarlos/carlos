/**
 * @file The owner's lock secret: which kind is set and what a new PIN needs, and the sheet that sets
 * or changes the PIN or removes the secret one step at a time. Identity says the kind and the rules
 * when the sheet opens and checks every change; a change is one call that answers at once. A secret
 * identity cannot speak for is read as one being set.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import navigation, { LAYER } from "./navigation.js";
import { currentField, firstStep, nextStep, pinReady, pinStepText, pinTyped, pinWords } from "../lib/pin.js";

/** @import { Change, SecretKind, SecretRules } from "../../../backend/contract.ts" */
/** @import { PinField, PinMode, PinStep } from "../lib/pin.js" */

/**
 * @typedef {object} PinSheet
 * @property {PinMode} mode
 * @property {PinStep} step
 * @property {{ owner: SecretKind, rules: SecretRules } | null} said What identity said when the sheet opened; null when it did not answer.
 * @property {string} value The text typed in the visible step.
 * @property {string} current The current secret once checked.
 * @property {string} next The new secret once chosen.
 * @property {string} error
 * @property {number} wait Seconds left of a refused try.
 * @property {string} reason The line under a finished or failed save.
 */

/**
 * The visible step's field: the secret in force at the current step, the PIN's rule after it.
 * @param {PinSheet} sheet
 * @returns {PinField | null} null when identity did not answer
 */
export const fieldOf = (sheet) => {
  if (sheet.said === null) return null;
  if (sheet.step === "current") return currentField(sheet.said.owner);
  const [min, max] = sheet.said.rules.pin;
  return { digits: true, min, max };
};

/** @param {SecretKind} owner @returns {string} */
const wrongText = (owner) => t(pinWords("settings.pin.error.wrong", owner.kind));

class Pin extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<{ owner: SecretKind, rules: SecretRules } | null>} */
  secret = signal(/** @type {{ owner: SecretKind, rules: SecretRules } | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  secretError = signal("");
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

  /** Ask identity again which secret is set and what a new one needs (after a change, or when Settings › Lock opens). @returns {Promise<void>} */
  async refresh() {
    try {
      const [owner, rules] = await Promise.all([backend().call.secretKind(), backend().call.secretRules()]);
      this.secret.value = { owner, rules };
      this.secretError.value = "";
    } catch {
      this.secret.value = null;
      this.secretError.value = t("settings.pin.error.noAnswer");
    }
  }

  /** @returns {Promise<boolean>} */
  secretRequired() {
    return backend().call.secretKind().then((secret) => secret.kind !== "none", () => true);
  }

  /**
   * Opens the sheet with what identity says now: the secret in force and the rules for a new one.
   * @param {PinMode} mode
   * @returns {Promise<void>}
   */
  async open(mode) {
    /** @type {PinSheet} */
    const sheet = { mode, step: firstStep(mode), said: null, value: "", current: "", next: "", error: "", wait: 0, reason: "" };
    try {
      const [owner, rules] = await Promise.all([backend().call.secretKind(), backend().call.secretRules()]);
      this.sheet.value = { ...sheet, said: { owner, rules } };
    } catch {
      this.sheet.value = { ...sheet, step: "error", error: t("settings.pin.error.noAnswer") };
    }
  }

  close() {
    this.sheet.value = null;
  }

  /** @param {string} value */
  type(value) {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.step === "saving" || sheet.step === "done" || sheet.step === "error") return;
    const field = fieldOf(sheet);
    if (field !== null) this.sheet.value = { ...sheet, value: pinTyped(value, field), error: "", wait: 0 };
  }

  /** The sheet's one action: check the current secret, keep the chosen one, save, or start again. @returns {Promise<void>} */
  async next() {
    const sheet = this.sheet.peek();
    if (sheet === null) return;
    if (sheet.step === "error") {
      this.restart();
      return;
    }
    const field = fieldOf(sheet);
    if (field === null) return;
    if (sheet.step === "current") {
      await this._checkCurrent(sheet.value);
      return;
    }
    if ((sheet.step === "choose" || sheet.step === "confirm") && !pinReady(sheet.value, field)) {
      this.sheet.value = { ...sheet, error: t("settings.pin.rule", { min: field.min, max: field.max }) };
      return;
    }
    if (sheet.step === "choose") {
      this.sheet.value = { ...sheet, next: sheet.value, value: "", step: nextStep(sheet.mode, "choose"), error: "", wait: 0 };
      return;
    }
    if (sheet.step === "confirm") {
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
    if (sheet !== null) void this.open(sheet.mode);
  }

  /** @param {string} typed @returns {Promise<void>} */
  async _checkCurrent(typed) {
    try {
      const answer = await backend().call.unlock(typed);
      const now = this.sheet.peek();
      if (now === null || now.step !== "current" || now.said === null) return;
      if (!answer.ok) {
        this.sheet.value = { ...now, value: "", error: wrongText(now.said.owner), wait: typeof answer.wait === "number" ? answer.wait : 0 };
        return;
      }
      const step = nextStep(now.mode, "current");
      this.sheet.value = { ...now, current: typed, value: "", step, error: "", wait: 0 };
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
      this._answer(await backend().call.changeSecret(sheet.mode === "remove" ? "none" : "pin", current, next));
    } catch {
      this._fail(t("settings.pin.error.noAnswer"));
    }
  }

  /** @param {Change} change */
  _answer(change) {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.said === null) return;
    if (change.result === "changed") {
      this._done("");
      return;
    }
    if (change.result === "unconfirmed") {
      this._done(t("settings.pin.reason.unconfirmed"));
      return;
    }
    if ((change.result === "wrong" || change.result === "wait") && sheet.mode !== "set") {
      this.sheet.value = {
        ...sheet,
        step: "current",
        value: "",
        current: "",
        next: "",
        error: change.result === "wrong" ? wrongText(sheet.said.owner) : "",
        wait: change.wait,
        reason: "",
      };
      return;
    }
    const failed = t(pinStepText("error", sheet.mode, sheet.said.owner.kind).title);
    if (change.result === "unfit") {
      const [min, max] = sheet.said.rules.pin;
      this._fail(failed, t("settings.pin.rule", { min, max }));
      return;
    }
    this._fail(failed, change.result === "failed" ? t("settings.pin.reason.failed") : "");
  }

  /** @param {string} error @param {string} [reason] */
  _fail(error, reason = "") {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.sheet.value = { ...sheet, step: "error", value: "", error, wait: 0, reason };
  }

  /** @param {string} reason */
  _done(reason) {
    const sheet = this.sheet.peek();
    if (sheet !== null) this.sheet.value = { ...sheet, step: "done", value: "", error: "", wait: 0, reason };
    void this.refresh();
  }
}

export default new Pin();
