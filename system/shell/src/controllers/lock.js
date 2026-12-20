/**
 * @file The lock screen's state. The lock goes up at once and then tells the backend; it opens only
 * after one of the backend's `unlock` calls answered ok since the last `lock()`: the PIN's own call,
 * or one asked with no PIN by every route that carries none.
 */
import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import app from "../app.js";
import navigation from "./navigation.js";
import system from "./system.js";
import { backend } from "../lib/backend/index.js";
import { t } from "@lightstart/i18n";
import { PIN_PAUSE, pinAppend, pinBackspace, waitText } from "../lib/lock.js";
import { messageOf } from "../lib/settings.js";

/** @import { SecretKind, Unlock } from "../../../backend/contract.ts" */

const LOCK_PRIORITY = 100;

/** How long the lock takes to dissolve over the home as it opens, in milliseconds. */
export const DISSOLVE_MS = 380;

class Lock extends Controller {
  locked = signal(false);
  pinShown = signal(false);
  pinDigits = signal("");
  pinBusy = signal(false);
  pinWaiting = signal(false);
  pinWrong = signal(false);
  pinError = signal("");
  /** Whether the sign-in asks for the PIN: a desktop signs in on the lock itself, with the PIN's field or an arrow without one. @type {import("@lightstart/light/signals").Signal<boolean>} */
  pinNeeded = signal(true);
  packageShown = signal(false);
  /** The lock dissolving over the home as it opens (styles/lock.css), still locked until it is gone. @type {import("@lightstart/light/signals").Signal<boolean>} */
  leaving = signal(false);
  /** The shell's own lock shows instead of the package's (none chosen, none answering). @type {import("@lightstart/light/signals").Signal<boolean>} */
  fellBack = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<{ state: "shown" | "wrong" | "cancelled" | "done" } | null>} */
  pinEvent = signal(/** @type {{ state: "shown" | "wrong" | "cancelled" | "done" } | null} */ (null));

  /** @type {(() => void) | null} */
  _layer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _typing = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _shake = null;
  /** @type {ReturnType<typeof setInterval> | null} */
  _countdown = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _open = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _leaving = null;
  _lockedAtStart = false;
  /** What the backend granted under the lock now up: `lock()` puts a new one, so an answer to a call asked before it opens nothing. @type {{ open: boolean }} */
  _grant = { open: false };
  /** The secret in force as `proceed()` last heard it from identity: the keypad takes up to its longest and tries from its shortest; null when identity did not say. @type {SecretKind | null} */
  _secret = null;

  constructor() {
    super("lock");
  }

  async _unlockAfterBoot() {
    const { default: boot } = await import("./boot.js");
    const waiting = effect(() => {
      if (!boot.done.value) return;
      const timer = setTimeout(() => void this.unlock(), 1400);
      this.$own(() => clearTimeout(timer));
    });
    this.$own(() => waiting.dispose());
  }

  connected() {
    this._layer = navigation.layer({
      priority: LOCK_PRIORITY,
      back: () => {
        if (!this.locked.value) return false;
        if (this.pinShown.value) this.cancelPin();
        return true;
      },
      home: () => {
        if (this.locked.value && this.pinShown.value) this.cancelPin();
      },
    });
    this.$own(() => {
      this._clearTimers();
      this._layer?.();
    });
    if (app.args.string("unlock") === "auto") void this._unlockAfterBoot();
    const signing = effect(() => {
      if (this.locked.value && system.mode.value === "desktop") void this.proceed().then((answer) => (this.pinNeeded.value = answer === "pin"));
    });
    this.$own(() => signing.dispose());
    return null;
  }

  /** Shows the lock at once, then tells the backend; the lock stays up whatever that call answers or throws. @returns {void} */
  lock() {
    this._stopLeaving();
    this._showFace();
    // Locking a lock already up (the power key while locked) keeps what it shows: the package said
    // it was shown once and will not again, so forgetting it would read as a package that failed.
    if (!this.locked.value) {
      this.packageShown.value = false;
      this.fellBack.value = false;
    }
    this._grant = { open: false };
    this.locked.value = true;
    void backend()
      .call.lock()
      .catch(() => {});
  }

  /** @returns {void} */
  lockAtStart() {
    if (this._lockedAtStart) return;
    this._lockedAtStart = true;
    this.lock();
  }

  /** Opens at once when the backend granted it under this lock, asking it with no PIN when nothing has. @returns {Promise<void>} */
  async unlock() {
    if (!this.locked.value || !(await this._granted())) return;
    this._stopLeaving();
    this._showFace();
    this.locked.value = false;
  }

  askPin() {
    this._showFace();
    this.pinShown.value = true;
    this._emitPin("shown");
  }

  cancelPin() {
    this._showFace();
    this._emitPin("cancelled");
  }

  /**
   * The lock screen's face asked to open: in when there is no PIN, else the keypad. Answers which.
   * @returns {Promise<"open" | "pin">}
   */
  async go() {
    const answer = await this.proceed();
    this.pinNeeded.value = answer === "pin";
    if (system.mode.value === "desktop") {
      this.askPin();
      return "pin";
    }
    if (answer === "unlock") {
      this._waitOpened();
      return "open";
    }
    this.askPin();
    return "pin";
  }

  /**
   * A package finished leaving after `go()` answered "open". Nothing else unlocks: a package that
   * calls this without that answer (a PIN still wanted, or no unlock asked) changes nothing.
   * @returns {boolean} whether it started opening
   */
  opened() {
    if (this._open === null) return false;
    this._clearOpen();
    void this.leave();
    return true;
  }

  /**
   * Opens the lock the way a person sees it, once the backend granted it: it dissolves over the
   * home, which settles in beneath it, and unlocks once it is gone (DISSOLVE_MS).
   * @returns {Promise<void>}
   */
  async leave() {
    if (!(await this._granted()) || !this.locked.value || this.leaving.value) return;
    this.leaving.value = true;
    this._leaving = setTimeout(() => {
      this._leaving = null;
      this.leaving.value = false;
      void this.unlock();
    }, DISSOLVE_MS);
  }

  shown() {
    this.packageShown.value = true;
  }

  /** @param {"shown" | "wrong" | "cancelled" | "done"} state */
  _emitPin(state) {
    this.pinEvent.value = { state };
  }

  _waitOpened() {
    this._clearOpen();
    this._open = setTimeout(() => {
      this._open = null;
      void this.leave();
    }, 1000);
  }

  _stopLeaving() {
    if (this._leaving !== null) clearTimeout(this._leaving);
    this._leaving = null;
    this.leaving.value = false;
  }

  _clearOpen() {
    if (this._open === null) return;
    clearTimeout(this._open);
    this._open = null;
  }

  /**
   * Past the face: in when identity says no secret is set, else the keypad. Answers which.
   * @returns {Promise<"unlock" | "pin">}
   */
  async proceed() {
    try {
      this._secret = await backend().call.secretKind();
      return this._secret.kind === "none" ? "unlock" : "pin";
    } catch {
      this._secret = null;
      return "pin";
    }
  }

  /** @param {string} digit */
  pressDigit(digit) {
    if (this.pinBusy.value || this.pinWaiting.value) return;
    this.pinError.value = "";
    if (this._secret === null || this.pinDigits.value.length >= this._secret.max) return;
    this.pinDigits.value = pinAppend(this.pinDigits.value, digit, this._secret.max);
    if (this._typing !== null) clearTimeout(this._typing);
    this._typing = setTimeout(() => void this._attempt(), PIN_PAUSE);
  }

  /** The desktop's sign-in button: with no PIN it opens, else it tries the digits typed. @returns {void} */
  signIn() {
    if (this.pinNeeded.value) {
      this.submitPin();
      return;
    }
    this._emitPin("done");
    void this.leave();
  }

  /** Enter: try the digits typed so far now, without waiting for the pause. @returns {void} */
  submitPin() {
    if (this.pinBusy.value || this.pinWaiting.value || this.pinDigits.value.length === 0) return;
    if (this._typing !== null) clearTimeout(this._typing);
    void this._attempt();
  }

  backspace() {
    if (this.pinBusy.value || this.pinWaiting.value) return;
    this.pinError.value = "";
    if (this._typing !== null) clearTimeout(this._typing);
    this._typing = null;
    this.pinDigits.value = pinBackspace(this.pinDigits.value);
  }

  async _attempt() {
    this._typing = null;
    if (this.pinBusy.value || this.pinWaiting.value || this._secret === null || this.pinDigits.value.length < this._secret.min) return;
    this.pinBusy.value = true;
    this.pinError.value = "";
    this._done(await this._ask(this.pinDigits.value));
  }

  /** @returns {Promise<boolean>} whether the backend granted opening under this lock, asked with no PIN when it had not */
  async _granted() {
    const grant = this._grant;
    if (!grant.open) await this._ask("");
    return grant === this._grant && grant.open;
  }

  /**
   * @param {string} pin
   * @returns {Promise<Unlock | null>} null when the call threw, its message then in `pinError`
   */
  async _ask(pin) {
    const grant = this._grant;
    try {
      const answer = await backend().call.unlock(pin);
      if (answer.ok) grant.open = true;
      return answer;
    } catch (error) {
      this.pinError.value = messageOf(error);
      return null;
    }
  }

  /** @param {Unlock | null} result */
  _done(result) {
    this.pinBusy.value = false;
    if (result === null) {
      this.pinDigits.value = "";
      return;
    }
    if (result.ok) {
      this.pinDigits.value = "";
      this._emitPin("done");
      void this.leave();
      return;
    }
    const wait = typeof result.wait === "number" ? result.wait : 0;
    if (wait > 0) {
      this._waitOut(wait);
      return;
    }
    this._wrong();
  }

  /** @param {number} seconds */
  _waitOut(seconds) {
    this.pinWaiting.value = true;
    this.pinBusy.value = false;
    this.pinDigits.value = "";
    let left = Math.max(1, Math.ceil(seconds));
    this.pinError.value = waitText(left);
    this._countdown = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        this._clearCountdown();
        this.pinWaiting.value = false;
        this.pinError.value = "";
        return;
      }
      this.pinError.value = waitText(left);
    }, 1000);
  }

  _wrong() {
    this.pinError.value = t("lock.pin.wrong");
    this.pinWrong.value = true;
    this._emitPin("wrong");
    this._shake = setTimeout(() => {
      this._shake = null;
      this.pinWrong.value = false;
      this.pinDigits.value = "";
    }, system.reducedMotion.peek() ? 0 : 150);
  }

  _showFace() {
    this._clearTimers();
    this.pinShown.value = false;
    this.pinDigits.value = "";
    this.pinBusy.value = false;
    this.pinWaiting.value = false;
    this.pinWrong.value = false;
    this.pinError.value = "";
  }

  _clearCountdown() {
    if (this._countdown === null) return;
    clearInterval(this._countdown);
    this._countdown = null;
  }

  _clearTimers() {
    if (this._typing !== null) clearTimeout(this._typing);
    if (this._shake !== null) clearTimeout(this._shake);
    this._clearOpen();
    this._clearCountdown();
    this._typing = null;
    this._shake = null;
  }
}

export default new Lock();
