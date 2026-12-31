/**
 * @file The desktop taskbar's search field: it filters Start, opens it, and runs what Enter does
 * with the text: the chosen row, the best matching app or folder, an address in the browser, or a
 * web search. It also keeps the small menu a right-click on a running app opens.
 */

import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import desktop from "./desktop.js";
import start from "./start.js";

/** @typedef {{ id: string, name: string, x: number, y: number }} AppMenu */
/** @typedef {{ x: number, y: number }} ArrangeMenu */

class Taskbar extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<AppMenu | null>} */
  menu = signal(/** @type {AppMenu | null} */ (null));
  /** The arrange flyout's anchor, or null when it is shut. @type {import("@lightstart/light/signals").Signal<ArrangeMenu | null>} */
  arrangeMenu = signal(/** @type {ArrangeMenu | null} */ (null));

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
    this.arrangeMenu.value = null;
    this.menu.value = { id, name, x, y };
  }

  closeMenu() {
    this.menu.value = null;
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  openArrange(x, y) {
    this.menu.value = null;
    this.arrangeMenu.value = { x, y };
  }

  closeArrange() {
    this.arrangeMenu.value = null;
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  toggleArrange(x, y) {
    if (this.arrangeMenu.value !== null) this.closeArrange();
    else this.openArrange(x, y);
  }

  closeAll() {
    this.menu.value = null;
    this.arrangeMenu.value = null;
  }

  /** @param {string} value */
  setFilter(value) {
    desktop.setFilter(value);
    if (value.trim().length > 0) desktop.open();
  }

  /** @param {string} value */
  submit(value) {
    if (value.trim().length === 0) return;
    const action = desktop.chosenAction();
    if (action === null) return;
    if (action.kind === "command") {
      desktop.runPageScreen();
      return;
    }
    if (action.kind === "app") {
      const id = action.entry.installed?.id ?? action.entry.app ?? "";
      if (id.length === 0) return;
      desktop.launch(id);
      return;
    }
    if (action.kind === "folder") {
      desktop.openFolder(action.id);
      return;
    }
    desktop.close();
    desktop.setFilter("");
    void start.openUrl(action.text);
  }

  /** @param {number} step */
  moveChoice(step) {
    desktop.moveChoice(step);
  }

  escape() {
    desktop.back();
  }
}

export default new Taskbar();
