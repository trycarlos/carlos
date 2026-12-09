import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import system from "./system.js";
import { computed, signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { formatBytes, isPictureName, joinPath, parentOf, visibleEntries } from "../lib/files.js";
import { formatCount } from "../lib/locale.js";
import apps from "./apps.js";
import windows from "./windows.js";

/** @import { Entry, Listing, Place, Storage } from "../../../contract.ts" */
/** @import { SortKey } from "../lib/files.js" */

/**
 * A key's text in the current language, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const text = (key, fallback, params) => {
  const value = t(key, params);
  return value === key ? fallback : value;
};

/**
 * The inline prompt: a name field for New folder and Rename, a question for Delete.
 * @typedef {{ title: string, value?: string, note?: string, confirm?: string }} PromptState
 */

class Files extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Place[]>} */
  places = signal(/** @type {Place[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Storage | null>} */
  storage = signal(/** @type {Storage | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  path = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Entry[]>} */
  entries = signal(/** @type {Entry[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Entry | null>} */
  selected = signal(/** @type {Entry | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  filter = signal("");
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  selectMode = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<Entry[]>} */
  selection = signal(/** @type {Entry[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  searching = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<SortKey>} */
  sortKey = signal(/** @type {SortKey} */ ("name"));
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  sortAscending = signal(true);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  sortOpen = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string[]>} */
  history = signal([""]);
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  position = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** @type {import("@lightstart/light/signals").Signal<PromptState | null>} */
  prompt = signal(/** @type {PromptState | null} */ (null));

  /** @type {((value: string | boolean | null) => void) | null} */
  _resolve = null;
  busy = false;
  active = false;

  visible = computed(() => visibleEntries(this.entries.value, this.filter.value, this.sortKey.value, this.sortAscending.value));
  folderName = computed(() => {
    const path = this.path.value;
    const home = text("files.places.home", "Home");
    return path.length > 0 ? path.split("/").pop() ?? home : home;
  });
  statusItems = computed(() => {
    const count = this.visible.value.length;
    return text("files.items", formatCount(count) + (count === 1 ? " item" : " items"), { count });
  });
  statusRight = computed(() => {
    if (this.error.value.length > 0) return this.error.value;
    const selected = this.selected.value;
    if (selected === null) return "";
    if (selected.kind === "folder") return text("files.status.selectedFolder", "1 item selected, Folder");
    const size = formatBytes(selected.size);
    return text("files.status.selected", "1 item selected, " + size, { size });
  });
  canBack = computed(() => this.position.value > 0);
  canForward = computed(() => this.position.value < this.history.value.length - 1);
  canUp = computed(() => this.path.value.length > 0);

  constructor() {
    super("files");
  }

  connected() {
    this.$own(windows.onBack("files", () => this.back()));
    return null;
  }

  /**
   * @returns {Promise<void>}
   */
  async open() {
    if (this.active) return;
    this.active = true;
    try {
      const places = await backend().call.places();
      this.places.value = Array.isArray(places) ? places : [];
    } catch (error) {
      this.places.value = [];
      this.showError(error);
    }
    try {
      this.storage.value = await backend().call.storage();
    } catch (error) {
      this.storage.value = null;
      this.showError(error);
    }
    const places = this.places.value;
    const downloads = places.find((place) => place.id === "downloads");
    const fallback = downloads !== undefined ? downloads.path : places.length > 0 ? places[0].path : "";
    this.history.value = [fallback];
    this.position.value = 0;
    await this.navigate(fallback, false);
  }

  close() {
    this.active = false;
    if (this.prompt.value !== null) this.finishPrompt(null);
    this.sortOpen.value = false;
    this.searching.value = false;
    this.selectMode.value = false;
    this.selection.value = [];
    this.selected.value = null;
    this.filter.value = "";
  }

  /**
   * What Back does inside Files: a prompt, then search, the sort sheet and selection leave; inside
   * a place, up one folder; at a place itself there is no step.
   * @returns {boolean}
   */
  back() {
    if (!this.active) return false;
    if (this.prompt.value !== null) {
      this.finishPrompt(null);
      return true;
    }
    if (this.searching.value) {
      this.closeSearch();
      return true;
    }
    if (this.sortOpen.value) {
      this.closeSort();
      return true;
    }
    if (this.selectMode.value) {
      this.cancelSelection();
      return true;
    }
    if (this.places.value.some((place) => place.path === this.path.value)) return false;
    void this.navigate(parentOf(this.path.value));
    return true;
  }

  /** @param {unknown} error */
  showError(error) {
    this.error.value = error instanceof Error ? error.message : String(error);
  }

  clearError() {
    this.error.value = "";
  }

  /**
   * @param {Listing} listing
   * @param {string} path
   */
  applyListing(listing, path) {
    this.path.value = typeof listing.path === "string" ? listing.path : path;
    this.entries.value = Array.isArray(listing.entries) ? listing.entries : [];
    this.selected.value = null;
    this.filter.value = "";
    this.selectMode.value = false;
    this.selection.value = [];
    this.searching.value = false;
    this.sortOpen.value = false;
    this.error.value = "";
  }

  /**
   * @param {string} path
   * @param {boolean} [push]
   * @returns {Promise<void>}
   */
  async navigate(path, push = true) {
    if (this.busy) return;
    this.busy = true;
    try {
      const listing = await backend().call.listDir(path);
      this.applyListing(listing, path);
      if (push) {
        this.history.value = [...this.history.value.slice(0, this.position.value + 1), this.path.value];
        this.position.value = this.history.value.length - 1;
      }
    } catch (error) {
      this.showError(error);
    } finally {
      this.busy = false;
    }
  }

  async refresh() {
    try {
      this.applyListing(await backend().call.listDir(this.path.value), this.path.value);
    } catch (error) {
      this.showError(error);
    }
  }

  goBack() {
    if (this.position.value <= 0) return;
    this.position.value -= 1;
    void this.navigate(this.history.value[this.position.value], false);
  }

  goForward() {
    if (this.position.value >= this.history.value.length - 1) return;
    this.position.value += 1;
    void this.navigate(this.history.value[this.position.value], false);
  }

  goUp() {
    if (this.path.value.length === 0) return;
    void this.navigate(parentOf(this.path.value));
  }

  /** @param {string} value */
  setFilter(value) {
    this.filter.value = value;
  }

  openSearch() {
    this.searching.value = true;
    this.filter.value = "";
  }

  closeSearch() {
    this.searching.value = false;
    this.filter.value = "";
  }

  openSort() {
    this.sortOpen.value = true;
  }

  closeSort() {
    this.sortOpen.value = false;
  }

  /** @param {SortKey} key */
  setSortKey(key) {
    this.sortKey.value = key;
  }

  /** @param {boolean} ascending */
  setSortAscending(ascending) {
    this.sortAscending.value = ascending;
  }

  /** @param {Entry} [entry] */
  enterSelection(entry) {
    this.selectMode.value = true;
    this.selected.value = null;
    this.selection.value = entry === undefined ? [] : [entry];
    this.clearError();
  }

  cancelSelection() {
    this.selectMode.value = false;
    this.selected.value = null;
    this.selection.value = [];
  }

  /** @param {Entry} entry */
  toggleSelection(entry) {
    const selection = this.selection.value;
    this.selection.value = selection.includes(entry) ? selection.filter((item) => item !== entry) : [...selection, entry];
  }

  /** @param {Entry} entry */
  clickEntry(entry) {
    if (this.selectMode.value) this.toggleSelection(entry);
    else this.selected.value = entry;
    this.clearError();
  }

  /** @param {Entry} entry */
  enterEntry(entry) {
    if (this.selectMode.value) this.toggleSelection(entry);
    else if (entry.kind === "folder") void this.navigate(joinPath(this.path.value, entry.name));
  }

  /** @param {Entry} entry */
  openEntry(entry) {
    if (entry.kind === "folder") {
      void this.navigate(joinPath(this.path.value, entry.name));
      return;
    }
    if (!isPictureName(entry.name)) return;
    const pictures = this.places.value.find((place) => place.id === "pictures");
    const inPictures = pictures !== undefined && this.path.value === pictures.path;
    void apps.open("photos", inPictures ? "/photo/" + encodeURIComponent(entry.name) : undefined);
  }

  openSelected() {
    const selected = this.selected.value;
    if (selected !== null) this.openEntry(selected);
  }

  /**
   * @param {PromptState} options
   * @returns {Promise<string | boolean | null>}
   */
  promptFor(options) {
    if (!this.active) return Promise.resolve(null);
    if (this._resolve !== null) this.finishPrompt(null);
    return new Promise((resolve) => {
      this._resolve = resolve;
      this.prompt.value = options;
    });
  }

  /** @param {string} value */
  setPromptValue(value) {
    const prompt = this.prompt.value;
    if (prompt !== null) this.prompt.value = { ...prompt, value };
  }

  /** @param {string | boolean | null} value */
  finishPrompt(value) {
    const resolve = this._resolve;
    this._resolve = null;
    this.prompt.value = null;
    if (resolve !== null) resolve(value);
  }

  async newFolder() {
    const name = await this.promptFor({
      title: text("files.prompt.newFolderTitle", "New folder"),
      value: text("files.prompt.newFolderValue", "New folder"),
      confirm: text("files.prompt.create", "Create"),
    });
    if (typeof name !== "string" || name.trim().length === 0) return;
    try {
      this.applyListing(await backend().call.makeDir(joinPath(this.path.value, name)), this.path.value);
    } catch (error) {
      this.showError(error);
    }
  }

  /** @param {Entry | null} target */
  async renameTarget(target) {
    if (target === null) return;
    const name = await this.promptFor({
      title: text("files.prompt.renameTitle", "Rename"),
      value: target.name,
      confirm: text("files.commands.rename", "Rename"),
    });
    if (typeof name !== "string" || name.trim().length === 0 || name === target.name) return;
    try {
      this.applyListing(await backend().call.rename(joinPath(this.path.value, target.name), name), this.path.value);
    } catch (error) {
      this.showError(error);
    }
  }

  async renameSelected() {
    await this.renameTarget(this.selected.value);
  }

  /**
   * @param {Entry} target
   * @returns {Promise<void>}
   */
  async removeTarget(target) {
    const compact = system.size.value === "compact";
    const note = (target.kind === "folder" ? "" : formatBytes(target.size) + ". ") + text("files.prompt.goesNow", "It goes straight away: there is no trash yet.");
    const answer = await this.promptFor({
      title: text("files.prompt.deleteOne", "Delete \u201c" + target.name + "\u201d?", { name: target.name }),
      note: compact ? note : undefined,
      confirm: compact ? text("files.commands.delete", "Delete") : text("files.prompt.ok", "OK"),
    });
    if (answer !== true) return;
    try {
      this.applyListing(await backend().call.remove(joinPath(this.path.value, target.name)), this.path.value);
    } catch (error) {
      this.showError(error);
    }
  }

  async removeSelected() {
    const selected = this.selected.value;
    if (selected !== null) await this.removeTarget(selected);
  }

  async deleteSelection() {
    const targets = this.selection.value;
    if (targets.length === 0) return;
    const count = targets.length;
    const compact = system.size.value === "compact";
    const single = targets[0];
    const note = count === 1
      ? (single.kind === "folder" ? "" : formatBytes(single.size) + ". ") + text("files.prompt.goesNow", "It goes straight away: there is no trash yet.")
      : text("files.prompt.goNow", "They go straight away: there is no trash yet.");
    const answer = await this.promptFor({
      title: count === 1
        ? text("files.prompt.deleteOne", "Delete \u201c" + single.name + "\u201d?", { name: single.name })
        : text("files.prompt.deleteMany", "Delete " + formatCount(count) + " items?", { count }),
      note: compact ? note : undefined,
      confirm: compact ? text("files.commands.delete", "Delete") : text("files.prompt.ok", "OK"),
    });
    if (answer !== true) return;
    try {
      /** @type {Listing | null} */
      let listing = null;
      for (const target of targets) listing = await backend().call.remove(joinPath(this.path.value, target.name));
      if (listing !== null) this.applyListing(listing, this.path.value);
    } catch (error) {
      this.showError(error);
    }
  }
}

export default new Files();
