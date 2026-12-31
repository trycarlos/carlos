import View from "@lightstart/light";
import { element, html, key } from "@lightstart/light/html";
import system from "../controllers/system.js";
import windows from "../controllers/windows.js";
import apps from "../controllers/apps.js";
import host from "../controllers/host-api.js";
import shortcuts from "../controllers/shortcuts.js";
import { attachBars } from "../attach/bars.js";
import { attachLaunchMotion } from "../attach/launch-motion.js";
import { attachWindowDrag } from "../attach/window-drag.js";
import { appById, appTag } from "../lib/apps.js";
import { MIN_HEIGHT, MIN_WIDTH } from "../lib/desktop.js";
import { textOn } from "../lib/installed.js";
import { snapRect, snapTarget } from "../lib/snap.js";

/** @import { Win } from "../controllers/windows.js" */

class WindowsView extends View {
  /** @type {string | null} */
  _shown = null;
  /** @type {ReturnType<typeof attachLaunchMotion> | null} */
  _motion = null;
  /** @type {ReturnType<typeof attachBars> | null} */
  _bars = null;
  /** The drag and resize wired to each window's frame, by app id. @type {Map<string, () => void>} */
  _drags = new Map();
  /** @type {Map<string, HTMLElement>} */
  _wired = new Map();
  /** The workspace drawn last, so a switch can slide. @type {number} */
  _workspace = 0;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _slide = null;

