/**
 * @file The desktop Start panel: whether it is up, the taskbar search's filter, and the
 * Downloads count its Files tile shows.
 */

import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import start from "./start.js";
import apps from "./apps.js";
import system from "./system.js";
import windows from "./windows.js";
import { backend } from "../lib/backend/index.js";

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
      back: () => {
        if (!this.shown.value) return false;
        this.close();
        return true;
      },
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
  }

  toggle() {
    if (this.shown.value) this.close();
    else this.open();
  }

  /** @param {string} value */
  setFilter(value) {
    this.filter.value = value;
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
