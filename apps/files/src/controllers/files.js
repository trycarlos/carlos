/**
 * @file Files: the places, the folder on screen, the entries and the actions the head, the address
 * row, the places, the list and the sheets take. It reaches carlOS through the host API's `files.*`
 * calls (`places`, `list`, `createFolder`, `rename`, `remove`, `storage`) and opens a picture in Photos
 * with `apps.open`. A tab opened by hand has the host API's stand-in, which answers none of them:
 * the app then says its home cannot be read. The sleep check sets `window.__carlosDev`, and
 * `seed.js` answers demo places and listings so it can scroll and open a sheet. On a phone a tap
 * opens an entry (a finger's double tap makes no dblclick) and a long press selects; on a desktop a
 * click selects and a double click opens.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import { t } from "@lightstart/i18n";
import { whenCarlos } from "@carlos/host";
import { navigate } from "@lightstart/app/web";
import { demo, listing as demoListing, places as demoPlaces, storage as demoStorage } from "../seed.js";
import { filesState } from "./files-state.js";
import { folderRoute, formatBytes, isPictureName, joinPath, parentOf, pictureRoute, visibleEntries } from "../lib/files.js";
import { nextFreeName, rangeSelection, totalSize } from "../lib/selection.js";

/** @import { Entry, Listing, Place, Storage } from "../../../../shell/contract.ts" */
/** @import { SortKey } from "../lib/files.js" */
/** @import { PromptState } from "./files-state.js" */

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

/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, ready: Promise<unknown>, can: (name: string) => boolean }} Carlos */

