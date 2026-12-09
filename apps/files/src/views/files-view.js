/**
 * @file Files: the route's view, composing the head, address row, places, listing, command bars,
 * status and sheets, and wiring each to the files controller. The route is the state: "/" is the
 * home and "/folder/<encoded path>" a folder, so Back follows the way the person came and a woken
 * app reopens the folder it was in. The folder is read from the address, on every change of it and on
 * Back, since the route "/" carries no parameter and the view would keep the folder it left. The
 * list's scroll, selection and open sheet live in the props bound to `resume`.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import files from "../controllers/files.js";
import { filesState } from "../controllers/files-state.js";
import { pathFromLocation } from "../lib/files.js";

/** @import { HeadEvent } from "./files-head.js" */
/** @import { AddressEvent } from "./files-address.js" */
/** @import { PlacesEvent } from "./files-places.js" */
/** @import { ListingEvent } from "./files-listing.js" */
/** @import { CommandsEvent } from "./files-commands.js" */
/** @import { SheetsEvent } from "./files-sheets.js" */

class FilesView extends View.props({
  path: T.string({ defaultValue: "" }),
}) {
  /** @type {string | null} */
  _shown = null;

  connected() {
    this._follow();
    const back = () => this._follow();
    globalThis.addEventListener("popstate", back);
    this.$own(() => globalThis.removeEventListener("popstate", back));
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
    else if (detail.type === "refresh") void files.refresh();
    else if (detail.type === "navigate") files.navigateTo(detail.path);
    else if (detail.type === "filter") files.setFilter(detail.value);
  }

  /** @param {PlacesEvent} detail */
  _onPlaces(detail) {
    files.navigateTo(detail.path);
  }

  /** @param {ListingEvent} detail */
  _onListing(detail) {
    if (detail.type === "scroll") filesState.setScroll(detail.top ?? 0);
    else if (detail.entry === undefined) {}
    else if (detail.type === "click") files.clickEntry(detail.entry);
    else if (detail.type === "enter") files.enterEntry(detail.entry);
    else if (detail.type === "open") void files.openEntry(detail.entry);
    else files.enterSelection(detail.entry);
  }

  /** @param {CommandsEvent} detail */
  _onCommands(detail) {
    const id = detail.id;
    const selection = files.selection.value;
    const target = selection.length === 1 ? selection[0] : undefined;
    if (id === "new-folder") void files.newFolder();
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
      <div class="files-app">
        <carlos-files-head .places=${files.places.value} .path=${files.path.value} .searching=${filesState.searching}
          .filter=${filesState.filter} .folderName=${files.folderName.value}
          @carlos-files-head=${(/** @type {CustomEvent<HeadEvent>} */ event) => this._onHead(event.detail)}></carlos-files-head>
        <div class="files-crumb">${crumb}</div>
        <carlos-files-commands variant="desktop" .compact=${compact} .selectMode=${filesState.selectMode} .selection=${selection} .selected=${selected}
          @carlos-files-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-files-commands>
        <carlos-files-address .path=${files.path.value} .canBack=${files.canBack.value} .canForward=${files.canForward.value}
          .canUp=${files.canUp.value} .filter=${filesState.filter} .searchLabel=${searchLabel}
          @carlos-files-address=${(/** @type {CustomEvent<AddressEvent>} */ event) => this._onAddress(event.detail)}></carlos-files-address>
        <div class="files-body">
          <carlos-files-places .places=${files.places.value} .path=${files.path.value} .storage=${files.storage.value}
            @carlos-files-places=${(/** @type {CustomEvent<PlacesEvent>} */ event) => this._onPlaces(event.detail)}></carlos-files-places>
          <carlos-files-listing .entries=${shown} .compact=${compact} .selectMode=${filesState.selectMode}
            .selected=${selected} .selection=${selection} .filter=${filesState.filter} .error=${files.error.value}
            @carlos-files-listing=${(/** @type {CustomEvent<ListingEvent>} */ event) => this._onListing(event.detail)}></carlos-files-listing>
        </div>
        <carlos-files-status .items=${files.statusItems.value} .right=${files.statusRight.value} .error=${files.error.value}></carlos-files-status>
        <carlos-files-commands variant="compact" .compact=${compact} .selectMode=${filesState.selectMode} .selection=${selection} .selected=${selected}
          @carlos-files-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-files-commands>
        <carlos-files-sheets .prompt=${filesState.prompt} .sortOpen=${filesState.sortOpen}
          .sortKey=${filesState.sortKey} .sortAscending=${filesState.sortAscending}
          @carlos-files-sheets=${(/** @type {CustomEvent<SheetsEvent>} */ event) => this._onSheets(event.detail)}></carlos-files-sheets>
      </div>
    `;
  }
}

View.register("files-view", FilesView);
