/**
 * @file One entry in Files' list: its icon, name and details, selected or not, and the press that
 * opens, enters or starts a selection on it.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { dateText, formatBytes, kindOf } from "../lib/files.js";

/** @import { Entry } from "../../../../shell/contract.ts" */

/** @typedef {{ type: "click" | "open" | "enter" | "select" }} RowEvent */

class FilesRow extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<Entry>} */ (T.object({ attribute: false })),
  selected: T.boolean({ defaultValue: false }),
  compact: T.boolean({ defaultValue: false }),
  selectMode: T.boolean({ defaultValue: false }),
}) {
  /** @type {ReturnType<typeof setTimeout> | null} */
  _pressTimer = null;
  _pressX = 0;
  _pressY = 0;
  _suppressClick = false;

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

  _click() {
    if (this._suppressClick) {
      this._suppressClick = false;
      return;
    }
    this.$emit("carlos-files-row", { type: "click" });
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
        tabindex="0"
        @click=${() => this._click()}
        @dblclick=${() => this.$emit("carlos-files-row", { type: "open" })}
        @keydown=${(/** @type {KeyboardEvent} */ event) => { if (event.key === "Enter") this.$emit("carlos-files-row", { type: "enter" }); }}
        @pointerdown=${(/** @type {PointerEvent} */ event) => this._pressStart(event)}
        @pointermove=${(/** @type {PointerEvent} */ event) => this._pressMove(event)}
        @pointerup=${() => this._pressStop()}
        @pointercancel=${() => this._pressStop()}
        @pointerleave=${() => this._pressStop()}
        @contextmenu=${(/** @type {Event} */ event) => event.preventDefault()}
      >
        <span class="n">
          <span class="k" style=${"background:" + color}><lc-icon name=${"os-" + (iconName)}></lc-icon></span>
          <span class="row-name">${entry.name}</span>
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
