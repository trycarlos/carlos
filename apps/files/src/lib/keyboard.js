/**
 * @file The desktop's keyboard: arrows move and extend the selection, Enter opens, Backspace and
 * Alt+Left go back, Alt+Up goes up, F2 renames, Delete asks, Ctrl+C/X/V act on the clipboard,
 * Ctrl+Shift+N makes a folder, Ctrl+F and typing open the search, F5 refreshes and Escape clears.
 */

import { filesState } from "../controllers/files-state.js";

/** @typedef {{ focusSearch: () => void, iconColumns: () => number, refresh: () => Promise<void> }} KeyView */

/**
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
const editable = (target) =>
  target instanceof HTMLElement && (target.closest("input, textarea, select, [contenteditable='true']") !== null);

/**
 * @param {typeof import("../controllers/files.js").default} files
 * @param {KeyView} view
 * @param {KeyboardEvent} event
 * @returns {boolean}
 */
export const handleKey = (files, view, event) => {
  if (files.compact.value) return false;
  if (event.defaultPrevented) return false;
  const typing = editable(event.target);
  const key = event.key.toLowerCase();
  const control = event.ctrlKey || event.metaKey;

  if (typing) {
    if (event.key === "Escape" && event.target instanceof HTMLElement) event.target.blur();
    return false;
  }

  if (control && event.shiftKey && key === "n") {
    event.preventDefault();
    void files.newFolder();
    return true;
  }
  if (control && key === "a") {
    event.preventDefault();
    files.selectAll();
    return true;
  }
  if (control && key === "c") {
    event.preventDefault();
    files.copySelection();
    return true;
  }
  if (control && key === "x") {
    event.preventDefault();
    files.cutSelection();
    return true;
  }
  if (control && key === "v") {
    event.preventDefault();
    void files.paste();
    return true;
  }
  if (control && key === "f") {
    event.preventDefault();
    view.focusSearch();
    return true;
  }

  if (event.key === "F2") {
    event.preventDefault();
    void files.renameSelected();
    return true;
  }
  if (event.key === "Delete") {
    event.preventDefault();
    void files.removeSelected();
    return true;
  }
  if (event.key === "F5") {
    event.preventDefault();
    void view.refresh();
    return true;
  }
  if (event.key === "Backspace" || (event.altKey && event.key === "ArrowLeft")) {
    event.preventDefault();
    files.goBack();
    return true;
  }
  if (event.altKey && event.key === "ArrowUp") {
    event.preventDefault();
    files.goUp();
    return true;
  }
  if (event.key === "Escape") {
    if (filesState.menu !== null) filesState.closeMenu();
    else files.clearSelection();
    return true;
  }
  if (event.key === "Enter") {
    if (event.target instanceof HTMLElement && event.target.closest("[data-name]") !== null) return false;
    event.preventDefault();
    files.openFocused();
    return true;
  }

  const icons = filesState.view === "icons";
  if (event.key === "ArrowDown") {
    event.preventDefault();
    files.moveFocus(icons ? view.iconColumns() : 1, event.shiftKey);
    return true;
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    files.moveFocus(icons ? -view.iconColumns() : -1, event.shiftKey);
    return true;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    files.moveFocus(1, event.shiftKey);
    return true;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    files.moveFocus(-1, event.shiftKey);
    return true;
  }

  if (!control && !event.altKey && event.key.length === 1 && event.key !== " ") {
    event.preventDefault();
    files.setFilter(event.key);
    view.focusSearch();
    return true;
  }
  return false;
};
