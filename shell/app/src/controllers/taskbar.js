/**
 * @file The desktop taskbar's search field: it filters Start, opens it, and sends typed addresses
 * on to the browser. It also keeps the small menu a right-click on a running app opens.
 */

import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import desktop from "./desktop.js";
import start from "./start.js";

/** @typedef {{ id: string, name: string, x: number, y: number }} AppMenu */

class Taskbar extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<AppMenu | null>} */
  menu = signal(/** @type {AppMenu | null} */ (null));

  constructor() {
    super("taskbar");
  }

  /**
   * @param {string} id
   * @param {string} name
   * @param {number} x
   * @param {number} y
   */
  openMenu(id, name, x, y) {
    this.menu.value = { id, name, x, y };
  }

  closeMenu() {
    this.menu.value = null;
  }

  /** @param {string} value */
  setFilter(value) {
    desktop.setFilter(value);
    if (value.trim().length > 0) desktop.open();
  }

  /** @param {string} value */
  submit(value) {
    const text = value.trim();
    if (text.length === 0) return;
    desktop.close();
    desktop.setFilter("");
    void start.openUrl(text);
  }

  escape() {
    desktop.close();
  }
}

export default new Taskbar();
