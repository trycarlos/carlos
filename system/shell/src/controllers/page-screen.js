/**
 * @file The whole page's full screen (not the app-level `windows.fullscreen`): offered in a browser
 * tab where the Fullscreen API exists and no controlled frames do, with keyboard lock while it is
 * held. `attach/page-screen.js` owns the DOM calls and the browser events; the state here follows
 * `fullscreenchange`.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import notifications from "./notifications.js";
import system from "./system.js";
import { canPageFullScreen } from "../lib/page-screen.js";

/**
 * @typedef {{ enter: () => void, leave: () => void }} PageScreenActions
 */

class PageScreen extends Controller {
  /** Whether the browser allows the page to go full screen. @type {import("@lightstart/light/signals").Signal<boolean>} */
  allowed = signal(false);
  /** Whether the page's document is full screen now. @type {import("@lightstart/light/signals").Signal<boolean>} */
  active = signal(false);
  /** Whether the page holds the keyboard lock while full screen. @type {import("@lightstart/light/signals").Signal<boolean>} */
  keyboardLocked = signal(false);
  /** Whether full screen is offered here: a browser tab, not controlled frames, with the API. @type {import("@lightstart/light/signals").Computed<boolean>} */
  offered = computed(() => canPageFullScreen({ controlledFrames: system.controlledFrames.value, fullscreenEnabled: this.allowed.value }));
  /** @type {PageScreenActions | null} */
  _actions = null;

  constructor() {
    super("page-screen");
  }

  /** @param {PageScreenActions | null} actions */
  useActions(actions) {
    this._actions = actions;
  }

  /** @param {boolean} value */
  setAllowed(value) {
    this.allowed.value = value;
  }

  /** @param {boolean} value */
  setActive(value) {
    this.active.value = value;
  }

  /** @param {boolean} value */
  setKeyboardLocked(value) {
    const was = this.keyboardLocked.peek();
    this.keyboardLocked.value = value;
    if (value && !was && this.active.peek()) {
      notifications.notify({
        app: "settings",
        appName: "carlOS",
        title: t("shell.pageScreen.escape"),
      });
    }
  }

  enter() {
    if (!this.offered.peek()) return;
    this._actions?.enter();
  }

  leave() {
    this._actions?.leave();
  }

  toggle() {
    if (!this.offered.peek()) return;
    if (this.active.peek()) this.leave();
    else this.enter();
  }
}

export default new PageScreen();
