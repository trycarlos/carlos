/**
 * @file The windows controller.
 *
 * - `area`: the desktop area's size, for centring a new window.
 * - `departure`: how the windows view takes the front app away on Home (the shrink into its tile); without one they just go.
 * - `front`: the app showing in front, or null when none does (Start, on a phone).
 * - `covered`: whether a window covers the whole screen, so what is behind it need not be drawn.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, effect, event, signal } from "@lightstart/light/signals";
import lock from "./lock.js";
import navigation, { LAYER } from "./navigation.js";
import preferences from "./preferences.js";
import system from "./system.js";
import { appById } from "../lib/apps.js";
import { MIN_HEIGHT, MIN_WIDTH, WORKSPACES, dragPlace } from "../lib/desktop.js";
import { arrange as layout, gapOf, isLayout } from "../lib/arrange.js";
import { restoredRect, restorePlace, snapRect } from "../lib/snap.js";

/** @import { WindowEntry } from "../lib/installed.js" */

/**
 * An open window. On a phone each is the whole screen and only the one in front shows; on a
 * desktop it is placed, sized, maximised or minimised. `restore` keeps the rectangle from before it
 * snapped or maximised, and `snapped` names the half it takes, so a drag can put it back. Every
 * window belongs to a workspace (1 to `WORKSPACES`).
 * @typedef {{ id: string, title: string, minimized: boolean, maximized: boolean, asleep?: boolean, snapped?: "left" | "right" | null, restore?: { x: number, y: number, width: number, height: number } | null, z: number, x: number, y: number, width: number, height: number, minWidth: number, minHeight: number, resizable: boolean, workspace: number, route?: string | null, routed?: number }} Win
 */

/** @typedef {"back" | "background" | "lock" | "app"} FullscreenExit */

