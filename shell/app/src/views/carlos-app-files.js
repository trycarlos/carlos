/**
 * @file Files: the parent that composes its head, address row, places, listing, command bars, status
 * and sheets, and wires each to the files controller.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import files from "../controllers/files.js";
import system from "../controllers/system.js";

/** @import { HeadEvent } from "./carlos-files-head.js" */
/** @import { AddressEvent } from "./carlos-files-address.js" */
/** @import { PlacesEvent } from "./carlos-files-places.js" */
/** @import { ListingEvent } from "./carlos-files-listing.js" */
/** @import { CommandsEvent } from "./carlos-files-commands.js" */
/** @import { SheetsEvent } from "./carlos-files-sheets.js" */

class FilesApp extends View {
  connected() {
    void files.open();
    return null;
  }

  disconnected() {
    files.close();
    return null;
  }

  /** @param {HeadEvent} detail */
  _onHead(detail) {
    if (detail.type === "navigate") void files.navigate(detail.path);
    else if (detail.type === "filter") files.setFilter(detail.value);
    else files.closeSearch();
  }

  /** @param {AddressEvent} detail */
  _onAddress(detail) {
    if (detail.type === "back") files.goBack();
    else if (detail.type === "forward") files.goForward();
    else if (detail.type === "up") files.goUp();
    else if (detail.type === "refresh") void files.refresh();
    else if (detail.type === "navigate") void files.navigate(detail.path);
    else if (detail.type === "filter") files.setFilter(detail.value);
  }

  /** @param {PlacesEvent} detail */
  _onPlaces(detail) {
    void files.navigate(detail.path);
  }

  /** @param {ListingEvent} detail */
  _onListing(detail) {
    if (detail.type === "click") files.clickEntry(detail.entry);
    else if (detail.type === "enter") files.enterEntry(detail.entry);
    else if (detail.type === "open") files.openEntry(detail.entry);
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
    else if (id === "open-target" && target !== undefined) files.openEntry(target);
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
    const compact = system.size.value === "compact";
    const shown = files.visible.value;
    const selection = files.selection.value;
    const selected = files.selected.value;
    const searchLabel = t("files.search.folder", { name: files.folderName.value });
    const crumb = [t("files.crumb.home"), ...files.path.value.split("/").filter((part) => part.length > 0)].join(" \u203a ") + " \u00b7 " + t("files.items", { count: shown.length });
    return html`
      <div class="files-app">
        <carlos-files-head .places=${files.places.value} .path=${files.path.value} .searching=${files.searching.value}
          .filter=${files.filter.value} .folderName=${files.folderName.value}
          @carlos-files-head=${(/** @type {CustomEvent<HeadEvent>} */ event) => this._onHead(event.detail)}></carlos-files-head>
        <div class="files-crumb">${crumb}</div>
        <carlos-files-commands variant="desktop" .compact=${compact} .selectMode=${files.selectMode.value} .selection=${selection} .selected=${selected}
          @carlos-files-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-files-commands>
        <carlos-files-address .path=${files.path.value} .canBack=${files.canBack.value} .canForward=${files.canForward.value}
          .canUp=${files.canUp.value} .filter=${files.filter.value} .searchLabel=${searchLabel}
          @carlos-files-address=${(/** @type {CustomEvent<AddressEvent>} */ event) => this._onAddress(event.detail)}></carlos-files-address>
        <div class="files-body">
          <carlos-files-places .places=${files.places.value} .path=${files.path.value} .storage=${files.storage.value}
            @carlos-files-places=${(/** @type {CustomEvent<PlacesEvent>} */ event) => this._onPlaces(event.detail)}></carlos-files-places>
          <carlos-files-listing .entries=${shown} .compact=${compact} .selectMode=${files.selectMode.value}
            .selected=${selected} .selection=${selection} .filter=${files.filter.value}
            @carlos-files-listing=${(/** @type {CustomEvent<ListingEvent>} */ event) => this._onListing(event.detail)}></carlos-files-listing>
        </div>
        <carlos-files-status .items=${files.statusItems.value} .right=${files.statusRight.value} .error=${files.error.value}></carlos-files-status>
        <carlos-files-commands variant="compact" .compact=${compact} .selectMode=${files.selectMode.value} .selection=${selection} .selected=${selected}
          @carlos-files-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-files-commands>
        <carlos-files-sheets .prompt=${files.prompt.value} .sortOpen=${files.sortOpen.value}
          .sortKey=${files.sortKey.value} .sortAscending=${files.sortAscending.value}
          @carlos-files-sheets=${(/** @type {CustomEvent<SheetsEvent>} */ event) => this._onSheets(event.detail)}></carlos-files-sheets>
      </div>
    `;
  }
}

View.register("carlos-app-files", FilesApp);
