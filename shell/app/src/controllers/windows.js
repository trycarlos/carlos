/**
 * @file The windows controller.
 *
 * - `area`: the desktop area's size, for centring a new window.
 * - `departure`: how the windows view takes the front app away on Home (the shrink into its tile); without one they just go.
 * - `front`: the app showing in front, or null when none does (Start, on a phone).
 * - `covered`: whether a window covers the whole screen, so what is behind it need not be drawn.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import system from "./system.js";
import { appById } from "../lib/apps.js";

/** @import { WindowEntry } from "../lib/installed.js" */

/**
 * An open window. On a phone each is the whole screen and only the one in front shows; on a
 * desktop it is placed, sized, maximised or minimised.
 * @typedef {{ id: string, title: string, minimized: boolean, maximized: boolean, asleep?: boolean, z: number, x: number, y: number, width: number, height: number, route?: string | null }} Win
 */

class Windows extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Win[]>} */
  list = signal(/** @type {Win[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  focused = signal(/** @type {string | null} */ (null));
  area = signal({ width: 1440, height: 900 });
  /** @type {Map<string, () => boolean>} */
  backs = new Map();
  /** @type {((id: string, then: () => void) => void) | null} */
  departure = null;

  front = computed(() => {
    const id = this.focused.value;
    const win = this.list.value.find((entry) => entry.id === id);
    return win === undefined || win.minimized ? null : id;
  });

  covered = computed(() => this.list.value.some((win) => !win.minimized && (win.maximized || system.size.value === "compact")));

  _z = 10;

  constructor() {
    super("windows");
  }

  connected() {
    this.$own(navigation.layer({
      priority: LAYER.app,
      back: () => {
        const id = this.front.value;
        if (id === null) return false;
        const own = this.backs.get(id);
        if (own !== undefined && own()) return true;
        return false;
      },
    }));
    this.$own(navigation.onHome(() => {
      const id = this.front.value;
      if (id !== null && this.departure !== null) this.departure(id, () => this.minimizeAll());
      else this.minimizeAll();
    }));
    return null;
  }

  /**
   * @param {string} id
   * @param {Partial<Win>} changes
   */
  _edit(id, changes) {
    this.list.value = this.list.value.map((win) => (win.id === id ? { ...win, ...changes } : win));
  }

  /**
   * Opens an app's window, or brings it to the front when it is open. A shell app is looked up by
   * its id; an installed app is handed its window entry and keeps its `app:<id>` id.
   * @param {string} id
   * @param {WindowEntry} [entry]
   * @returns {boolean} whether there is such an app
   */
  open(id, entry) {
    const shell = entry === undefined ? appById(id) : null;
    const app = entry ?? (shell === null ? null : {
      name: shell.name,
      width: shell.window?.width ?? 1200,
      height: shell.window?.height ?? 860,
      maximized: shell.maximized === true,
    });
    if (app === null || app === undefined) return false;
    if (this.list.value.some((win) => win.id === id)) {
      if (entry?.route !== undefined) this._edit(id, { route: entry.route });
      this.focus(id);
      return true;
    }
    const area = this.area.value;
    const width = Math.min(app.width, area.width);
    const height = Math.min(app.height, area.height);
    this.list.value = [...this.list.value, {
      id,
      title: app.name,
      minimized: false,
      maximized: app.maximized === true,
      z: ++this._z,
      x: Math.max(0, Math.round((area.width - width) / 2)),
      y: Math.max(0, Math.round((area.height - height) / 2) - 30),
      width,
      height,
      route: app.route,
    }];
    this.focused.value = id;
    return true;
  }

  /** @param {string} id */
  focus(id) {
    if (!this.list.value.some((win) => win.id === id)) return;
    this._edit(id, { minimized: false, asleep: false, z: ++this._z });
    this.focused.value = id;
  }

  /**
   * Let a window's frame go while it stays in the list. Never the one in front.
   * @param {string} id
   * @returns {boolean} whether it went to sleep
   */
  sleep(id) {
    if (!id.startsWith("app:")) return false;
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined || win.asleep === true || this.front.value === id) return false;
    this._edit(id, { asleep: true });
    return true;
  }

  /**
   * @param {string} id
   * @param {string | null} route
   */
  setRoute(id, route) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined || win.route === route) return;
    this._edit(id, { route });
  }

  /** @param {string} id */
  close(id) {
    this.list.value = this.list.value.filter((win) => win.id !== id);
    this.backs.delete(id);
    if (this.focused.value === id) this.focused.value = this.topVisible();
  }

  /** @param {string} id */
  minimize(id) {
    this._edit(id, { minimized: true });
    if (this.focused.value === id) this.focused.value = this.topVisible();
  }

  minimizeAll() {
    this.list.value = this.list.value.map((win) => ({ ...win, minimized: true }));
    this.focused.value = null;
  }

  /** @param {string} id */
  toggleMaximize(id) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win !== undefined) this._edit(id, { maximized: !win.maximized });
  }

  /**
   * @param {string} id
   * @param {{ x?: number, y?: number, width?: number, height?: number }} rect
   */
  place(id, rect) {
    this._edit(id, rect);
  }

  /**
   * @param {string} id
   * @param {string} title
   */
  setTitle(id, title) {
    this._edit(id, { title });
  }

  /**
   * What Back does inside an app (a pane to close, a page to go back to): answers true when it took
   * the press. The app's view sets it when it connects and the returned function clears it.
   * @param {string} id
   * @param {() => boolean} fn
   * @returns {() => void}
   */
  onBack(id, fn) {
    this.backs.set(id, fn);
    return () => {
      if (this.backs.get(id) === fn) this.backs.delete(id);
    };
  }

  /** @returns {string | null} */
  topVisible() {
    let best = /** @type {Win | null} */ (null);
    for (const win of this.list.value) if (!win.minimized && (best === null || win.z > best.z)) best = win;
    return best === null ? null : best.id;
  }

  home() {
    navigation.home();
  }

  back() {
    navigation.back();
  }

  async switcher() {
    const { default: switcher } = await import("./switcher.js");
    switcher.open();
  }
}

export default new Windows();
