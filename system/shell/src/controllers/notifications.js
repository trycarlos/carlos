import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import preferences from "./preferences.js";
import system from "./system.js";

/**
 * A notice: from an app, with a title, a first line of text, what a tap opens, and up to two
 * actions. One banner shows at a time on a phone, for five seconds (ten with actions); a desktop
 * shows up to three toasts from the tray for the same times. The list keeps the last fifty, seen or
 * not, for quick settings and the tray, until they are opened or dismissed. Do not disturb keeps them in the list without a banner or a toast,
 * except a notice that answers what the person just did (`answer`: a screenshot taken).
 * @typedef {{ label: string, run: () => void, primary: boolean }} NoticeAction
 * @typedef {{ id: string, app: string, appName: string, title: string, text: string, onOpen: (() => void) | null, actions: NoticeAction[], record: import("../../../backend/contract.ts").App | null, answer: boolean }} Notice
 * @typedef {{ app?: string, appName?: string, title?: string, text?: string, onOpen?: () => void, actions?: { label?: string, run?: () => void, primary?: boolean }[], record?: import("../../../backend/contract.ts").App | null, answer?: boolean }} NoticeOptions
 */

const SHOW_MS = 5000;
const SHOW_ACTIONS_MS = 10000;
const MAX_ACTIONS = 2;
const LIMIT = 50;
const MAX_TOASTS = 3;

class Notifications extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Notice[]>} */
  items = signal(/** @type {Notice[]} */ ([]));
  /** The notice showing as a banner, or null. @type {import("@lightstart/light/signals").Signal<Notice | null>} */
  banner = signal(/** @type {Notice | null} */ (null));
  /** The notices showing as desktop toasts, oldest first, up to three. @type {import("@lightstart/light/signals").Signal<Notice[]>} */
  toasts = signal(/** @type {Notice[]} */ ([]));
  quiet = computed(() => preferences.saved.value?.quiet === true);
  /** @type {string[]} */
  _pending = [];
  /** @type {ReturnType<typeof setTimeout> | null} */
  _timer = null;
  /** @type {Map<string, ReturnType<typeof setTimeout>>} */
  _toastTimers = new Map();
  _seq = 0;

  constructor() {
    super("notifications");
  }

  connected() {
    this.$own(() => {
      if (this._timer !== null) clearTimeout(this._timer);
      for (const timer of this._toastTimers.values()) clearTimeout(timer);
      this._toastTimers.clear();
    });
    return null;
  }

  /**
   * @param {NoticeOptions} [options]
   * @returns {string} the notice's id
   */
  notify(options = {}) {
    /** @type {NoticeAction[]} */
    const actions = [];
    for (const entry of options.actions ?? []) {
      if (actions.length >= MAX_ACTIONS || typeof entry.run !== "function") continue;
      actions.push({ label: String(entry.label ?? ""), run: entry.run, primary: entry.primary === true });
    }
    const notice = {
      id: "n" + String(++this._seq),
      app: typeof options.app === "string" && options.app.length > 0 ? options.app : "files",
      appName: typeof options.appName === "string" ? options.appName : "",
      title: String(options.title ?? ""),
      text: String(options.text ?? "").split("\n")[0],
      onOpen: typeof options.onOpen === "function" ? options.onOpen : null,
      actions,
      record: options.record ?? null,
      answer: options.answer === true,
    };
    this.items.value = [notice, ...this.items.value].slice(0, LIMIT);
    if (this.quiet.value && !notice.answer) {
      this._pump();
      return notice.id;
    }
    if (this._desktop()) this._showToast(notice);
    else this._pending.push(notice.id);
    this._pump();
    return notice.id;
  }

  /** Whether the page is a desktop, where a notice comes as a toast from the tray rather than a banner. @returns {boolean} */
  _desktop() {
    return system.size.value !== "compact";
  }

  /** @param {Notice} notice */
  _showToast(notice) {
    const next = [...this.toasts.value, notice];
    while (next.length > MAX_TOASTS) {
      const gone = next.shift();
      if (gone !== undefined) this._clearToastTimer(gone.id);
    }
    this.toasts.value = next;
    this._armToast(notice);
  }

  /** @param {Notice} notice */
  _armToast(notice) {
    this._clearToastTimer(notice.id);
    this._toastTimers.set(notice.id, setTimeout(() => this._timedOut(notice), notice.actions.length > 0 ? SHOW_ACTIONS_MS : SHOW_MS));
  }

  /** @param {string} id */
  _clearToastTimer(id) {
    const timer = this._toastTimers.get(id);
    if (timer === undefined) return;
    clearTimeout(timer);
    this._toastTimers.delete(id);
  }

  /** @param {string} id */
  _removeToast(id) {
    this._clearToastTimer(id);
    this.toasts.value = this.toasts.value.filter((notice) => notice.id !== id);
  }

  /** A toast is under the pointer: keep it until it leaves. @param {string} id */
  holdToast(id) {
    this._clearToastTimer(id);
  }

  /** The pointer left a toast: give it its full time again. @param {string} id */
  releaseToast(id) {
    const notice = this.toasts.value.find((item) => item.id === id);
    if (notice !== undefined && (!this.quiet.value || notice.answer)) this._armToast(notice);
  }

  _clearToasts() {
    for (const timer of this._toastTimers.values()) clearTimeout(timer);
    this._toastTimers.clear();
    this.toasts.value = [];
  }

  _pump() {
    if (this.banner.value !== null) return;
    while (this._pending.length > 0) {
      const id = this._pending.shift();
      const notice = this.items.value.find((item) => item.id === id);
      if (notice === undefined || system.size.value !== "compact" || (this.quiet.value && !notice.answer)) continue;
      this.banner.value = notice;
      this._timer = setTimeout(() => this._timedOut(notice), notice.actions.length > 0 ? SHOW_ACTIONS_MS : SHOW_MS);
      return;
    }
  }

  /**
   * Its time on the screen is over: it stays in the list, for it may not have been seen, unless it
   * answered what the person had just done.
   * @param {Notice} notice
   */
  _timedOut(notice) {
    if (notice.answer) {
      this.dismiss(notice.id);
      return;
    }
    this._removeToast(notice.id);
    if (this.banner.value?.id === notice.id) this._hideBanner();
  }

  /** @param {string} id */
  dismiss(id) {
    this.items.value = this.items.value.filter((item) => item.id !== id);
    this._pending = this._pending.filter((pending) => pending !== id);
    this._removeToast(id);
    if (this.banner.value?.id === id) this._hideBanner();
  }

  /** Takes the banner off the screen and leaves its notice in the list (a screenshot about to be taken). @returns {void} */
  clearBanner() {
    if (this.banner.value !== null) this._hideBanner();
  }

  _hideBanner() {
    if (this._timer !== null) clearTimeout(this._timer);
    this._timer = null;
    this.banner.value = null;
    setTimeout(() => this._pump(), 150);
  }

  /** @param {Notice} notice */
  open(notice) {
    notice.onOpen?.();
    this.dismiss(notice.id);
  }

  /**
   * @param {Notice} notice
   * @param {NoticeAction} action
   */
  act(notice, action) {
    try {
      action.run();
    } finally {
      this.dismiss(notice.id);
    }
  }

  /** @param {boolean} on */
  async setQuiet(on) {
    await preferences.save({ quiet: on });
    if (on) {
      this._pending = [];
      this._clearToasts();
      if (this.banner.value !== null) this._hideBanner();
    }
  }

  clear() {
    this.items.value = [];
    this._pending = [];
    this._clearToasts();
    if (this.banner.value !== null) this._hideBanner();
  }
}

export default new Notifications();
