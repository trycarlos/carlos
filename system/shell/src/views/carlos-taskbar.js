import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withClickOutside } from "@lightstart/components/mixins/click-outside.js";
import browser from "../controllers/browser.js";
import clock from "../controllers/clock.js";
import desktop from "../controllers/desktop.js";
import device from "../controllers/device.js";
import notifications from "../controllers/notifications.js";
import quick from "../controllers/quick.js";
import taskbar from "../controllers/taskbar.js";
import windows from "../controllers/windows.js";
import apps from "../controllers/apps.js";
import { clockParts, WORKSPACES } from "../lib/desktop.js";

/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { ShellApp } from "../slots.js" */
/** @import { TaskbarSlot } from "@carlos/ui/taskbar/taskbar.js" */

const TaskbarBase = View.createClass("carlos-taskbar-view", { mixins: [withClickOutside({ events: "pointerdown" })] });

class TaskbarView extends TaskbarBase {
  /** Render again when a signal it reads changes (the mixin's base turns that off). */
  static $trackRender = true;

  /** @returns {TaskbarSlot[]} */
  slots() {
    const builtins = apps.shell.value.map((app) => this.slotOf(app.id, app.name, app, true));
    const running = apps.installed.value
      .filter((record) => windows.list.value.some((win) => win.id === apps.windowId(record.id) && win.workspace === windows.workspace.value))
      .map((record) => this.slotOf(apps.windowId(record.id), record.name, record, false));
    return [...builtins, ...running];
  }

  /** @param {string} id @param {string} name @param {ShellApp | Installed} app @param {boolean} builtin @returns {TaskbarSlot} */
  slotOf(id, name, app, builtin) {
    const win = windows.list.value.find((entry) => entry.id === id && entry.workspace === windows.workspace.value);
    const open = win !== undefined;
    const active = open && windows.focused.value === id && win.minimized !== true;
    return { id, name, app, open, active, builtin };
  }

  /** @returns {boolean[]} */
  workspaceHas() {
    return Array.from({ length: WORKSPACES }, (_, index) => windows.list.value.some((win) => win.workspace === index + 1));
  }

  /** @param {CustomEvent<{ id: string }>} event */
  onSlot(event) {
    taskbar.closeMenu();
    const id = event.detail.id;
    const builtin = apps.shell.value.find((app) => app.id === id);
    const record = builtin === undefined ? apps.installed.value.find((entry) => apps.windowId(entry.id) === id) : undefined;
    const open = windows.list.value.some((win) => win.id === id);
    const active = open && windows.focused.value === id && !windows.list.value.some((win) => win.id === id && win.minimized);
    if (builtin !== undefined) {
      if (!open) windows.open(builtin.id);
      else if (active) windows.minimize(builtin.id);
      else windows.focus(builtin.id);
      return;
    }
    if (record === undefined) return;
    if (!open) void apps.open(record.id);
    else if (active) windows.minimize(id);
    else windows.focus(id);
  }

  /** @param {Event} event @returns {HTMLElement | null} */
  _slotOf(event) {
    const target = event.target;
    const slot = target instanceof Element ? target.closest(".taskbar [data-app]") : null;
    return slot instanceof HTMLElement ? slot : null;
  }

  /** @param {MouseEvent} event */
  onContext(event) {
    const slot = this._slotOf(event);
    if (slot === null) return;
    event.preventDefault();
    const id = slot.dataset.app ?? "";
    if (id.length === 0) return;
    taskbar.openMenu(id, slot.getAttribute("aria-label") ?? id, event.clientX, event.clientY);
  }

  /** @param {MouseEvent} event */
  onAux(event) {
    if (event.button !== 1) return;
    const slot = this._slotOf(event);
    if (slot === null) return;
    event.preventDefault();
    taskbar.closeMenu();
    const id = slot.dataset.app ?? "";
    if (id.length > 0) windows.close(id);
  }

  onClickOutside() {
    taskbar.closeAll();
  }

  closeFromMenu() {
    const id = taskbar.menu.value?.id ?? "";
    taskbar.closeMenu();
    if (id.length > 0) windows.close(id);
  }

