/**
 * @file The desktop Start panel: whether it is up, the taskbar search's filter, and the
 * Downloads count its Files tile shows.
 */

import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import pageScreen from "./page-screen.js";
import start from "./start.js";
import apps from "./apps.js";
import system from "./system.js";
import windows from "./windows.js";
import { backend } from "../lib/backend/index.js";
import { isPageScreenQuery } from "../lib/desktop.js";

class Desktop extends Controller {
  shown = signal(false);
  filter = signal("");
  /** How many files Downloads holds, for its tile; null when it cannot be read. @type {import("@lightstart/light/signals").Signal<number | null>} */
  downloads = signal(/** @type {number | null} */ (null));

  constructor() {
    super("desktop");
  }

  connected() {
    this.$own(navigation.layer({
      priority: LAYER.start,
      back: () => this.back(),
      home: () => this.close(),
    }));
    void this.refresh();
    return null;
  }

  open() {
    if (this.shown.value || system.size.value === "compact") return;
    this.shown.value = true;
    void this.refresh();
  }

  close() {
    if (!this.shown.value) return;
    this.shown.value = false;
    start.folder.value = "";
  }

  /** Back closes the open folder, else Start; answers whether Start was showing. @returns {boolean} */
  back() {
    if (!this.shown.value) return false;
    if (start.folder.peek().length > 0) this.closeFolder();
    else this.close();
    return true;
  }

  toggle() {
    if (this.shown.value) this.close();
    else this.open();
  }

  /** @param {string} value */
  setFilter(value) {
    if (value.trim().length > 0) start.folder.value = "";
    this.filter.value = value;
  }

  /** @param {string} id */
  openFolder(id) {
    start.folder.value = id;
  }

  closeFolder() {
    start.folder.value = "";
  }

  async refresh() {
    try {
      const listing = await backend().call.listDir("Downloads");
      this.downloads.value = Array.isArray(listing.entries) ? listing.entries.length : 0;
    } catch (error) {
      this.downloads.value = null;
      void backend().log("warn", "desktop: " + String(error));
    }
  }

  /**
   * Run the taskbar search's command when its text asks for one; answers whether it ran.
   * @param {string} text
   * @returns {boolean}
   */
  runCommand(text) {
    if (!isPageScreenQuery(text) || !pageScreen.offered.peek()) return false;
    this.runPageScreen();
    return true;
  }

  /** Run the Full screen row tapped in Start's list. */
  runPageScreen() {
    this.close();
    this.setFilter("");
    pageScreen.toggle();
  }

  /** @param {string} id */
  launch(id) {
    this.close();
    if (apps.byId(id) !== null) void apps.open(id);
    else windows.open(id);
  }

  /** @param {string} url */
  openUrl(url) {
    this.close();
    void start.openUrl(url);
  }
}

export default new Desktop();
