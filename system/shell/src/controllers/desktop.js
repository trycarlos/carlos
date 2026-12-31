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
import { isPageScreenQuery, isPageScreenStart } from "../lib/desktop.js";
import { searchAction, searchEntries } from "../lib/folders.js";

/** @import { AppListEntry } from "../lib/installed.js" */

/** @typedef {{ kind: "command" } | { kind: "app", entry: AppListEntry } | { kind: "web", text: string }} SearchRow */
/** @typedef {SearchRow | { kind: "address", text: string } | { kind: "folder", id: string }} SearchChoice */

/** @param {AppListEntry} entry @returns {{ name: string, folder?: string }} */
const recordOf = (entry) => entry.installed ?? { name: entry.name };
/** @param {AppListEntry} entry @returns {string} */
const idOf = (entry) => entry.installed?.id ?? entry.app ?? entry.name;

class Desktop extends Controller {
  shown = signal(false);
  filter = signal("");
  /** The chosen row in Start's filtered list, by its index there; null when no row is chosen. @type {import("@lightstart/light/signals").Signal<number | null>} */
  choice = signal(/** @type {number | null} */ (null));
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

  /** The rows the taskbar search's filtered list shows, in order: Full screen, the apps, the web. @returns {SearchRow[]} */
  searchRows() {
    const filter = this.filter.peek();
    if (filter.trim().length === 0) return [];
    /** @type {SearchRow[]} */
    const rows = [];
    if (pageScreen.offered.peek() && isPageScreenStart(filter)) rows.push({ kind: "command" });
    for (const entry of searchEntries(apps.list.peek(), recordOf, filter)) rows.push({ kind: "app", entry });
    rows.push({ kind: "web", text: filter.trim() });
    return rows;
  }

  /** The row typing chooses: the full screen command, the best app, else the web (or none for an exact folder). @returns {number | null} */
  defaultChoice() {
    const text = this.filter.peek().trim();
    if (text.length === 0) return null;
    const rows = this.searchRows();
    if (pageScreen.offered.peek() && isPageScreenQuery(text)) {
      const at = rows.findIndex((row) => row.kind === "command");
      if (at >= 0) return at;
    }
    const action = searchAction(apps.list.peek(), recordOf, text);
    if (action === null) return null;
    if (action.kind === "app") {
      const at = rows.findIndex((row) => row.kind === "app" && idOf(row.entry) === idOf(action.entry));
      return at >= 0 ? at : rows.length - 1;
    }
    if (action.kind === "folder") return null;
    return rows.length - 1;
  }

  /** @param {string} value */
  setFilter(value) {
    if (value.trim().length > 0) start.folder.value = "";
    this.filter.value = value;
    this.choice.value = this.defaultChoice();
  }

  /** @param {number} step */
  moveChoice(step) {
    const rows = this.searchRows();
    if (rows.length === 0) return;
    const current = this.choice.peek();
    const next = current === null
      ? (step > 0 ? 0 : rows.length - 1)
      : Math.max(0, Math.min(rows.length - 1, current + step));
    this.choice.value = next;
  }

  /** What Enter runs now: the chosen row if there is one, else the search's default action. @returns {SearchChoice | null} */
  chosenAction() {
    const text = this.filter.peek().trim();
    if (text.length === 0) return null;
    const rows = this.searchRows();
    const at = this.choice.peek();
    const row = at === null ? undefined : rows[at];
    if (row !== undefined) return row;
    return searchAction(apps.list.peek(), recordOf, text);
  }

  /** @param {string} id */
  openFolder(id) {
    this.filter.value = "";
    this.choice.value = null;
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
    this.setFilter("");
    if (apps.byId(id) !== null) void apps.open(id);
    else windows.open(id);
  }

  /** @param {string} url */
  openUrl(url) {
    this.close();
    this.filter.value = "";
    this.choice.value = null;
    void start.openUrl(url);
  }
}

export default new Desktop();
