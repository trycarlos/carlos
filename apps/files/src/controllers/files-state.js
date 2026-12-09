/**
 * @file What Files is holding that is not the route: the listing's scroll, the selection, the
 * search and sort, and the open sheet (New folder, Rename, Delete). All are props bound to the
 * `resume` adapter, so an app carlOS puts to sleep comes back with its list where it was, its
 * selection lit and its sheet still open.
 */
import { defineController } from "@lightstart/light/controller";

/** @import { SortKey } from "../lib/files.js" */

/**
 * The inline prompt: a name field for New folder and Rename, a question for Delete.
 * @typedef {{ title: string, value?: string, note?: string, confirm?: string }} PromptState
 */

/**
 * @typedef {{ id: string, label: string, icon?: string, disabled?: boolean, danger?: boolean, separator?: boolean }} MenuItem
 * @typedef {{ x: number, y: number, items: MenuItem[] }} MenuState
 */

export const filesState = defineController({
  name: "files-state",

  props: {
    path: "",
    scroll: 0,
    selected: "",
    selection: /** @type {string[]} */ ([]),
    selectMode: false,
    anchor: "",
    view: /** @type {"details" | "icons"} */ ("details"),
    renaming: "",
    prompt: /** @type {PromptState | null} */ (null),
    menu: /** @type {MenuState | null} */ (null),
    sortOpen: false,
    sortKey: /** @type {SortKey} */ ("name"),
    sortAscending: true,
    searching: false,
    filter: "",
  },

  sync: {
    path: "resume",
    scroll: "resume",
    selected: "resume",
    selection: "resume",
    selectMode: "resume",
    anchor: "resume",
    view: "resume",
    prompt: "resume",
    sortOpen: "resume",
    sortKey: "resume",
    sortAscending: "resume",
    searching: "resume",
    filter: "resume",
  },

  /** @param {number} top */
  setScroll(top) {
    this.scroll = top;
  },

  /** @param {string} path */
  setPath(path) {
    this.path = path;
  },

  /**
   * A new folder starts with nothing selected, unfiltered and unsearched; a return to the same
   * folder keeps what was held, so a woken app shows its selection and sheet again.
   * @param {string} path
   */
  enterFolder(path) {
    if (this.path === path) return;
    this.path = path;
    this.scroll = 0;
    this.selected = "";
    this.selection = [];
    this.selectMode = false;
    this.anchor = "";
    this.renaming = "";
    this.menu = null;
    this.prompt = null;
    this.sortOpen = false;
    this.searching = false;
    this.filter = "";
  },

  /** @param {string} name */
  select(name) {
    this.selected = name;
    this.selection = [];
    this.anchor = name;
  },

  /**
   * @param {string[]} names
   * @param {string} [anchor]
   */
  setSelection(names, anchor) {
    const clean = names.filter((name) => name.length > 0);
    this.selection = clean;
    this.selected = anchor !== undefined && clean.includes(anchor) ? anchor : clean[0] ?? "";
    this.anchor = this.selected;
    this.selectMode = false;
  },

  /** @param {string} name */
  toggleSelected(name) {
    this.selection = this.selection.includes(name) ? this.selection.filter((item) => item !== name) : [...this.selection, name];
    this.selected = name;
    this.anchor = name;
    this.selectMode = false;
  },

  clearSelection() {
    this.selected = "";
    this.selection = [];
    this.selectMode = false;
    this.anchor = "";
  },

  /** @param {string} view */
  setView(view) {
    this.view = view === "icons" ? "icons" : "details";
  },

  /** @param {string} name */
  setRenaming(name) {
    this.renaming = name;
  },

  /** @param {number} x @param {number} y @param {MenuItem[]} items */
  openMenu(x, y, items) {
    this.menu = { x, y, items };
  },

  closeMenu() {
    this.menu = null;
  },

  /** @param {string} name */
  toggleSelection(name) {
    this.selection = this.selection.includes(name) ? this.selection.filter((item) => item !== name) : [...this.selection, name];
  },

  /** @param {string} mode */
  startSelection(mode = "") {
    this.selectMode = true;
    this.selected = "";
    this.selection = mode.length > 0 ? [mode] : [];
  },

  /** @param {PromptState | null} prompt */
  setPrompt(prompt) {
    this.prompt = prompt;
  },

  /** @param {string} value */
  setPromptValue(value) {
    if (this.prompt !== null) this.prompt = { ...this.prompt, value };
  },

  /** @param {string} value */
  setFilter(value) {
    this.filter = value;
  },

  openSearch() {
    this.searching = true;
    this.filter = "";
  },

  closeSearch() {
    this.searching = false;
    this.filter = "";
  },

  openSort() {
    this.sortOpen = true;
  },

  closeSort() {
    this.sortOpen = false;
  },

  /** @param {SortKey} key */
  setSortKey(key) {
    this.sortKey = key;
  },

  /** @param {boolean} ascending */
  setSortAscending(ascending) {
    this.sortAscending = ascending;
  },
});

export default filesState;
