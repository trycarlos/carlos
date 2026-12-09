/**
 * @file One entry in Files' list: its icon, name and details, selected or not, and the press that
 * opens, enters, selects, renames or asks for its menu.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { dateText, formatBytes, kindOf } from "../lib/files.js";

/** @import { Entry } from "../../../../shell/contract.ts" */
/** @import { RenameEvent } from "./files-rename.js" */

/** @typedef {{ type: "click" | "open" | "enter" | "select", ctrl?: boolean, meta?: boolean, shift?: boolean } | { type: "rename" | "rename-cancel" } | { type: "menu", x: number, y: number }} RowEvent */

class FilesRow extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<Entry>} */ (T.object({ attribute: false })),
  selected: T.boolean({ defaultValue: false }),
  compact: T.boolean({ defaultValue: false }),
  selectMode: T.boolean({ defaultValue: false }),
  renaming: T.boolean({ defaultValue: false }),
}) {
  /** @type {ReturnType<typeof setTimeout> | null} */
  _pressTimer = null;
  _pressX = 0;
  _pressY = 0;
  _suppressClick = false;
  _lastClick = 0;
  _renameOpen = false;

  disconnected() {
    this._pressStop();
    return null;
  }

  _pressStart(/** @type {PointerEvent} */ event) {
    if (this.selectMode || !event.isPrimary || event.button !== 0) return;
    if (!this.compact) return;
    this._suppressClick = false;
    this._pressX = event.clientX;
    this._pressY = event.clientY;
    this._pressStop();
    this._pressTimer = setTimeout(() => {
      this._pressTimer = null;
      this._suppressClick = true;
      this.$emit("carlos-files-row", { type: "select" });
    }, 500);
  }

  _pressMove(/** @type {PointerEvent} */ event) {
    if (this._pressTimer === null) return;
    if (Math.abs(event.clientX - this._pressX) > 8 || Math.abs(event.clientY - this._pressY) > 8) this._pressStop();
  }

  _pressStop() {
    if (this._pressTimer !== null) {
      clearTimeout(this._pressTimer);
      this._pressTimer = null;
    }
  }

  /** @param {MouseEvent} event */
  _click(event) {
    if (this._suppressClick) {
      this._suppressClick = false;
      return;
    }
    const now = Date.now();
    const onName = event.target instanceof Element && event.target.closest(".row-name") !== null;
    if (!this.compact && this.selected && onName && now - this._lastClick > 280 && now - this._lastClick < 750) {
      this._renameOpen = true;
      setTimeout(() => { this._renameOpen = false; }, 800);
      this.$emit("carlos-files-row", { type: "rename" });
    } else this.$emit("carlos-files-row", { type: "click", ctrl: event.ctrlKey, meta: event.metaKey, shift: event.shiftKey });
    this._lastClick = now;
  }

  _open() {
    if (this._renameOpen) {
      this._renameOpen = false;
      return;
    }
    this.$emit("carlos-files-row", { type: "open" });
  }

  /** @param {CustomEvent<RenameEvent>} event */
  _rename(event) {
    event.stopPropagation();
    if (event.detail.type === "commit") this.$emit("carlos-files-row", { type: "rename", name: event.detail.name });
    else this.$emit("carlos-files-row", { type: "rename-cancel" });
  }

  /** @param {MouseEvent} event */
  _menu(event) {
    event.preventDefault();
    event.stopPropagation();
    this.$emit("carlos-files-row", { type: "menu", x: event.clientX, y: event.clientY });
  }

  _sub() {
    const fallback = this.entry.kind === "folder" ? t("files.row.folder") : t("files.row.file");
    const details = [this.entry.type || fallback];
    if (this.entry.kind !== "folder") details.push(formatBytes(this.entry.size));
    const when = dateText(this.entry.modified);
    if (when.length > 0) details.push(when);
    return details.join(" \u00b7 ");
  }

  render() {
    const entry = this.entry;
    const [iconName, color] = kindOf(entry);
    const type = entry.type || (entry.kind === "folder" ? t("files.row.folder") : t("files.row.file"));
    return html`
      <div
        class=${"row" + (this.selected ? " on" : "")}
        data-name=${entry.name}
        tabindex="0"
        @click=${(/** @type {MouseEvent} */ event) => this._click(event)}
        @dblclick=${() => this._open()}
        @keydown=${(/** @type {KeyboardEvent} */ event) => { if (event.key === "Enter") this.$emit("carlos-files-row", { type: "enter" }); }}
        @pointerdown=${(/** @type {PointerEvent} */ event) => this._pressStart(event)}
        @pointermove=${(/** @type {PointerEvent} */ event) => this._pressMove(event)}
        @pointerup=${() => this._pressStop()}
        @pointercancel=${() => this._pressStop()}
        @pointerleave=${() => this._pressStop()}
        @contextmenu=${(/** @type {MouseEvent} */ event) => this._menu(event)}
      >
        <span class="n">
          <span class="k" style=${"background:" + color}><lc-icon name=${"os-" + (iconName)}></lc-icon></span>
          ${this.renaming
            ? html`<carlos-files-rename .value=${entry.name} @carlos-files-rename=${(/** @type {CustomEvent<RenameEvent>} */ event) => this._rename(event)}></carlos-files-rename>`
            : html`<span class="row-name">${entry.name}</span>`}
          <span class="row-sub">${this._sub()}</span>
        </span>
        <span class="m">${dateText(entry.modified)}</span>
        <span class="m">${type}</span>
        <span class="m">${entry.kind === "folder" ? "" : formatBytes(entry.size)}</span>
      </div>
    `;
  }
}

View.register("carlos-files-row", FilesRow);
