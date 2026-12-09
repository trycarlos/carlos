import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import app from "../app.js";
import navigation from "./navigation.js";
import system from "./system.js";
import { backend } from "../lib/backend/index.js";
import { t } from "@lightstart/i18n";
import { PIN_MAX, PIN_MIN, PIN_PAUSE, pinAppend, pinBackspace, waitText } from "../lib/lock.js";

/** @import { Unlock } from "../../../contract.ts" */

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

  constructor() {
    super("lock");
  }

  async _unlockAfterBoot() {
    const { default: boot } = await import("./boot.js");
    const waiting = effect(() => {
      if (!boot.done.value) return;
      const timer = setTimeout(() => this.unlock(), 1400);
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

  lock() {
    this._stopLeaving();
    this._showFace();
    // Locking a lock already up (the power key while locked) keeps what it shows: the package said
    // it was shown once and will not again, so forgetting it would read as a package that failed.
    if (!this.locked.value) {
      this.packageShown.value = false;
      this.fellBack.value = false;
    }
    this.locked.value = true;
  }

  /** @returns {void} */
  lockAtStart() {
    if (this._lockedAtStart) return;
    this._lockedAtStart = true;
    this.lock();
  }

  unlock() {
    if (!this.locked.value) return;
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
   * @returns {boolean} whether it unlocked
   */
  opened() {
    if (this._open === null) return false;
    this._clearOpen();
    this.leave();
    return true;
  }

  /**
   * Opens the lock the way a person sees it: it dissolves over the home, which settles in beneath
   * it, and unlocks once it is gone (DISSOLVE_MS). `unlock` itself is at once.
   * @returns {void}
   */
  leave() {
    if (!this.locked.value || this.leaving.value) return;
    this.leaving.value = true;
    this._leaving = setTimeout(() => {
      this._leaving = null;
      this.leaving.value = false;
      this.unlock();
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
      this.leave();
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
   * Past the face: in when there is no PIN, else the keypad. Answers which.
   * @returns {Promise<"unlock" | "pin">}
   */
  async proceed() {
    try {
      const required = await backend().call.pinRequired();
      return required === false ? "unlock" : "pin";
    } catch {
      return "pin";
    }
  }

  /** @param {string} digit */
  pressDigit(digit) {
    if (this.pinBusy.value || this.pinWaiting.value) return;
    this.pinError.value = "";
    if (this.pinDigits.value.length >= PIN_MAX) return;
    this.pinDigits.value = pinAppend(this.pinDigits.value, digit);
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
    this.leave();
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
    if (this.pinBusy.value || this.pinWaiting.value || this.pinDigits.value.length < PIN_MIN) return;
    this.pinBusy.value = true;
    this.pinError.value = "";
    try {
      this._done(await backend().call.unlock(this.pinDigits.value));
    } catch {
      this._done(null);
    }
  }

  /** @param {Unlock | null} result */
  _done(result) {
    this.pinBusy.value = false;
    if (result !== null && result.ok === true) {
      this.pinDigits.value = "";
      this._emitPin("done");
      this.leave();
      return;
    }
    const wait = result !== null && typeof result.wait === "number" ? result.wait : 0;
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
