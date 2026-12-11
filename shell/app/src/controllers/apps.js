/**
 * @file The apps this machine has: the shell's own and the installed ones (the device store's
 * `installed` model, followed with `liveRows`; installing, changing and uninstalling are carlOS's
 * actions). A window of an app that is gone closes. Windows for installed apps are named
 * `app:<id>`; this controller opens them, finds their record, and builds the list All apps and
 * Start show.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, effect } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { servesApi } from "../lib/components.js";
import { appList, appOfWindow, windowEntry, windowId } from "../lib/installed.js";
import { apps as appsSlot } from "../slots.js";
import preferences from "./preferences.js";
import system from "./system.js";
import windows from "./windows.js";
import installed from "../models/installed.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { ShellApp } from "../slots.js" */

class Apps extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<Installed>} */
  installed = /** @type {import("@lightstart/light/model/binder").LiveRows<Installed>} */ (/** @type {unknown} */ (liveRows(this, installed, () => ({ order: [{ field: "addedAt", direction: "asc" }] }))));
  /** The shell's own apps, in the slot's order. @type {import("@lightstart/light/signals").Computed<readonly ShellApp[]>} */
  shell = computed(() => appsSlot.items.value);
  /** @type {import("@lightstart/light/signals").Computed<import("../lib/installed.js").AppListEntry[]>} */
  list = computed(() => appList(this.shell.value, this.installed.value));

  constructor() {
    super("apps");
  }

  connected() {
    const gone = effect(() => {
      const live = new Set(this.installed.value.map((record) => windowId(record.id)));
      if (this.installed.pending) return;
      for (const win of windows.list.peek()) if (win.id.startsWith("app:") && !live.has(win.id)) windows.close(win.id);
    });
    this.$own(() => gone.dispose());
    return null;
  }

  /** @param {string} id @returns {Installed | null} */
  byId(id) {
    return this.installed.value.find((record) => record.id === id) ?? null;
  }

  /** @param {string} id @returns {string} */
  windowId(id) {
    return windowId(id);
  }

  /** @param {string} id @returns {Installed | null} */
  appOfWindow(id) {
    return appOfWindow(id, this.installed.value);
  }

  /**
   * Where an installed Light app, lock screen or home is served, for a frame to open; "" when it is
   * not one.
   * @param {string} id
   * @returns {Promise<string>}
   */
  originOf(id) {
    return backend().call.appOrigin(id);
  }

  /**
   * An installed site's phone layout, for its frame to take.
   * @param {string} id
   * @returns {Promise<import("../../../contract.ts").AdapterCode>}
   */
  adapterOf(id) {
    return backend().call.appAdapter(id);
  }

  /**
   * Opens an app from its icon: a phone sends an already-open app back to its first page, a
   * desktop keeps it where it is. Shell apps and installed apps both come through here.
   * @param {string} id
   * @returns {boolean} whether there is such an app
   */
  launch(id) {
    const record = this.byId(id);
    if (record === null) return windows.launch(id);
    if (!servesApi(record)) return false;
    if (id === "phone") void preferences.save({ callsSeenAt: Date.now() });
    return windows.launch(windowId(id), windowEntry(record, system.mode.value));
  }

  /**
   * Opens an installed app's window, or brings it to the front when it is open. A route opens a
   * framed bundle at that path inside its own origin.
   * @param {string} id
   * @param {string} [route]
   * @returns {boolean} whether there is such an app
   */
  open(id, route) {
    const record = this.byId(id);
    if (record === null || !servesApi(record)) return false;
    if (id === "phone") void preferences.save({ callsSeenAt: Date.now() });
    const entry = windowEntry(record, system.mode.value);
    if (route !== undefined) entry.route = route;
    return windows.open(windowId(id), entry);
  }
}

export default new Apps();