  connected() {
    const compact = () => system.size.value === "compact";
    this._motion = attachLaunchMotion({ startElement: () => document.getElementById("start-menu"), compact });
    /** @param {string} id */
    const frameOf = (id) => /** @type {HTMLElement | null} */ (this.querySelector(`.fwin[data-app="${id}"]`));
    this._bars = attachBars({
      root: this,
      content: () => {
        const id = windows.front.value;
        return compact() && id !== null ? /** @type {HTMLElement | null} */ (frameOf(id)?.querySelector(".win-content") ?? null) : null;
      },
    });
    windows.departure = (id, then) => {
      const frame = frameOf(id);
      if (frame === null || this._motion === null) then();
      else this._motion.closing(id, frame, then);
    };
    const area = new ResizeObserver(() => {
      windows.area.value = { width: this.clientWidth, height: this.clientHeight };
    });
    area.observe(this);
    /** @param {KeyboardEvent} event */
    const keydown = (event) => shortcuts.onKeyDown(event);
    /** @param {KeyboardEvent} event */
    const keyup = (event) => shortcuts.onKeyUp(event);
    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);
    this.$own(() => {
      area.disconnect();
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
      this._motion?.dispose();
      this._bars?.dispose();
      if (this._slide !== null) clearTimeout(this._slide);
      for (const undo of this._drags.values()) undo();
      this._drags.clear();
      this._wired.clear();
      windows.departure = null;
      document.documentElement.style.removeProperty("--carlos-app-color");
      document.documentElement.style.removeProperty("--carlos-app-fg");
    });
  }

  _wireDrags() {
    const live = new Set(windows.list.value.map((win) => win.id));
    for (const [id, undo] of this._drags)
      if (!live.has(id) || this._wired.get(id) !== this.querySelector(`.fwin[data-app="${id}"]`)) {
        undo();
        this._drags.delete(id);
        this._wired.delete(id);
      }
    /** @param {"left" | "right" | "top" | null} target */
    const preview = (target) => {
      const element = /** @type {HTMLElement | null} */ (this.querySelector(".snap-preview"));
      if (element === null) return;
      if (target === null) {
        element.hidden = true;
        return;
      }
      const rect = snapRect(target, windows.area.value);
      element.style.left = rect.x + "px";
      element.style.top = rect.y + "px";
      element.style.width = rect.width + "px";
      element.style.height = rect.height + "px";
      element.hidden = false;
    };
    for (const win of windows.list.value) {
      if (this._drags.has(win.id)) continue;
      const frame = /** @type {HTMLElement | null} */ (this.querySelector(`.fwin[data-app="${win.id}"]`));
      if (frame === null) continue;
      const id = win.id;
      this._wired.set(id, frame);
      this._drags.set(id, attachWindowDrag(frame, {
        area: () => windows.area.value,
        min: () => {
          const entry = windows.list.value.find((candidate) => candidate.id === id);
          return { width: entry?.minWidth ?? MIN_WIDTH, height: entry?.minHeight ?? MIN_HEIGHT };
        },
        isMaximized: () => windows.list.value.find((entry) => entry.id === id)?.maximized === true,
        onPlace: (rect) => windows.place(id, rect),
        onMaximize: () => windows.toggleMaximize(id),
        onGrab: (pointer) => windows.grab(id, pointer),
        onDrop: (pointer) => {
          if (system.mode.value !== "desktop" || windows.tiling.value === null) return false;
          const under = document.elementFromPoint(pointer.x, pointer.y);
          const frame = under instanceof Element ? under.closest(".fwin") : null;
          const target = frame instanceof HTMLElement ? frame.dataset.app ?? "" : "";
          if (target.length > 0 && target !== id) windows.swap(id, target);
          else windows.retile();
          return true;
        },
        snap: (pointer) => snapTarget(pointer, windows.area.value),
        onSnapPreview: preview,
        onSnap: (target) => {
          if (target === "top") windows.maximize(id);
          else windows.snap(id, target);
        },
      }));
    }
  }

  updated() {
    this._wireDrags();
    const workspace = windows.workspace.value;
    if (workspace !== this._workspace) {
      const moved = this._workspace !== 0 && system.mode.value === "desktop";
      this._workspace = workspace;
      if (moved) {
        this.classList.remove("workspace-enter");
        void this.offsetWidth;
        this.classList.add("workspace-enter");
        if (this._slide !== null) clearTimeout(this._slide);
        this._slide = setTimeout(() => {
          this.classList.remove("workspace-enter");
          this._slide = null;
        }, 170);
      }
    }
    const front = windows.front.value;
    const record = front === null ? null : apps.appOfWindow(front);
    const root = document.documentElement.style;
    if (record !== null) {
      root.setProperty("--carlos-app-color", record.color.length > 0 ? record.color : "var(--color-surface)");
      root.setProperty("--carlos-app-fg", textOn(record.color));
    } else {
      root.removeProperty("--carlos-app-color");
      root.removeProperty("--carlos-app-fg");
    }
    this._bars?.schedule();
    if (front === this._shown) return;
    this._shown = front;
    if (front === null) return;
    const frame = /** @type {HTMLElement | null} */ (this.querySelector(`.fwin[data-app="${front}"]`));
    if (frame !== null) this._motion?.opened(front, frame);
  }

  /** @param {Win} win */
  frame(win) {
    const app = appById(win.id);
    const record = apps.appOfWindow(win.id);
    const focused = windows.focused.value === win.id;
    const full = windows.fullscreen.value === win.id;
    const area = windows.area.value;
    const box = full || win.maximized ? { x: 0, y: 0, width: area.width, height: area.height } : win;
    const colour = record === null ? "" : record.color.length > 0 ? record.color : "var(--color-surface)";
    const bars = record !== null && record.kind === "light" ? host.appBars.value[record.id] : undefined;
    const ground = bars?.end || colour;
    const top = bars?.top || colour;
    const light = record !== null && record.kind === "light" ? `;--carlos-app-ground:${ground};--carlos-app-top:${top};--carlos-app-end:${ground}` : "";
    const away = system.mode.value === "desktop" && win.workspace !== windows.workspace.value;
    const style = `left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;z-index:${win.z};${win.minimized || away ? "display:none;" : ""}${record === null ? "" : `--carlos-app-color:${colour};--carlos-app-fg:${textOn(record.color)}`}${light}`;
    return html`
      <carlos-window data-app=${win.id} data-kind=${record === null ? "shell" : record.kind} .title=${win.title} .app=${record ?? app ?? win.id} .titleClass=${app?.titleClass ?? ""} ?focused=${focused} ?maximized=${win.maximized} ?fullscreen=${full} ?resizable=${win.resizable !== false}
        style=${style}
        @focus=${() => windows.focus(win.id)}
        @minimize=${() => windows.minimize(win.id)}
        @maximize=${() => windows.toggleMaximize(win.id)}
        @close=${() => windows.close(win.id)}>${record !== null ? element("carlos-app-site") : element(appTag(win.id))}</carlos-window>
    `;
  }

  render() {
    return html`${windows.list.value.map((win) => key(win.id, this.frame(win)))}<div class="snap-preview" hidden></div>`;
  }
}

View.register("carlos-windows", WindowsView);
