/**
 * @file The desktop's keyboard shortcuts and the Alt-Tab switcher. The backend sends a `shortcut`
 * event for the session's own bindings (Super+Left and the rest), and the page's document sends the
 * same keys when the shell itself has the focus (the Browser, a browser tab). A shortcut affects the
 * desktop only, except Lock, which works everywhere. Alt-Tab opens a row of the open windows in
 * most-recently-used order; releasing Alt takes the chosen one, Escape leaves it, a click takes the
 * one clicked.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import desktop from "./desktop.js";
import lock from "./lock.js";
import navigation, { LAYER } from "./navigation.js";
import system from "./system.js";
import windows from "./windows.js";
import apps from "./apps.js";
import { backend } from "../lib/backend/index.js";

/** @import { Win } from "./windows.js" */

/**
 * Listen to a backend event by name, including one the contract has not declared yet.
 * @param {string} name
 * @param {(value: unknown) => void} fn
 * @returns {() => void}
 */
const onBackend = (name, fn) =>
  /** @type {(name: string, fn: (value: unknown) => void) => () => void} */ (/** @type {unknown} */ (backend().on))(name, fn);

class Shortcuts extends Controller {
  /** Whether the Alt-Tab row is up. @type {import("@lightstart/light/signals").Signal<boolean>} */
  switching = signal(false);
  /** The chosen item in the row. @type {import("@lightstart/light/signals").Signal<number>} */
  index = signal(0);
  /** The open windows in most-recently-used order, minimised ones too. @type {import("@lightstart/light/signals").Computed<Win[]>} */
  targets = computed(() => {
    const list = windows.list.value.filter((win) => win.workspace === windows.workspace.value);
    const order = windows.mru.value;
    const ids = [...order.filter((id) => list.some((win) => win.id === id)), ...list.map((win) => win.id).filter((id) => !order.includes(id))];
    return ids.map((id) => list.find((win) => win.id === id)).filter((win) => win !== undefined);
  });

  /** @type {(() => void) | null} */
  _layer = null;
  /** The windows Show the desktop put away, to bring back on the next press. @type {string[]} */
  _hidden = [];

  constructor() {
    super("shortcuts");
  }

  connected() {
    this.$own(onBackend("shortcut", (value) => this.dispatch(value)));
    this.$own(() => this._closeSwitch());
    return null;
  }

  /**
   * Do what a backend shortcut names.
   * @param {unknown} value
   */
  dispatch(value) {
    const name = typeof value === "string" ? value : typeof value === "object" && value !== null && "name" in value && typeof value.name === "string" ? value.name : "";
    if (name === "lock") {
      lock.lock();
      return;
    }
    if (system.size.value === "compact") return;
    if (name === "switch-next") this.switchNext();
    else if (name === "switch-prev") this.switchPrev();
    else if (name === "start") desktop.toggle();
    else if (name === "show-desktop") this.showDesktop();
    else if (name === "snap-left") this._snap("left");
    else if (name === "snap-right") this._snap("right");
    else if (name === "maximize") {
      const id = windows.focused.value;
      if (id !== null) windows.maximize(id);
    } else if (name === "restore") this.restoreFocused();
    else if (name === "close-window") this._closeFocused();
    else if (name === "files") desktop.launch("files");
    else if (/^workspace-[1-4]$/.test(name)) windows.switchWorkspace(Number(name.slice(-1)));
    else if (/^move-to-[1-4]$/.test(name)) windows.moveFocusedTo(Number(name.slice(-1)));
    else if (name === "workspace-prev") windows.nextWorkspace(-1);
    else if (name === "workspace-next") windows.nextWorkspace(1);
    else if (name === "toggle-tiling") windows.cycleTiling();
    else if (name === "arrange-grid") windows.arrange("grid");
  }