class Files extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Place[]>} */
  places = signal(/** @type {Place[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Storage | null>} */
  storage = signal(/** @type {Storage | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  path = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Entry[]>} */
  entries = signal(/** @type {Entry[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  canForward = signal(false);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  canBack = computed(() => this.path.value.length > 0);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  canUp = computed(() => this.path.value.length > 0);

  /** @type {import("@lightstart/light/signals").Computed<Entry[]>} */
  visible = computed(() => visibleEntries(this.entries.value, filesState.filter, filesState.sortKey, filesState.sortAscending));
  /** @type {import("@lightstart/light/signals").Computed<Entry | null>} */
  selected = computed(() => this.entries.value.find((entry) => entry.name === filesState.selected) ?? null);
  /** @type {import("@lightstart/light/signals").Computed<Entry[]>} */
  selection = computed(() => filesState.selection.map((name) => this.entries.value.find((entry) => entry.name === name)).filter((entry) => entry !== undefined));
  /** @type {import("@lightstart/light/signals").Computed<string>} */
  folderName = computed(() => {
    const path = this.path.value;
    const home = text("files.places.home", "Home");
    return path.length > 0 ? path.split("/").pop() ?? home : home;
  });
  /** @type {import("@lightstart/light/signals").Computed<string>} */
  statusItems = computed(() => text("files.items", this.visible.value.length === 1 ? "1 item" : this.visible.value.length + " items", { count: this.visible.value.length }));
  /** @type {import("@lightstart/light/signals").Computed<string>} */
  statusRight = computed(() => {
    if (this.error.value.length > 0) return this.error.value;
    const targets = this.selection.value;
    if (targets.length > 1) {
      const size = formatBytes(totalSize(targets.filter((entry) => entry.kind !== "folder").map((entry) => entry.size)));
      return text("files.status.selectedMany", targets.length + " selected, " + size, { count: targets.length, size });
    }
    const selected = this.selected.value;
    if (selected === null) return "";
    if (selected.kind === "folder") return text("files.status.selectedFolder", "1 item selected, Folder");
    const size = formatBytes(selected.size);
    return text("files.status.selected", "1 item selected, " + size, { size });
  });

  /** @type {import("@lightstart/light/signals").Signal<{ mode: "copy" | "move", names: string[] } | null>} */
  clipboard = signal(/** @type {{ mode: "copy" | "move", names: string[] } | null} */ (null));
  /** @type {() => void} */
  focusSearch = () => {};

  /** @type {Carlos | null} */
  _carlos = null;
  /** @type {((value: string | boolean | null) => void) | null} */
  _resolve = null;
  busy = false;
  active = false;
  _loaded = false;
  _readable = false;

  constructor() {
    super("files");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    this._loaded = false;
    this._readable = false;
    return null;
  }

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  }

  /** @param {unknown} error */
  showError(error) {
    this.error.value = error instanceof Error ? error.message : String(error);
  }

  clearError() {
    this.error.value = "";
  }

  noHome() {
    this.error.value = text("files.empty.noHome", "Your home folder can't be read.");
  }

  async ready() {
    if (this._loaded) return this._readable;
    this._loaded = true;
    if (demo) {
      this.places.value = [...demoPlaces];
      this.storage.value = demoStorage;
      this._readable = true;
      return true;
    }
    const carlos = await this.host();
    if (carlos === null) {
      this.places.value = [];
      this.storage.value = null;
      this._readable = false;
      this.noHome();
      return false;
    }
    try {
      const places = await carlos.request("files.places", []);
      this.places.value = Array.isArray(places) ? /** @type {Place[]} */ (places) : [];
    } catch {
      this.places.value = [];
      this._readable = false;
      this.noHome();
      return false;
    }
    try {
      const storage = await carlos.request("files.storage", []);
      this.storage.value = storage !== null && typeof storage === "object" ? /** @type {Storage} */ (storage) : null;
    } catch {
      this.storage.value = null;
    }
    this._readable = true;
    return true;
  }

  /**
   * @param {Listing} listing
   * @param {string} path
   */
  applyListing(listing, path) {
    this.path.value = typeof listing?.path === "string" ? listing.path : path;
    this.entries.value = Array.isArray(listing?.entries) ? listing.entries : [];
    filesState.setPath(this.path.value);
    this.clearError();
  }

  /**
   * Show the folder a route names; a folder new to this run clears the selection and sheets, a
   * return to the same one keeps them for a woken app.
   * @param {string} path
   * @returns {Promise<void>}
   */
  async show(path) {
    const readable = await this.ready();
    this.active = true;
    if (!readable) {
      this.path.value = path;
      this.entries.value = [];
      return;
    }
    filesState.enterFolder(path);
    await this._load(path);
  }

  /**
   * @param {string} path
   * @returns {Promise<void>}
   */
  async _load(path) {
    if (this.busy) return;
    this.busy = true;
    try {
      const listing = demo ? demoListing(path) : await this.host().then((carlos) => carlos === null ? null : carlos.request("files.list", [path]));
      if (listing === null) {
        this.noHome();
        return;
      }
      this.applyListing(/** @type {Listing} */ (listing), path);
    } catch (error) {
      this.showError(error);
    } finally {
      this.busy = false;
    }
  }

  async refresh() {
    if (demo) {
      this.places.value = [...demoPlaces];
      this.storage.value = demoStorage;
      await this._load(this.path.value);
      return;
    }
    const carlos = await this.host();
    if (carlos !== null) {
      try {
        const places = await carlos.request("files.places", []);
        this.places.value = Array.isArray(places) ? /** @type {Place[]} */ (places) : [];
      } catch {
        this.places.value = [];
      }
      try {
        const storage = await carlos.request("files.storage", []);
        this.storage.value = storage !== null && typeof storage === "object" ? /** @type {Storage} */ (storage) : null;
      } catch {
        this.storage.value = null;
      }
    }
    await this._load(this.path.value);
  }

  /**
   * A route change to another folder. The route is the state, so Back follows the way the person
   * came and a woken app reopens the folder it was in.
   * @param {string} path
   */
  navigateTo(path) {
    this.canForward.value = false;
    navigate(folderRoute(path));
  }

  goHome() {
    this.navigateTo("");
  }

  goUp() {
    if (this.path.value.length === 0) return;
    this.navigateTo(parentOf(this.path.value));
  }

  goBack() {
    if (!this.canBack.value) return;
    this.canForward.value = true;
    if (typeof globalThis.history === "object") globalThis.history.back();
  }

  goForward() {
    if (!this.canForward.value) return;
    this.canForward.value = false;
    if (typeof globalThis.history === "object") globalThis.history.forward();
  }

  /** @param {string} value */
  setFilter(value) {
    filesState.setFilter(value);
  }

  openSearch() {
    filesState.openSearch();
  }

  closeSearch() {
    filesState.closeSearch();
  }

  openSort() {
    filesState.openSort();
  }

  closeSort() {
    filesState.closeSort();
  }

  /** @param {SortKey} key */
  setSortKey(key) {
    filesState.setSortKey(key);
  }

  /** @param {boolean} ascending */
  setSortAscending(ascending) {
    filesState.setSortAscending(ascending);
  }

  /** @param {Entry} [entry] */
  enterSelection(entry) {
    filesState.startSelection(entry?.name ?? "");
    this.clearError();
  }

  cancelSelection() {
    filesState.clearSelection();
  }

  clearSelection() {
    filesState.clearSelection();
  }

  /**
   * @param {Entry} entry
   * @param {{ ctrl?: boolean, meta?: boolean, shift?: boolean }} [mods]
   */
  clickEntry(entry, mods = {}) {
    if (filesState.selectMode) filesState.toggleSelection(entry.name);
    else if (this.compact.value) {
      this.clearError();
      void this.openEntry(entry);
      return;
    } else this.selectEntry(entry, mods);
    this.clearError();
  }

  /**
   * @param {Entry} entry
   * @param {{ ctrl?: boolean, meta?: boolean, shift?: boolean }} [mods]
   */
  selectEntry(entry, mods = {}) {
    if (mods.shift === true) {
      const names = rangeSelection(this.visible.value.map((item) => item.name), filesState.anchor || filesState.selected, entry.name);
      filesState.setSelection(names.length > 0 ? names : [entry.name], filesState.anchor || entry.name);
    } else if (mods.ctrl === true || mods.meta === true) filesState.toggleSelected(entry.name);
    else filesState.setSelection([entry.name], entry.name);
  }

  selectAll() {
    filesState.setSelection(this.visible.value.map((entry) => entry.name));
  }

  /** @param {string[]} names @param {string} [anchor] */
  setMarqueeSelection(names, anchor) {
    filesState.setSelection(names, anchor);
  }

  /**
   * @param {number} delta
   * @param {boolean} extend
   */
  moveFocus(delta, extend) {
    const entries = this.visible.value;
    if (entries.length === 0) return;
    const at = entries.findIndex((entry) => entry.name === filesState.selected);
    const from = at < 0 ? (delta > 0 ? -1 : entries.length) : at;
    const next = entries[Math.max(0, Math.min(entries.length - 1, from + delta))];
    if (next === undefined) return;
    if (extend) {
      const names = rangeSelection(entries.map((entry) => entry.name), filesState.anchor || next.name, next.name);
      filesState.setSelection(names.length > 0 ? names : [next.name], filesState.anchor || next.name);
    } else filesState.setSelection([next.name], next.name);
  }

  openFocused() {
    const target = this.entries.value.find((entry) => entry.name === filesState.selected);
    if (target !== undefined) void this.openEntry(target);
  }

  toggleView() {
    filesState.setView(filesState.view === "details" ? "icons" : "details");
  }

  /** @param {SortKey} key */
  sortBy(key) {
    if (filesState.sortKey === key) filesState.setSortAscending(!filesState.sortAscending);
    else {
      filesState.setSortKey(key);
      filesState.setSortAscending(true);
    }
  }

  /** @param {Entry} entry */
  beginRename(entry) {
    filesState.select(entry.name);
    filesState.setRenaming(entry.name);
  }

  cancelRename() {
    filesState.setRenaming("");
  }

  /** @param {Entry} entry @param {string} name */
  async commitRename(entry, name) {
    filesState.setRenaming("");
    const clean = name.trim();
    if (clean.length === 0 || clean === entry.name) return;
    await this._edit("rename", [joinPath(this.path.value, entry.name), clean]);
  }

  copySelection() {
    const names = this.selection.value.map((entry) => entry.name);
    if (names.length > 0) this.clipboard.value = { mode: "copy", names };
  }

  cutSelection() {
    const names = this.selection.value.map((entry) => entry.name);
    if (names.length > 0) this.clipboard.value = { mode: "move", names };
  }

  async paste() {
    const clip = this.clipboard.value;
    if (clip === null) return;
    await this.transfer(clip.mode === "move" ? "move" : "copy", clip.names, this.path.value);
    if (clip.mode === "move") this.clipboard.value = null;
  }

  /**
   * @param {"move" | "copy"} mode
   * @param {string[]} names
   * @param {string} folder
   */
  async transfer(mode, names, folder) {
    if (names.length === 0 || folder === this.path.value) return;
    const paths = names.map((name) => joinPath(this.path.value, name));
    try {
      if (!demo) {
        const carlos = await this.host();
        if (carlos === null) return;
        await carlos.request("files." + mode, [paths, folder]);
      }
      filesState.clearSelection();
      await this._load(this.path.value);
    } catch (error) {
      this.showError(error);
    }
  }

  /** @param {Entry} entry */
  enterEntry(entry) {
    if (filesState.selectMode) filesState.toggleSelection(entry.name);
    else if (entry.kind === "folder") this.navigateTo(joinPath(this.path.value, entry.name));
  }

  /** @param {Entry} entry */
  async openEntry(entry) {
    if (entry.kind === "folder") {
      this.navigateTo(joinPath(this.path.value, entry.name));
      return;
    }
    if (!isPictureName(entry.name)) return;
    const pictures = this.places.value.find((place) => place.id === "pictures");
    const inPictures = pictures !== undefined && this.path.value === pictures.path;
    const route = inPictures ? pictureRoute(entry.name) : "";
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("apps.open", route.length > 0 ? ["photos", route] : ["photos"]);
    } catch {}
  }

  openSelected() {
    const selected = this.selected.value;
    if (selected !== null) void this.openEntry(selected);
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
      filesState.setPrompt(options);
    });
  }

  /** @param {string} value */
  setPromptValue(value) {
    filesState.setPromptValue(value);
  }

  /** @param {string | boolean | null} value */
  finishPrompt(value) {
    const resolve = this._resolve;
    this._resolve = null;
    filesState.setPrompt(null);
    if (resolve !== null) resolve(value);
  }

  async newFolder() {
    const base = text("files.prompt.newFolderValue", "New folder");
    const suggestion = this.compact.value ? base : nextFreeName(base, this.entries.value.map((entry) => entry.name));
    const name = await this.promptFor({
      title: text("files.prompt.newFolderTitle", "New folder"),
      value: suggestion,
      confirm: text("files.prompt.create", "Create"),
    });
    if (typeof name !== "string" || name.trim().length === 0) return;
    await this._edit("createFolder", [joinPath(this.path.value, name)]);
  }

  /**
   * @param {"createFolder" | "rename" | "remove"} method
   * @param {unknown[]} args
   * @returns {Promise<void>}
   */
  async _edit(method, args) {
    try {
      let listing = null;
      if (demo) listing = demoListing(this.path.value);
      else {
        const carlos = await this.host();
        if (carlos === null) return;
        listing = await carlos.request("files." + method, args);
      }
      if (listing !== null && typeof listing === "object") this.applyListing(/** @type {Listing} */ (listing), this.path.value);
      filesState.clearSelection();
      filesState.closeSort();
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
    await this._edit("rename", [joinPath(this.path.value, target.name), name]);
  }

  async renameSelected() {
    const target = this.selected.value;
    if (target === null) return;
    if (this.compact.value) await this.renameTarget(target);
    else this.beginRename(target);
  }

  /**
   * @param {PromptState} prompt
   * @returns {Promise<boolean>}
   */
  async _confirm(prompt) {
    return (await this.promptFor(prompt)) === true;
  }

  /** @param {Entry} target @returns {Promise<void>} */
  async removeTarget(target) {
    const note = (target.kind === "folder" ? "" : formatBytes(target.size) + ". ") + text("files.prompt.goesNow", "It goes straight away: there is no trash yet.");
    const answer = await this._confirm({
      title: text("files.prompt.deleteOne", "Delete \u201c" + target.name + "\u201d?", { name: target.name }),
      note,
      confirm: text("files.commands.delete", "Delete"),
    });
    if (!answer) return;
    await this._edit("remove", [joinPath(this.path.value, target.name)]);
  }

  async removeSelected() {
    if (this.compact.value) {
      const selected = this.selected.value;
      if (selected !== null) await this.removeTarget(selected);
      return;
    }
    await this.deleteSelection();
  }

  async deleteSelection() {
    const targets = this.selection.value;
    if (targets.length === 0) return;
    const single = targets[0];
    if (single === undefined) return;
    const note = targets.length === 1
      ? (single.kind === "folder" ? "" : formatBytes(single.size) + ". ") + text("files.prompt.goesNow", "It goes straight away: there is no trash yet.")
      : text("files.prompt.goNow", "They go straight away: there is no trash yet.");
    const answer = await this._confirm({
      title: targets.length === 1
        ? text("files.prompt.deleteOne", "Delete \u201c" + single.name + "\u201d?", { name: single.name })
        : text("files.prompt.deleteMany", "Delete " + targets.length + " items?", { count: targets.length }),
      note,
      confirm: text("files.commands.delete", "Delete"),
    });
    if (!answer) return;
    try {
      let listing = null;
      for (const target of targets)
        if (demo) listing = demoListing(this.path.value);
        else {
          const carlos = await this.host();
          if (carlos === null) return;
          listing = await carlos.request("files.remove", [joinPath(this.path.value, target.name)]);
        }
      if (listing !== null && typeof listing === "object") this.applyListing(/** @type {Listing} */ (listing), this.path.value);
      filesState.clearSelection();
    } catch (error) {
      this.showError(error);
    }
  }

}

export default new Files();