  /** @param {number} n */
  moveFromMenu(n) {
    const id = taskbar.menu.value?.id ?? "";
    taskbar.closeMenu();
    if (id.length > 0) windows.moveToWorkspace(id, n);
  }

  /** @param {CustomEvent<{ n: number }>} event */
  onWorkspace(event) {
    taskbar.closeAll();
    windows.switchWorkspace(event.detail.n);
  }

  /** @param {CustomEvent<{ delta: number }>} event */
  onWorkspaceShift(event) {
    windows.nextWorkspace(event.detail.delta);
  }

  /** @param {CustomEvent<{ x: number, y: number }>} event */
  onArrange(event) {
    taskbar.toggleArrange(event.detail.x, event.detail.y);
  }

  /** @param {CustomEvent<{ value: string }>} event */
  onSearchInput(event) {
    taskbar.setFilter(event.detail.value);
  }

  /** @param {CustomEvent<{ name: string, value: string }>} event */
  onSearchKey(event) {
    if (event.detail.name === "Escape") {
      taskbar.escape();
      return;
    }
    if (event.detail.name === "Enter") taskbar.submit(event.detail.value);
  }

  /** @param {KeyboardEvent} event */
  onSearchArrow(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (!desktop.shown.value || desktop.filter.value.trim().length === 0) return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.hasAttribute("data-search")) return;
    event.preventDefault();
    taskbar.moveChoice(event.key === "ArrowDown" ? 1 : -1);
  }

  /** @param {CustomEvent<{ section: string }>} event */
  onTray(event) {
    quick.toggleTray(event.detail.section === "notifications" ? "notifications" : "quick");
  }

  render() {
    const when = clockParts(clock.now.value);
    const blocked = browser.activeTab()?.blocked ?? 0;
    const menu = taskbar.menu.value;
    const ws = windows.workspace.value;
    return html`${html`<carlos-taskbar
      .slots=${this.slots()}
      .startOn=${desktop.shown.value}
      .workspace=${ws}
      .workspaceCount=${WORKSPACES}
      .workspaceHas=${this.workspaceHas()}
      .filter=${desktop.filter.value}
      .blocked=${blocked}
      .wifi=${device.wifi.value}
      .cell=${device.cell.value}
      .volume=${quick.volume.value}
      .battery=${device.battery.value}
      .unread=${notifications.items.value.length}
      .time=${when.time}
      .date=${when.date}
      @start=${() => desktop.toggle()}
      @slot=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.onSlot(event)}
      @workspace=${(/** @type {CustomEvent<{ n: number }>} */ event) => this.onWorkspace(event)}
      @workspace-shift=${(/** @type {CustomEvent<{ delta: number }>} */ event) => this.onWorkspaceShift(event)}
      @arrange=${(/** @type {CustomEvent<{ x: number, y: number }>} */ event) => this.onArrange(event)}
      @tray=${(/** @type {CustomEvent<{ section: string }>} */ event) => this.onTray(event)}
      @contextmenu=${(/** @type {MouseEvent} */ event) => this.onContext(event)}
      @auxclick=${(/** @type {MouseEvent} */ event) => this.onAux(event)}
      @search-input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.onSearchInput(event)}
      @search-key=${(/** @type {CustomEvent<{ name: string, value: string }>} */ event) => this.onSearchKey(event)}
      @keydown=${(/** @type {KeyboardEvent} */ event) => this.onSearchArrow(event)}
    ></carlos-taskbar>`}${menu === null ? nothing : html`<div class="taskbar-menu" style=${"left:" + menu.x + "px;top:" + menu.y + "px"} role="menu">
      <div class="taskbar-menu-name">${menu.name}</div>
      <button type="button" role="menuitem" class="taskbar-menu-item" @click=${() => this.closeFromMenu()}>${t("shell.tray.closeWindow")}</button>
      <div class="taskbar-menu-name">${t("shell.desktop.moveToWorkspace")}</div>
      ${Array.from({ length: WORKSPACES }, (_, index) => index + 1).map((n) => html`
        <button type="button" role="menuitem" class="taskbar-menu-item" @click=${() => this.moveFromMenu(n)}>${n}</button>
      `)}
    </div>`}<carlos-arrange-menu></carlos-arrange-menu>`;
  }
}

View.register("carlos-taskbar-view", TaskbarView);
