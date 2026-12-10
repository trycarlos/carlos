/**
 * @file Files: the route's view, composing the head, address row, places, listing, command bars,
 * status, menu and sheets, and wiring each to the controller. The route is the state: "/" is the
 * home and "/folder/<encoded path>" a folder, so Back follows the way the person came. The desktop
 * adds the marquee, drag and drop, the keyboard and the context menu on top of the same data.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import files from "../controllers/files.js";
import { filesState } from "../controllers/files-state.js";
import { handleKey } from "../lib/keyboard.js";
import { FilesPointer } from "../lib/pointer.js";
import { pathFromLocation } from "../lib/files.js";

/** @import { Entry } from "../../../../shell/contract.ts" */
/** @import { HeadEvent } from "./files-head.js" */
/** @import { AddressEvent } from "./files-address.js" */
/** @import { PlacesEvent } from "./files-places.js" */
/** @import { ListingEvent } from "./files-listing.js" */
/** @import { CommandsEvent } from "./files-commands.js" */
/** @import { SheetsEvent } from "./files-sheets.js" */
/** @import { MenuEvent } from "./files-menu.js" */

class FilesView extends View.props({
  path: T.string({ defaultValue: "" }),
}) {
  /** @type {string | null} */
  _shown = null;
  _suppressClick = false;
  /** @type {FilesPointer | null} */
  _pointer = null;

  connected() {
    this._follow();
    const back = () => this._follow();
    globalThis.addEventListener("popstate", back);
    this.$own(() => globalThis.removeEventListener("popstate", back));
    const keys = (/** @type {KeyboardEvent} */ event) => handleKey(files, this, event);
    globalThis.addEventListener("keydown", keys);
    this.$own(() => globalThis.removeEventListener("keydown", keys));
    this.$own(() => this._pointer?.stop());
    files.focusSearch = () => this.focusSearch();
    this._pointer = new FilesPointer(files, this, {
      marquee: (rect) => this._marquee(rect),
      suppress: () => {
        this._suppressClick = true;
        setTimeout(() => { this._suppressClick = false; }, 0);
      },
    });
    return null;
  }

  _follow() {
    const target = pathFromLocation(globalThis.location?.pathname ?? "/");
    if (this._shown === target) return;
    this._shown = target;
    void files.show(target);
  }

  firstUpdated() {
    this._syncSize();
    this._restore();
  }

  updated() {
    this._syncSize();
    this._follow();
    this._restore();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = files.compact.value ? "compact" : "expanded";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  _restore() {
    const rows = this.$(".rows");
    if (!(rows instanceof HTMLElement) || rows.scrollTop === filesState.scroll) return;
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      const current = this.$(".rows");
      if (current instanceof HTMLElement) current.scrollTop = filesState.scroll;
    });
  }

  focusSearch() {
    const search = /** @type {HTMLElement & { focusInput?: () => void }} */ (this.$("#files-search") ?? this.querySelector("lc-search"));
    if (typeof search.focusInput === "function") search.focusInput();
    else search.querySelector("input")?.focus();
  }

  /** @returns {Promise<void>} */
  async refresh() {
    const listing = /** @type {HTMLElement & { refresh?: () => Promise<void> }} */ (this.querySelector("carlos-files-listing"));
    if (typeof listing?.refresh === "function") await listing.refresh();
    else await files.refresh();
  }

  /** @returns {number} */
  iconColumns() {
    const tiles = Array.from(this.querySelectorAll(".grid .tile"));
    const first = tiles[0];
    if (!(first instanceof HTMLElement)) return 1;
    const top = first.offsetTop;
    return Math.max(1, tiles.filter((tile) => tile instanceof HTMLElement && tile.offsetTop === top).length);
  }

  /** @param {{ left: number, top: number, width: number, height: number } | null} rect */
  _marquee(rect) {
    const box = this.$(".marquee");
    if (!(box instanceof HTMLElement)) return;
    if (rect === null) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.style.left = rect.left + "px";
    box.style.top = rect.top + "px";
    box.style.width = rect.width + "px";
    box.style.height = rect.height + "px";
  }

  /** @param {HeadEvent} detail */
  _onHead(detail) {
    if (detail.type === "navigate") files.navigateTo(detail.path);
    else if (detail.type === "filter") files.setFilter(detail.value);
    else files.closeSearch();
  }

  /** @param {AddressEvent} detail */
  _onAddress(detail) {
    if (detail.type === "back") files.goBack();
    else if (detail.type === "forward") files.goForward();
    else if (detail.type === "up") files.goUp();
    else if (detail.type === "refresh") void this.refresh();
    else if (detail.type === "navigate") files.navigateTo(detail.path);
    else if (detail.type === "filter") files.setFilter(detail.value);
  }

  /** @param {PlacesEvent} detail */
  _onPlaces(detail) {
    files.navigateTo(detail.path);
  }

  /** @param {ListingEvent} detail */
  _onListing(detail) {
    const entry = "entry" in detail ? detail.entry : undefined;
    if (detail.type === "scroll") filesState.setScroll(detail.top ?? 0);
    else if (detail.type === "sort") files.sortBy(detail.key);
    else if (detail.type === "clear") {
      if (!this._suppressClick) files.clearSelection();
      this._suppressClick = false;
    } else if (detail.type === "menu") this._menu(detail.entry, detail.x, detail.y);
    else if (entry === undefined) {}
    else if (detail.type === "click") {
      if (!this._suppressClick) files.clickEntry(entry, { ctrl: detail.ctrl, meta: detail.meta, shift: detail.shift });
      this._suppressClick = false;
    } else if (detail.type === "enter") void files.openEntry(entry);
    else if (detail.type === "open") void files.openEntry(entry);
    else if (detail.type === "rename") files.beginRename(entry);
    else if (detail.type === "rename-cancel") files.cancelRename();
    else files.enterSelection(entry);
  }

  /** @param {Entry | undefined} entry @param {number} x @param {number} y */
  _menu(entry, x, y) {
    if (files.compact.value) return;
    if (entry !== undefined) {
      const chosen = files.selection.value.some((item) => item.name === entry.name);
      if (!chosen) files.selectEntry(entry);
    }
    filesState.openMenu(x, y, entry === undefined ? this._spaceMenu() : this._itemMenu());
  }

  /** @returns {import("../controllers/files-state.js").MenuItem[]} */
  _itemMenu() {
    return [
      { id: "open", label: t("files.commands.open"), icon: "os-right" },
      { id: "cut", label: t("files.commands.cut"), icon: "scissors", separator: false },
      { id: "copy", label: t("files.commands.copy"), icon: "copy" },
      { id: "rename", label: t("files.commands.rename"), icon: "os-notes" },
      { id: "delete", label: t("files.commands.delete"), icon: "os-x", danger: true },
    ];
  }

  /** @returns {import("../controllers/files-state.js").MenuItem[]} */
  _spaceMenu() {
    return [
      { id: "new-folder", label: t("files.commands.newFolder"), icon: "os-plus" },
      { id: "paste", label: t("files.commands.paste"), icon: "clipboard-paste", disabled: files.clipboard.value === null },
      { id: "sort", label: t("files.commands.sortBy"), icon: "arrow-up-down" },
      { id: "view", label: filesState.view === "icons" ? t("files.view.details") : t("files.view.icons"), icon: filesState.view === "icons" ? "os-list" : "os-gridview" },
      { id: "refresh", label: t("files.address.refresh"), icon: "os-reload" },
    ];
  }

  /** @param {MenuEvent} detail */
  _onMenu(detail) {
    if (detail.type === "close") {
      filesState.closeMenu();
      return;
    }
    const id = detail.id;
    if (id === "open") files.openSelected();
    else if (id === "cut") files.cutSelection();
    else if (id === "copy") files.copySelection();
    else if (id === "paste") void files.paste();
    else if (id === "rename") void files.renameSelected();
    else if (id === "delete") void files.removeSelected();
    else if (id === "new-folder") void files.newFolder();
    else if (id === "sort") files.openSort();
    else if (id === "view") files.toggleView();
    else if (id === "refresh") void this.refresh();
    filesState.closeMenu();
  }

  /** @param {CommandsEvent} detail */
  _onCommands(detail) {
    const id = detail.id;
    const selection = files.selection.value;
    const target = selection.length === 1 ? selection[0] : undefined;
    if (id === "new-folder") void files.newFolder();
    else if (id === "refresh") void this.refresh();
    else if (id === "cut") files.cutSelection();
    else if (id === "copy") files.copySelection();
    else if (id === "paste") void files.paste();
    else if (id === "view") files.toggleView();
    else if (id === "rename-selected") void files.renameSelected();
    else if (id === "delete-selected") void files.removeSelected();
    else if (id === "search") files.openSearch();
    else if (id === "sort") files.openSort();
    else if (id === "select") files.enterSelection();
    else if (id === "open-selected") files.openSelected();
    else if (id === "delete-selection") void files.deleteSelection();
    else if (id === "rename-target" && target !== undefined) void files.renameTarget(target);
    else if (id === "open-target" && target !== undefined) void files.openEntry(target);
    else if (id === "cancel-selection") files.cancelSelection();
  }

  /** @param {SheetsEvent} detail */
  _onSheets(detail) {
    if (detail.type === "prompt-close") files.finishPrompt(null);
    else if (detail.type === "prompt-value") files.setPromptValue(detail.value);
    else if (detail.type === "prompt-finish") files.finishPrompt(detail.value);
    else if (detail.type === "sort-close") files.closeSort();
    else if (detail.type === "sort-key") files.setSortKey(detail.key);
    else files.setSortAscending(detail.ascending === true);
  }

  render() {
    const compact = files.compact.value;
    const shown = files.visible.value;
    const selection = files.selection.value;
    const selected = files.selected.value;
    const searchLabel = t("files.search.folder", { name: files.folderName.value });
    const crumb = [t("files.crumb.home"), ...files.path.value.split("/").filter((part) => part.length > 0)].join(" \u203a ") + " \u00b7 " + t("files.items", { count: shown.length });
    return html`
      <div class="files-app" @pointerdown=${(/** @type {PointerEvent} */ event) => this._pointer?.down(event)}>
        ${compact ? html`<carlos-files-head .places=${files.places.value} .path=${files.path.value} .searching=${filesState.searching}
          .filter=${filesState.filter} .folderName=${files.folderName.value}
          @carlos-files-head=${(/** @type {CustomEvent<HeadEvent>} */ event) => this._onHead(event.detail)}></carlos-files-head>` : ""}
        ${compact ? html`<div class="files-crumb">${crumb}</div>` : ""}
        <carlos-files-commands variant="desktop" .compact=${compact} .selectMode=${filesState.selectMode} .selection=${selection} .selected=${selected}
          .hasClipboard=${files.clipboard.value !== null} .view=${filesState.view}
          @carlos-files-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-files-commands>
        <carlos-files-address .path=${files.path.value} .canBack=${files.canBack.value} .canForward=${files.canForward.value}
          .canUp=${files.canUp.value} .filter=${filesState.filter} .searchLabel=${searchLabel}
          @carlos-files-address=${(/** @type {CustomEvent<AddressEvent>} */ event) => this._onAddress(event.detail)}></carlos-files-address>
        <div class="files-body">
          <carlos-files-places .places=${files.places.value} .path=${files.path.value} .storage=${files.storage.value}
            @carlos-files-places=${(/** @type {CustomEvent<PlacesEvent>} */ event) => this._onPlaces(event.detail)}></carlos-files-places>
          <carlos-files-listing .entries=${shown} .compact=${compact} .selectMode=${filesState.selectMode}
            .selected=${selected} .selection=${selection} .filter=${filesState.filter} .error=${files.error.value}
            .view=${filesState.view} .sortKey=${filesState.sortKey} .sortAscending=${filesState.sortAscending} .renaming=${filesState.renaming}
            @carlos-files-listing=${(/** @type {CustomEvent<ListingEvent>} */ event) => this._onListing(event.detail)}></carlos-files-listing>
        </div>
        <carlos-files-status .items=${files.statusItems.value} .right=${files.statusRight.value} .error=${files.error.value}></carlos-files-status>
        <carlos-files-commands variant="compact" .compact=${compact} .selectMode=${filesState.selectMode} .selection=${selection} .selected=${selected}
          @carlos-files-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-files-commands>
        <carlos-files-sheets .prompt=${filesState.prompt} .sortOpen=${filesState.sortOpen}
          .sortKey=${filesState.sortKey} .sortAscending=${filesState.sortAscending}
          @carlos-files-sheets=${(/** @type {CustomEvent<SheetsEvent>} */ event) => this._onSheets(event.detail)}></carlos-files-sheets>
        <carlos-files-menu .menu=${filesState.menu}
          @carlos-files-menu=${(/** @type {CustomEvent<MenuEvent>} */ event) => this._onMenu(event.detail)}></carlos-files-menu>
        <div class="marquee" hidden></div>
      </div>
    `;
  }
}

View.register("files-view", FilesView);
