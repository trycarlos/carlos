/** Bind the answer to the operation shown and close the sheet when the session locks. */
import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import { currentField, pinReady, pinTyped, pinWords } from "../lib/pin.js";
import lock from "./lock.js";

/** @import { Approval, SecretKind } from "../../../backend/contract.ts" */

/**
 * @typedef {object} ApprovalSheet
 * @property {number} number Identifies the operation shown to the owner.
 * @property {string} operation
 * @property {SecretKind | null} owner
 * @property {string} value
 * @property {boolean} busy
 * @property {string} error
 * @property {number} wait Seconds until the next attempt.
 */

class ApprovalController extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<ApprovalSheet | null>} */
  sheet = signal(/** @type {ApprovalSheet | null} */ (null));

  /** @type {Approval} */
  _latest = null;

  constructor() {
    super("approval");
  }

  connected() {
    this.sheet.value = null;
    this._latest = null;
    this.$own(backend().on("approval", (approval) => this._show(approval)));
    const following = effect(() => {
      if (lock.locked.value) this._show(null);
    });
    this.$own(() => following.dispose());
    return null;
  }

  /** @returns {Promise<void>} */
  async ask() {
    try {
      this._show(await backend().call.pending());
    } catch (error) {
      if (!lock.locked.peek()) void backend().log("warn", "approval: " + String(error));
    }
  }

  /** @param {string} value */
  type(value) {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.owner === null || sheet.busy) return;
    this.sheet.value = { ...sheet, value: pinTyped(value, currentField(sheet.owner)), error: "", wait: 0 };
  }

  /** @returns {Promise<void>} */
  async approve() {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.owner === null || sheet.busy || !pinReady(sheet.value, currentField(sheet.owner))) return;
    this.sheet.value = { ...sheet, value: "", busy: true, error: "", wait: 0 };
    try {
      const answer = await backend().call.approve(sheet.number, sheet.value);
      if (answer.ok) {
        this._answered(sheet.number, null);
        return;
      }
      const pending = await backend().call.pending();
      if (pending === null || pending.number !== sheet.number) this._show(pending);
      else this._answered(sheet.number, { busy: false, error: t(pinWords("shell.approval.wrong", sheet.owner.kind)), wait: answer.wait });
    } catch {
      this._answered(sheet.number, { busy: false, error: t("shell.approval.noAnswer") });
    }
  }

  /** @returns {Promise<void>} */
  async deny() {
    const sheet = this.sheet.peek();
    if (sheet === null || sheet.busy) return;
    this.sheet.value = { ...sheet, value: "", busy: true, error: "", wait: 0 };
    try {
      await backend().call.deny(sheet.number);
      this._answered(sheet.number, null);
    } catch {
      this._answered(sheet.number, { busy: false, error: t("shell.approval.noAnswer") });
    }
  }

  /** @returns {Promise<void>} */
  retry() {
    const sheet = this.sheet.peek();
    return sheet === null ? Promise.resolve() : this._open({ number: sheet.number, operation: sheet.operation });
  }

  /** @param {Approval} approval */
  _show(approval) {
    this._latest = approval;
    const shown = this.sheet.peek();
    if (approval === null) this.sheet.value = null;
    else if (shown === null) void this._open(approval);
    else if (shown.number !== approval.number)
      this.sheet.value = { ...shown, number: approval.number, operation: approval.operation, value: "", busy: false, error: "", wait: 0 };
  }

  /** @param {NonNullable<Approval>} approval @returns {Promise<void>} */
  async _open(approval) {
    const owner = await backend().call.secretKind().catch(() => null);
    if (this._latest === null || this._latest.number !== approval.number) return;
    this.sheet.value = { ...approval, owner, value: "", busy: false, error: "", wait: 0 };
  }

  /** @param {number} number @param {Partial<ApprovalSheet> | null} change */
  _answered(number, change) {
    const shown = this.sheet.peek();
    if (shown === null || shown.number !== number) return;
    this.sheet.value = change === null ? null : { ...shown, ...change };
  }
}

export default new ApprovalController();