class Windows extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Win[]>} */
  list = signal(/** @type {Win[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  focused = signal(/** @type {string | null} */ (null));
  /** The open windows' ids, the one last in front first, for the desktop switcher. @type {import("@lightstart/light/signals").Signal<string[]>} */
  mru = signal(/** @type {string[]} */ ([]));
  area = signal({ width: 1440, height: 900 });
  /** The workspace in front, 1 to `WORKSPACES`. @type {import("@lightstart/light/signals").Signal<number>} */
  workspace = signal(1);
  /** The window in fullscreen, or null: the shell's bars and the window's chrome go and its frame fills the screen. @type {import("@lightstart/light/signals").Signal<string | null>} */
  fullscreen = signal(/** @type {string | null} */ (null));
  /** When fullscreen ends by itself, the app and why, for the host API's event. @type {import("@lightstart/light/signals").Emitter<{ id: string, reason: FullscreenExit }>} */
  fullscreenExit = event();
  /** Each workspace's keep-tiling layout, by workspace: null (floating) or "grid", "main", "columns". @type {import("@lightstart/light/signals").Signal<(null | "grid" | "main" | "columns")[]>} */
  tilings = signal(/** @type {(null | "grid" | "main" | "columns")[]} */ (Array(WORKSPACES).fill(null)));
  /** The current workspace's keep-tiling layout. @type {import("@lightstart/light/signals").Computed<null | "grid" | "main" | "columns">} */
  tiling = computed(() => this.tilings.value[this.workspace.value - 1] ?? null);
  /** The gap between tiled windows, from the person's choices. @type {import("@lightstart/light/signals").Computed<number>} */
  gap = computed(() => gapOf(preferences.saved.value?.gap));
  /** @type {Map<string, () => boolean>} */
  backs = new Map();
  /** @type {Map<string, () => void>} */
  homes = new Map();
  /** @type {((id: string, then: () => void) => void) | null} */
  departure = null;

  front = computed(() => {
    const id = this.focused.value;
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined || win.minimized || win.workspace !== this.workspace.value) return null;
    return id;
  });

  covered = computed(() => this.list.value.some((win) => win.workspace === this.workspace.value && !win.minimized && (win.maximized || system.size.value === "compact")));

  _z = 10;
  /** The layout a workspace goes back to when tiling is turned on again. @type {null | "grid" | "main" | "columns"} */
  _lastTiling = null;

  constructor() {
    super("windows");
  }

  connected() {
    this.$own(navigation.layer({
      priority: LAYER.fullscreen,
      back: () => this.exitFullscreen("back"),
    }));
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
      const last = this._z;
      if (id !== null && this.departure !== null) this.departure(id, () => this.minimizeAll(last));
      else this.minimizeAll();
    }));
    let front = this.front.peek();
    const leavingFront = effect(() => {
      const now = this.front.value;
      if (now === front) return;
      front = now;
      if (this.fullscreen.peek() !== null && this.fullscreen.peek() !== now) this.exitFullscreen("background");
    });
    this.$own(() => leavingFront.dispose());
    let locked = lock.locked.peek();
    const locking = effect(() => {
      const now = lock.locked.value;
      if (now === locked) return;
      locked = now;
      if (now && this.fullscreen.peek() !== null) this.exitFullscreen("lock");
    });
    this.$own(() => locking.dispose());
    const retile = effect(() => {
      if (this.area.value.width >= 0 && this.gap.value >= 0) this._retile();
    });
    this.$own(() => retile.dispose());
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
    const open = this.list.value.find((win) => win.id === id);
    if (open !== undefined) {
      if (entry?.route !== undefined) this._edit(id, { route: entry.route, routed: (open.routed ?? 0) + 1 });
      if (system.mode.peek() === "desktop" && open.workspace !== this.workspace.peek()) this._setWorkspace(open.workspace);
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
      workspace: this.workspace.value,
      route: app.route,
      routed: 0,
    }];
    this.mru.value = [id, ...this.mru.value.filter((entry) => entry !== id)];
    this.focused.value = id;
    this._retile();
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
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined) return;
    if (system.mode.peek() === "desktop" && win.workspace !== this.workspace.peek()) this._setWorkspace(win.workspace);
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

  /**
   * Fill the screen with a window's frame, hiding the shell's bars and the window's chrome.
   * @param {string} id
   * @param {boolean} on
   * @returns {boolean} whether it is applied: the window is in front
   */
  setFullscreen(id, on) {
    if (this.front.peek() !== id) return false;
    if (on) this.fullscreen.value = id;
    else if (this.fullscreen.peek() === id) this.fullscreen.value = null;
    return true;
  }

  /**
   * Leave fullscreen by the shell's own doing and say why, for the app's `window.fullscreen` event.
   * @param {FullscreenExit} reason
   * @returns {boolean} whether an app was in fullscreen
   */
  exitFullscreen(reason) {
    const id = this.fullscreen.peek();
    if (id === null) return false;
    this.fullscreen.value = null;
    this.fullscreenExit.emit({ id, reason });
    return true;
  }

  /** @param {string} id */
  close(id) {
    if (this.fullscreen.peek() === id) this.exitFullscreen("app");
    this.list.value = this.list.value.filter((win) => win.id !== id);
    this.backs.delete(id);
    this.homes.delete(id);
    this.mru.value = this.mru.value.filter((entry) => entry !== id);
    if (this.focused.value === id) this.focused.value = this.topVisible();
    this._retile();
  }

  /** @param {string} id */
  minimize(id) {
    this._edit(id, { minimized: true });
    if (this.focused.value === id) this.focused.value = this.topVisible();
    this._retile();
  }

  /** @param {string} id */
  unminimize(id) {
    this._edit(id, { minimized: false });
    this._retile();
  }

  /**
   * Puts every window away. Home does it once its app has shrunk into its tile, so it names the
   * newest window there was when it was pressed: an app opened meanwhile stays.
   * @param {number} [last]
   */
  minimizeAll(last = this._z) {
    this.list.value = this.list.value.map((win) => (win.z > last ? win : { ...win, minimized: true }));
    this.focused.value = this.topVisible();
  }

  maximizeAll() {
    if (system.mode.peek() !== "desktop") return;
    const current = this.workspace.peek();
    this.list.value = this.list.value.map((win) => {
      if (win.workspace !== current || win.minimized || win.maximized || !win.resizable) return win;
      return { ...win, maximized: true, snapped: null, restore: win.restore ?? this.rectOf(win) };
    });
  }

  restoreAll() {
    if (system.mode.peek() !== "desktop") return;
    const current = this.workspace.peek();
    this.list.value = this.list.value.map((win) => {
      if (win.workspace !== current) return win;
      const rect = win.restore ?? this.rectOf(win);
      return { ...win, ...rect, minimized: false, maximized: false, snapped: null, restore: null };
    });
    this.focused.value = this.topVisible();
    this._retile();
  }

  /**
   * Give the current workspace's visible windows one arrangement. Each keeps the rectangle it had
   * before, so a later restore returns to it.
   * @param {"grid" | "columns" | "main" | "cascade"} kind
   */
  arrange(kind) {
    if (system.mode.peek() !== "desktop" || !isLayout(kind)) return;
    this._applyLayout(kind);
  }

  /** Turn keep-tiling on or off for the current workspace. @param {null | "grid" | "main" | "columns"} kind */
  setTiling(kind) {
    if (system.mode.peek() !== "desktop") return;
    const next = kind === "grid" || kind === "main" || kind === "columns" ? kind : null;
    this.tilings.value = this.tilings.value.map((entry, index) => (index === this.workspace.peek() - 1 ? next : entry));
    if (next !== null) {
      this._lastTiling = next;
      this._applyLayout(next);
    }
  }

  /** Off goes on to the last layout used (grid the first time), and on goes off. */
  cycleTiling() {
    if (system.mode.peek() !== "desktop") return;
    const current = this.tiling.peek();
    if (current === null) this.setTiling(this._lastTiling ?? "grid");
    else this.setTiling(null);
  }

  /** @param {number} n */
  switchWorkspace(n) {
    if (system.mode.peek() !== "desktop") return;
    const target = ((Math.round(n) - 1) % WORKSPACES + WORKSPACES) % WORKSPACES + 1;
    if (target === this.workspace.peek()) return;
    this._setWorkspace(target);
  }

  /** @param {number} delta */
  nextWorkspace(delta) {
    this.switchWorkspace(this.workspace.peek() + delta);
  }

  /**
   * Move a window to another workspace without following it (Hyprland's movetoworkspacesilent).
   * @param {string} id
   * @param {number} n
   * @param {boolean} [follow]
   */
  moveToWorkspace(id, n, follow = false) {
    if (system.mode.peek() !== "desktop") return;
    const win = this.list.value.find((entry) => entry.id === id);
    if (win === undefined) return;
    const target = ((Math.round(n) - 1) % WORKSPACES + WORKSPACES) % WORKSPACES + 1;
    if (target === win.workspace) return;
    this._edit(id, { workspace: target });
    if (follow) {
      this._setWorkspace(target);
      this.focus(id);
      return;
    }
    if (this.focused.value === id) this.focused.value = this.topVisible();
    this._retile();
  }

  /** Move the window in front to another workspace. @param {number} n */
  moveFocusedTo(n) {
    const id = this.focused.peek();
    if (id !== null) this.moveToWorkspace(id, n);
  }

  /**
   * Swap two windows of a tiled workspace: dragging one over the other puts each where the other
   * was. Their depth changes places, so the next re-tile keeps the swap.
   * @param {string} id
   * @param {string} other
   * @returns {boolean}
   */
  swap(id, other) {
    if (id === other) return false;
    const a = this.list.peek().find((win) => win.id === id);
    const b = this.list.peek().find((win) => win.id === other);
    if (a === undefined || b === undefined || a.workspace !== b.workspace) return false;
    this.list.value = this.list.peek().map((win) => (win.id === id ? { ...win, z: b.z } : win.id === other ? { ...win, z: a.z } : win));
    this.focused.value = id;
    const kind = this.tiling.peek();
    if (kind !== null) this._applyLayout(kind);
    return true;
  }

  /** Apply the current workspace's keep-tiling layout now. */
  retile() {
    this._retile();
  }

  /** @param {number} target */
  _setWorkspace(target) {
    if (target === this.workspace.peek()) return;
    this.workspace.value = target;
    const recent = this.mru.value.find((id) => {
      const win = this.list.value.find((entry) => entry.id === id);
      return win !== undefined && win.workspace === target && !win.minimized;
    });
    this.focused.value = recent ?? null;
    this._retile();
  }

  _retile() {
    const kind = this.tiling.peek();
    if (system.mode.peek() !== "desktop" || kind === null) return;
    this._applyLayout(kind);
  }

  /** @param {"grid" | "main" | "columns" | "cascade"} kind */
  _applyLayout(kind) {
    const current = this.workspace.peek();
    const all = this.list.peek();
    const visible = all.filter((win) => win.workspace === current && !win.minimized);
    visible.sort((a, b) => b.z - a.z);
    const rects = new Map(
      layout(kind, this.area.peek(), this.gap.peek(), visible.map((win) => ({ id: win.id, minWidth: win.minWidth, minHeight: win.minHeight }))).map((rect) => [rect.id, rect]),
    );
    this.list.value = all.map((win) => {
      const rect = rects.get(win.id);
      if (rect === undefined) return win;
      return { ...win, x: rect.x, y: rect.y, width: rect.width, height: rect.height, maximized: false, snapped: null, restore: win.restore ?? this.rectOf(win) };
    });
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
    const kept = win.restore ?? this.rectOf(win);
    const rect = win.maximized ? restoredRect(kept, this.area.value, win) : kept;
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
    const kept = win.restore ?? this.rectOf(win);
    const placed = restorePlace(win.maximized ? restoredRect(kept, this.area.value, win) : kept, pointer);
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
    const current = this.workspace.peek();
    let best = /** @type {Win | null} */ (null);
    for (const win of this.list.value) if (win.workspace === current && !win.minimized && (best === null || win.z > best.z)) best = win;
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
