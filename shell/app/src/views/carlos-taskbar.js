import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import browser from "../controllers/browser.js";
import clock from "../controllers/clock.js";
import desktop from "../controllers/desktop.js";
import taskbar from "../controllers/taskbar.js";
import windows from "../controllers/windows.js";
import apps from "../controllers/apps.js";
import { clockParts } from "../lib/desktop.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { ShellApp } from "../slots.js" */
/** @import { TaskbarSlot } from "@carlos/ui/taskbar/taskbar.js" */

class TaskbarView extends View {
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

  render() {
    const when = clockParts(clock.now.value);
    const blocked = browser.activeTab()?.blocked ?? 0;
    return html`<carlos-taskbar
      .slots=${this.slots()}
      .startOn=${desktop.shown.value}
      .filter=${desktop.filter.value}
      .blocked=${blocked}
      .time=${when.time}
      .date=${when.date}
      @start=${() => desktop.toggle()}
      @slot=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.onSlot(event)}
      @search-input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.onSearchInput(event)}
      @search-key=${(/** @type {CustomEvent<{ name: string, value: string }>} */ event) => this.onSearchKey(event)}
    ></carlos-taskbar>`;
  }
}

View.register("carlos-taskbar-view", TaskbarView);