  /** @param {KeyboardEvent} event */
  onKeyDown = (event) => {
    if (this.switching.value) {
      if (event.key === "Escape") {
        event.preventDefault();
        this.switchCancel();
        return;
      }
      if (event.key === "Tab" && event.altKey) {
        event.preventDefault();
        if (event.shiftKey) this.switchPrev();
        else this.switchNext();
        return;
      }
    }
    const target = event.target;
    if (target instanceof Element && target.closest("input, textarea, [contenteditable]") !== null) return;
    if (event.altKey && event.key === "Tab") {
      event.preventDefault();
      if (event.shiftKey) this.switchPrev();
      else this.switchNext();
      return;
    }
    if (event.metaKey && event.ctrlKey && !event.altKey) {
      if (system.mode.value !== "desktop") return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        windows.nextWorkspace(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        windows.nextWorkspace(1);
      }
      return;
    }
    if (event.metaKey && !event.ctrlKey && !event.altKey) {
      const key = event.key.toLowerCase();
      if (key === "l") {
        event.preventDefault();
        lock.lock();
        return;
      }
      if (system.mode.value !== "desktop") return;
      if (key === "d") {
        event.preventDefault();
        this.showDesktop();
      } else if (key === "e") {
        event.preventDefault();
        desktop.launch("files");
      } else if (/^[1-4]$/.test(key)) {
        event.preventDefault();
        if (event.shiftKey) windows.moveFocusedTo(Number(key));
        else windows.switchWorkspace(Number(key));
      } else if (key === "t") {
        event.preventDefault();
        windows.cycleTiling();
      } else if (key === "g") {
        event.preventDefault();
        windows.arrange("grid");
      } else if (key === "arrowleft") {
        event.preventDefault();
        this._snap("left");
      } else if (key === "arrowright") {
        event.preventDefault();
        this._snap("right");
      } else if (key === "arrowup") {
        event.preventDefault();
        this.dispatch("maximize");
      } else if (key === "arrowdown") {
        event.preventDefault();
        this.restoreFocused();
      }
    } else if (system.size.value !== "compact" && event.altKey && event.key === "F4") {
      event.preventDefault();
      this._closeFocused();
    }
  };

  /** @param {KeyboardEvent} event */
  onKeyUp = (event) => {
    if (this.switching.value && event.key === "Alt") this.switchCommit();
  };

  /** @param {"left" | "right"} edge */
  _snap(edge) {
    const id = windows.focused.value;
    if (id !== null) windows.snap(id, edge);
  }

  _closeFocused() {
    const id = windows.focused.value;
    if (id !== null) windows.close(id);
  }

  restoreFocused() {
    const id = windows.focused.value;
    if (id === null) return;
    const win = windows.list.value.find((entry) => entry.id === id);
    if (win === undefined) return;
    if (win.maximized || (win.snapped ?? null) !== null) windows.restore(id);
    else windows.minimize(id);
  }

  showDesktop() {
    const open = windows.list.value.filter((win) => !win.minimized);
    if (open.length > 0) {
      this._hidden = open.map((win) => win.id);
      windows.minimizeAll();
      return;
    }
    const live = new Set(windows.list.value.map((win) => win.id));
    const back = this._hidden.filter((id) => live.has(id));
    this._hidden = [];
    for (const id of back) windows.unminimize(id);
    const top = back[back.length - 1];
    if (top !== undefined) windows.focus(top);
  }

  switchNext() {
    this._step(1);
  }

  switchPrev() {
    this._step(-1);
  }

  /** @param {number} delta */
  _step(delta) {
    const count = this.targets.value.length;
    if (count === 0) return;
    if (!this.switching.value) {
      this.switching.value = true;
      this.index.value = Math.min(1, count - 1);
      this._layer = navigation.layer({
        priority: LAYER.switcher,
        back: () => {
          if (!this.switching.value) return false;
          this.switchCancel();
          return true;
        },
        home: () => this.switchCancel(),
      });
      return;
    }
    this.index.value = (this.index.value + delta + count) % count;
  }

  /** @param {number} index */
  switchChoose(index) {
    this.index.value = index;
    this.switchCommit();
  }

  switchCommit() {
    if (!this.switching.value) return;
    const chosen = this.targets.value[this.index.value];
    this._closeSwitch();
    if (chosen !== undefined) windows.focus(chosen.id);
  }

  switchCancel() {
    if (!this.switching.value) return;
    this._closeSwitch();
  }

  _closeSwitch() {
    this._layer?.();
    this._layer = null;
    this.switching.value = false;
  }
}

/**
 * Open or bring forward the taskbar app at a 1-based position: the shell's own apps, in the order
 * the taskbar draws them.
 * @param {number} position
 * @returns {boolean} whether there is such an app
 */
export const launchTaskbar = (position) => {
  const app = apps.shell.value[position - 1];
  if (app === undefined) return false;
  if (windows.list.value.some((win) => win.id === app.id)) windows.focus(app.id);
  else windows.open(app.id);
  return true;
};

export default new Shortcuts();
