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
import { MIN_HEIGHT, MIN_WIDTH, dragPlace } from "../lib/desktop.js";
import { restorePlace, snapRect } from "../lib/snap.js";

/** @import { WindowEntry } from "../lib/installed.js" */

/**
 * An open window. On a phone each is the whole screen and only the one in front shows; on a
 * desktop it is placed, sized, maximised or minimised. `restore` keeps the rectangle from before it
 * snapped or maximised, and `snapped` names the half it takes, so a drag can put it back.
 * @typedef {{ id: string, title: string, minimized: boolean, maximized: boolean, asleep?: boolean, snapped?: "left" | "right" | null, restore?: { x: number, y: number, width: number, height: number } | null, z: number, x: number, y: number, width: number, height: number, minWidth: number, minHeight: number, resizable: boolean, route?: string | null }} Win
 */

class Windows extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Win[]>} */
  list = signal(/** @type {Win[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  focused = signal(/** @type {string | null} */ (null));
  /** The open windows' ids, the one last in front first, for the desktop switcher. @type {import("@lightstart/light/signals").Signal<string[]>} */
  mru = signal(/** @type {string[]} */ ([]));
  area = signal({ width: 1440, height: 900 });
  /** @type {Map<string, () => boolean>} */
  backs = new Map();
  /** @type {Map<string, () => void>} */
  homes = new Map();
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
      minWidth: shell.window?.minWidth ?? MIN_WIDTH,
      minHeight: shell.window?.minHeight ?? MIN_HEIGHT,
      resizable: shell.window?.resizable !== false,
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
      snapped: null,
      restore: null,
      z: ++this._z,
      x: Math.max(0, Math.round((area.width - width) / 2)),
      y: Math.max(0, Math.round((area.height - height) / 2) - 30),
      width,
      height,
      minWidth: app.minWidth ?? MIN_WIDTH,
      minHeight: app.minHeight ?? MIN_HEIGHT,
      resizable: app.resizable !== false,
      route: app.route,
    }];
    this.mru.value = [id, ...this.mru.value.filter((entry) => entry !== id)];
    this.focused.value = id;
    return true;
  }

  /**
   * Opens an app from its icon: on a phone, an app already open starts again at its first page,
   * through its home hook; a desktop brings its window forward as it is. A route names a place,
   * so a deep link keeps the app where it was.
   * @param {string} id
   * @param {WindowEntry} [entry]
   * @returns {boolean} whether there is such an app
   */
  launch(id, entry) {
    const open = this.list.value.some((win) => win.id === id);
    const routed = entry?.route !== undefined;
    if (open && !routed && system.mode.value !== "desktop") this.homes.get(id)?.();
    return this.open(id, entry);
  }

  /** @param {string} id */
  focus(id) {
    if (!this.list.value.some((win) => win.id === id)) return;
    this._edit(id, { minimized: false, asleep: false, z: ++this._z });
    this.mru.value = [id, ...this.mru.value.filter((entry) => entry !== id)];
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
    this.homes.delete(id);
    this.mru.value = this.mru.value.filter((entry) => entry !== id);
    if (this.focused.value === id) this.focused.value = this.topVisible();
  }

  /** @param {string} id */
  minimize(id) {
    this._edit(id, { minimized: true });
    if (this.focused.value === id) this.focused.value = this.topVisible();
  }

  /** @param {string} id */
  unminimize(id) {
    this._edit(id, { minimized: false });
  }

  minimizeAll() {
    this.list.value = this.list.value.map((win) => ({ ...win, minimized: true }));
    this.focused.value = null;
  }

  /**
   * The window's own rectangle, without a snap or maximise on top of it.
   * @param {Win} win
   * @returns {{ x: number, y: number, width: number, height: number }}
   */
  rectOf(win) {
    return { x: win.x, y: win.y, width: win.width, height: win.height };
  }

  /** @param {string} id */
  maximize(id) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined || win.maximized || !win.resizable) return;
    const restore = win.restore ?? this.rectOf(win);
    this._edit(id, { maximized: true, snapped: null, restore });
  }

  /**
   * Snap a window to a half of the area, remembering the rectangle it had before.
   * @param {string} id
   * @param {"left" | "right"} edge
   */
  snap(id, edge) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined || !win.resizable) return;
    const restore = win.restore ?? this.rectOf(win);
    this._edit(id, { ...snapRect(edge, this.area.value), maximized: false, snapped: edge, restore });
  }

  /**
   * Put a snapped or maximised window back to the rectangle it had before; nothing happens to one
   * that is neither.
   * @param {string} id
   */
  restore(id) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined) return;
    if (!win.maximized && (win.snapped ?? null) === null && (win.restore ?? null) === null) return;
    const rect = win.restore ?? this.rectOf(win);
    this._edit(id, { ...rect, maximized: false, snapped: null, restore: null });
  }

  /**
   * Take a snapped or maximised window under the pointer: restore it there and answer its new
   * rectangle, so the drag can go on from there.
   * @param {string} id
   * @param {{ x: number, y: number }} pointer
   * @returns {{ x: number, y: number, width: number, height: number } | null}
   */
  grab(id, pointer) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined) return null;
    if (!win.maximized && (win.snapped ?? null) === null) return null;
    const restore = win.restore ?? this.rectOf(win);
    const placed = restorePlace(restore, pointer);
    const origin = dragPlace({ x: placed.x, y: placed.y }, 0, 0, this.area.value);
    this._edit(id, { x: origin.x, y: origin.y, width: placed.width, height: placed.height, maximized: false, snapped: null, restore: null });
    return { x: origin.x, y: origin.y, width: placed.width, height: placed.height };
  }

  /** @param {string} id */
  toggleMaximize(id) {
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined) return;
    if (win.maximized) this.restore(id);
    else this.maximize(id);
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

  /**
   * What the app returns to when it is opened from its icon on a phone: its first page. The app's
   * view or controller sets it when it connects and the returned function clears it.
   * @param {string} id
   * @param {() => void} fn
   * @returns {() => void}
   */
  onHome(id, fn) {
    this.homes.set(id, fn);
    return () => {
      if (this.homes.get(id) === fn) this.homes.delete(id);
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
