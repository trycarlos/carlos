/** Bind the answer to the operation shown and close the sheet when the session locks. */
import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import { currentField, pinReady, pinTyped, pinWords } from "../lib/pin.js";
import lock from "./lock.js";

/** @import { Approval, Installed, SecretKind } from "../../../backend/contract.ts" */

/**
 * @typedef {object} ApprovalSheet
 * @property {number} number Identifies the operation shown to the owner.
 * @property {"root" | "app"} requester
 * @property {Installed | null} app The app that asked, from its window's record; null exactly when root asked.
 * @property {string} operation
 * @property {SecretKind | null} owner
 * @property {string} value
 * @property {boolean} busy
 * @property {string} error
 * @property {number} wait Seconds until the next attempt.
 */

/**
 * An app's request that identity holds, and the call waiting for its end.
 * @typedef {{ number: number, session: { record: Installed }, action: string, resolve: (confirmed: boolean) => void }} Binding
 */

class ApprovalController extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<ApprovalSheet | null>} */
  sheet = signal(/** @type {ApprovalSheet | null} */ (null));

  /** @type {Approval} */
  _latest = null;

  /** @type {Binding | null} */
  _binding = null;

  /** The number whose approve call is under way; its answer, not an event that overtakes it, decides the binding. @type {number | null} */
  _approving = null;

  /** The confirm calls still waiting on identity's answer; a cancelled one is denied when it comes. @type {Set<{ session: object, cancelled: boolean }>} */
  _asking = new Set();

  constructor() {
    super("approval");
  }

  connected() {
    this._settle(false);
    this.sheet.value = null;
    this._latest = null;
    this.$own(backend().on("approval", (approval) => this._show(approval)));
    const following = effect(() => {
      if (lock.locked.value) this._show(null);
    });
    this.$own(() => following.dispose());
    return null;
  }

  /** An app approval this page holds no binding for at its start was left by a reloaded page. @returns {Promise<void>} */
  async ask() {
    try {
      const pending = await backend().call.pending();
      this._show(pending);
      if (pending !== null && !this._visible(pending)) await this._deny(pending.number);
    } catch (error) {
      if (!lock.locked.peek()) void backend().log("warn", "approval: " + String(error));
    }
  }

  /**
   * Asks the owner to confirm an app's action and answers whether they approved it.
   * @param {{ record: Installed }} session
   * @param {string} action
   * @returns {Promise<boolean>}
   */
  async confirm(session, action) {
    const asking = { session, cancelled: false };
    this._asking.add(asking);
    /** @type {Approval} */
    let made;
    try {
      made = await backend().call.request(action);
    } finally {
      this._asking.delete(asking);
    }
    if (made === null) throw new Error("identity did not answer");
    if (asking.cancelled) {
      await this._deny(made.number);
      return false;
    }
    if (made.requester !== "app" || made.operation !== action) {
      await backend().call.deny(made.number);
      throw new Error("identity did not take the action as asked");
    }
    if (lock.locked.peek()) return false;
    this._settle(false);
    /** @type {Promise<boolean>} */
    const confirmed = new Promise((resolve) => {
      this._binding = { number: made.number, session, action, resolve };
    });
    if (this._latest !== null && this._latest.number === made.number) this._show(this._latest);
    return confirmed;
  }

  /** Denies the request a session waits on, when its window closes or its frame navigates. @param {object} session */
  cancel(session) {
    for (const asking of this._asking) if (asking.session === session) asking.cancelled = true;
    const binding = this._binding;
    if (binding === null || binding.session !== session) return;
    this._settle(false);
    this._show(this._latest);
    void this._deny(binding.number);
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
    this._approving = sheet.number;
    try {
      const answer = await backend().call.approve(sheet.number, sheet.value);
      this._approving = null;
      if (answer.ok) {
        this._settle(true, sheet.number);
        this._answered(sheet.number, null);
        return;
      }
      const pending = await backend().call.pending();
      if (pending === null || pending.number !== sheet.number) this._show(pending);
      else this._answered(sheet.number, { busy: false, error: t(pinWords("shell.approval.wrong", sheet.owner.kind)), wait: answer.wait });
    } catch {
      this._approving = null;
      if (this._latest === null || this._latest.number !== sheet.number) this._settle(false, sheet.number);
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
      this._settle(false, sheet.number);
      this._answered(sheet.number, null);
    } catch {
      this._answered(sheet.number, { busy: false, error: t("shell.approval.noAnswer") });
    }
  }

  /** @returns {Promise<void>} */
  retry() {
    const sheet = this.sheet.peek();
    return sheet === null ? Promise.resolve() : this._open({ number: sheet.number, requester: sheet.requester, operation: sheet.operation });
  }

  /** An app's request is shown only once this page has bound it to the call that made it. @param {NonNullable<Approval>} approval @returns {boolean} */
  _visible(approval) {
    return approval.requester === "root" || approval.number === this._binding?.number;
  }

  /** @param {NonNullable<Approval>} approval @returns {Installed | null} */
  _appOf(approval) {
    return approval.requester === "app" && this._binding !== null ? this._binding.session.record : null;
  }

  /** @param {Approval} approval */
  _show(approval) {
    this._latest = approval;
    const bound = this._binding?.number;
    if ((approval === null || approval.number !== bound) && this._approving !== bound) this._settle(false);
    const visible = approval !== null && this._visible(approval) ? approval : null;
    const shown = this.sheet.peek();
    if (visible === null) this.sheet.value = null;
    else if (shown === null) void this._open(visible);
    else if (shown.number !== visible.number)
      this.sheet.value = { ...shown, ...visible, app: this._appOf(visible), value: "", busy: false, error: "", wait: 0 };
  }

  /** @param {NonNullable<Approval>} approval @returns {Promise<void>} */
  async _open(approval) {
    const owner = await backend().call.secretKind().catch(() => null);
    if (this._latest === null || this._latest.number !== approval.number || !this._visible(approval)) return;
    this.sheet.value = { ...approval, app: this._appOf(approval), owner, value: "", busy: false, error: "", wait: 0 };
  }

  /** @param {number} number @param {Partial<ApprovalSheet> | null} change */
  _answered(number, change) {
    const shown = this.sheet.peek();
    if (shown === null || shown.number !== number) return;
    this.sheet.value = change === null ? null : { ...shown, ...change };
  }

  /** Ends the waiting call with its answer, for the bound number when one is named. @param {boolean} confirmed @param {number} [number] */
  _settle(confirmed, number) {
    const binding = this._binding;
    if (binding === null || (number !== undefined && binding.number !== number)) return;
    this._binding = null;
    binding.resolve(confirmed);
  }

  /** A refusal under a lock needs nothing: the lock ended the request. @param {number} number @returns {Promise<void>} */
  _deny(number) {
    return backend().call.deny(number).catch((error) => {
      if (!lock.locked.peek()) void backend().log("warn", "approval: " + String(error));
    });
  }
}

export default new ApprovalController();
