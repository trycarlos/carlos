/**
 * @file A short alert answering what the person just did (carlos-alert): one line of text at the
 * bottom of the screen and an optional action. One shows at a time and a new one replaces it; it
 * stays for four seconds, or six with an action. It is shown even with Do not disturb on and is
 * never kept in the notifications list.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";

/** @import { Signal } from "@lightstart/light/signals" */

/** How long an alert stays, in milliseconds. */
export const SHOW_MS = 4000;
/** How long an alert with an action stays, in milliseconds. */
export const SHOW_ACTION_MS = 6000;

/** @typedef {{ label: string, run: () => void }} AlertAction */
/** @typedef {{ id: number, text: string, action: AlertAction | null, tone: "error" | "info" }} Alert */

class Alerts extends Controller {
  /** The alert showing, or null. @type {Signal<Alert | null>} */
  current = signal(/** @type {Alert | null} */ (null));
  _seq = 0;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _timer = null;

  constructor() {
    super("alerts");
  }

  connected() {
    this.$own(() => this._clearTimer());
    return null;
  }

  _clearTimer() {
    if (this._timer !== null) clearTimeout(this._timer);
    this._timer = null;
  }

  /**
   * Show an alert, replacing the one showing.
   * @param {string} text
   * @param {{ action?: { label: string, run: () => void }, tone?: "error" | "info" }} [options]
   * @returns {number} the alert's id
   */
  show(text, options = {}) {
    this._clearTimer();
    const action = typeof options.action?.run === "function"
      ? { label: String(options.action.label ?? ""), run: options.action.run }
      : null;
    const alert = {
      id: ++this._seq,
      text: String(text).split("\n")[0],
      action,
      tone: /** @type {"error" | "info"} */ (options.tone === "error" ? "error" : "info"),
    };
    this.current.value = alert;
    this._timer = setTimeout(() => {
      this._timer = null;
      if (this.current.value?.id === alert.id) this.current.value = null;
    }, action !== null ? SHOW_ACTION_MS : SHOW_MS);
    return alert.id;
  }

  /** Dismiss the alert showing. */
  dismiss() {
    this._clearTimer();
    this.current.value = null;
  }

  /** Run the alert's action, if it has one, and dismiss it. */
  act() {
    const alert = this.current.value;
    if (alert === null) return;
    try {
      alert.action?.run();
    } finally {
      if (this.current.value?.id === alert.id) this.dismiss();
    }
  }
}

export default new Alerts();
