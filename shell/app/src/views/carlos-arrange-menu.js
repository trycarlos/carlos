/**
 * @file The taskbar's arrange flyout: the arrangements, the three all-window actions, keep tiling
 * and the gap, anchored above the arrange button. It reads the windows and the person's choices
 * itself, closes on Escape or outside, and answers the arrow keys while it has the focus.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import preferences from "../controllers/preferences.js";
import taskbar from "../controllers/taskbar.js";
import windows from "../controllers/windows.js";
import { GAPS } from "../lib/arrange.js";

class ArrangeMenuView extends View {
  /** Whether the flyout was up last render, to put the focus in it once. @type {boolean} */
  _shown = false;

  connected() {
    this.classList.add("arrange-host");
  }

  updated() {
    const shown = taskbar.arrangeMenu.value !== null;
    if (shown && !this._shown) {
      const first = this.querySelector(".arrange-menu button");
      if (first instanceof HTMLElement) first.focus();
    }
    this._shown = shown;
  }

  /** @param {KeyboardEvent} event */
  _key(event) {
    const items = [...this.querySelectorAll(".arrange-menu button")];
    const at = items.indexOf(/** @type {Element} */ (document.activeElement));
    if (event.key === "Escape") {
      event.preventDefault();
      taskbar.closeArrange();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (items.length === 0) return;
    const next = event.key === "ArrowDown" ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
    /** @type {HTMLElement | undefined} */ (items[next])?.focus();
  }

  /** @param {"grid" | "columns" | "main" | "cascade"} kind */
  arrange(kind) {
    taskbar.closeArrange();
    windows.arrange(kind);
  }

  /** @param {null | "grid" | "main" | "columns"} kind */
  tiling(kind) {
    taskbar.closeArrange();
    windows.setTiling(kind);
  }

  /** @param {number} gap */
  gap(gap) {
    taskbar.closeArrange();
    void preferences.save({ gap });
  }

  render() {
    const anchor = taskbar.arrangeMenu.value;
    if (anchor === null) return nothing;
    const tiling = windows.tiling.value;
    const gap = windows.gap.value;
    /** @type {(null | "grid" | "main" | "columns")[]} */
    const tilings = [null, "grid", "main", "columns"];
    /** @param {null | "grid" | "main" | "columns"} kind */
    const tilingWord = (kind) => (kind === null ? t("shell.desktop.off") : kind === "grid" ? t("shell.desktop.grid") : kind === "main" ? t("shell.desktop.main") : t("shell.desktop.columns"));
    return html`<div class="arrange-menu" role="menu" style=${"left:" + anchor.x + "px;top:" + anchor.y + "px"} @keydown=${(/** @type {KeyboardEvent} */ event) => this._key(event)}>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => this.arrange("grid")}>${t("shell.desktop.grid")}</button>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => this.arrange("columns")}>${t("shell.desktop.columns")}</button>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => this.arrange("main")}>${t("shell.desktop.main")}</button>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => this.arrange("cascade")}>${t("shell.desktop.cascade")}</button>
      <div class="arrange-sep" role="separator"></div>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => { taskbar.closeArrange(); windows.maximizeAll(); }}>${t("shell.desktop.maximizeAll")}</button>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => { taskbar.closeArrange(); windows.minimizeAll(); }}>${t("shell.desktop.minimizeAll")}</button>
      <button type="button" role="menuitem" class="arrange-item" @click=${() => { taskbar.closeArrange(); windows.restoreAll(); }}>${t("shell.desktop.restoreAll")}</button>
      <div class="arrange-sep" role="separator"></div>
      <div class="arrange-label">${t("shell.desktop.keepTiling")}</div>
      ${tilings.map((kind) => html`
        <button type="button" role="menuitemradio" aria-checked=${tiling === kind} class=${"arrange-item radio" + (tiling === kind ? " on" : "")}
          @click=${() => this.tiling(kind)}>${tilingWord(kind)}</button>
      `)}
      <div class="arrange-sep" role="separator"></div>
      <div class="arrange-label">${t("shell.desktop.gaps")}</div>
      ${GAPS.map((entry) => html`
        <button type="button" role="menuitemradio" aria-checked=${gap === entry.gap} class=${"arrange-item radio" + (gap === entry.gap ? " on" : "")}
          @click=${() => this.gap(entry.gap)}>${t("shell.desktop.gap" + entry.id.charAt(0).toUpperCase() + entry.id.slice(1))}</button>
      `)}
    </div>`;
  }
}

View.register("carlos-arrange-menu", ArrangeMenuView);
