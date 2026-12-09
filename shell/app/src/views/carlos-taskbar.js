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
import { clockParts } from "../lib/desktop.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { ShellApp } from "../slots.js" */
/** @import { TaskbarSlot } from "@carlos/ui/taskbar/taskbar.js" */

const TaskbarBase = View.createClass("carlos-taskbar-view", { mixins: [withClickOutside({ events: "pointerdown" })] });

class TaskbarView extends TaskbarBase {
  /** @returns {TaskbarSlot[]} */
  slots() {
    const builtins = apps.shell.value.map((app) => this.slotOf(app.id, app.name, app, true));
    const running = apps.installed.value
      .filter((record) => windows.list.value.some((win) => win.id === apps.windowId(record.id)))
      .map((record) => this.slotOf(apps.windowId(record.id), record.name, record, false));
    return [...builtins, ...running];
  }

  /** @param {string} id @param {string} name @param {ShellApp | Installed} app @param {boolean} builtin @returns {TaskbarSlot} */
  slotOf(id, name, app, builtin) {
    const open = windows.list.value.some((win) => win.id === id);
    const active = open && windows.focused.value === id && !windows.list.value.some((win) => win.id === id && win.minimized);
    return { id, name, app, open, active, builtin };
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
    taskbar.closeMenu();
  }

  closeFromMenu() {
    const id = taskbar.menu.value?.id ?? "";
    taskbar.closeMenu();
    if (id.length > 0) windows.close(id);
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

  /** @param {CustomEvent<{ section: string }>} event */
  onTray(event) {
    quick.toggleTray(event.detail.section === "notifications" ? "notifications" : "quick");
  }

  render() {
    const when = clockParts(clock.now.value);
    const blocked = browser.activeTab()?.blocked ?? 0;
    const menu = taskbar.menu.value;
    return html`${html`<carlos-taskbar
      .slots=${this.slots()}
      .startOn=${desktop.shown.value}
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
      @tray=${(/** @type {CustomEvent<{ section: string }>} */ event) => this.onTray(event)}
      @contextmenu=${(/** @type {MouseEvent} */ event) => this.onContext(event)}
      @auxclick=${(/** @type {MouseEvent} */ event) => this.onAux(event)}
      @search-input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.onSearchInput(event)}
      @search-key=${(/** @type {CustomEvent<{ name: string, value: string }>} */ event) => this.onSearchKey(event)}
    ></carlos-taskbar>`}${menu === null ? nothing : html`<div class="taskbar-menu" style=${"left:" + menu.x + "px;top:" + menu.y + "px"} role="menu">
      <div class="taskbar-menu-name">${menu.name}</div>
      <button type="button" role="menuitem" class="taskbar-menu-item" @click=${() => this.closeFromMenu()}>${t("shell.tray.closeWindow")}</button>
    </div>`}`;
  }
}

View.register("carlos-taskbar-view", TaskbarView);
