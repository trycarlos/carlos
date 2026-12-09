/**
 * @file One entry in Files' icons view: a large icon with its name under it, selected or not, and
 * the press that opens, selects, renames or asks for its menu.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { kindOf } from "../lib/files.js";

/** @import { Entry } from "../../../../shell/contract.ts" */
/** @import { RenameEvent } from "./files-rename.js" */

class FilesTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<Entry>} */ (T.object({ attribute: false })),
  selected: T.boolean({ defaultValue: false }),
  renaming: T.boolean({ defaultValue: false }),
}) {
  _lastClick = 0;
  _renameOpen = false;

  /** @param {MouseEvent} event */
  _click(event) {
    const now = Date.now();
    const onName = event.target instanceof Element && event.target.closest(".tile-name") !== null;
    if (this.selected && onName && now - this._lastClick > 280 && now - this._lastClick < 750) {
      this._renameOpen = true;
      setTimeout(() => { this._renameOpen = false; }, 800);
      this.$emit("carlos-files-tile", { type: "rename" });
    } else this.$emit("carlos-files-tile", { type: "click", ctrl: event.ctrlKey, meta: event.metaKey, shift: event.shiftKey });
    this._lastClick = now;
  }

  _open() {
    if (this._renameOpen) {
      this._renameOpen = false;
      return;
    }
    this.$emit("carlos-files-tile", { type: "open" });
  }

  /** @param {CustomEvent<RenameEvent>} event */
  _rename(event) {
    event.stopPropagation();
    if (event.detail.type === "commit") this.$emit("carlos-files-tile", { type: "rename", name: event.detail.name });
    else this.$emit("carlos-files-tile", { type: "rename-cancel" });
  }

  /** @param {MouseEvent} event */
  _menu(event) {
    event.preventDefault();
    event.stopPropagation();
    this.$emit("carlos-files-tile", { type: "menu", x: event.clientX, y: event.clientY });
  }

  render() {
    const entry = this.entry;
    const [iconName, color] = kindOf(entry);
    return html`
      <div class=${"tile" + (this.selected ? " on" : "")} data-name=${entry.name} tabindex="0"
        @click=${(/** @type {MouseEvent} */ event) => this._click(event)}
        @dblclick=${() => this._open()}
        @keydown=${(/** @type {KeyboardEvent} */ event) => { if (event.key === "Enter") this.$emit("carlos-files-tile", { type: "enter" }); }}
        @contextmenu=${(/** @type {MouseEvent} */ event) => this._menu(event)}>
        <span class="tile-icon" style=${"background:" + color}><lc-icon name=${"os-" + (iconName)}></lc-icon></span>
        ${this.renaming
          ? html`<carlos-files-rename .value=${entry.name} @carlos-files-rename=${(/** @type {CustomEvent<RenameEvent>} */ event) => this._rename(event)}></carlos-files-rename>`
          : html`<span class="tile-name">${entry.name}</span>`}
      </div>
    `;
  }
}

View.register("carlos-files-tile", FilesTile);
