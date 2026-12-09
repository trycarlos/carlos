/**
 * @file Files' context menu: a small menu at a pointer, closed by Escape or a click outside and
 * walked with the arrow keys and Enter.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @import { MenuState } from "../controllers/files-state.js" */

/** @typedef {{ type: "select", id: string } | { type: "close" }} MenuEvent */

class FilesMenu extends View.props({
  menu: /** @type {import("@lightstart/light/types").TypeDefinition<MenuState | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  active = -1;

  connected() {
    const outside = (/** @type {Event} */ event) => {
      if (this.menu === null) return;
      const target = event.target;
      if (target instanceof Node && this.contains(target)) return;
      this.$emit("carlos-files-menu", { type: "close" });
    };
    document.addEventListener("pointerdown", outside, true);
    this.$own(() => document.removeEventListener("pointerdown", outside, true));
    return null;
  }

  updated() {
    if (this.menu === null) return;
    if (this.active < 0) this.active = this._first();
    const panel = this.querySelector(".menu");
    if (panel instanceof HTMLElement && !panel.contains(document.activeElement)) panel.focus();
  }

  /** @returns {number} */
  _first() {
    return this.menu?.items.findIndex((item) => !item.disabled && !item.separator) ?? -1;
  }

  /** @param {number} step */
  _walk(step) {
    const items = this.menu?.items ?? [];
    const enabled = items.map((item, index) => (!item.disabled && !item.separator ? index : -1)).filter((index) => index >= 0);
    if (enabled.length === 0) return;
    const at = enabled.indexOf(this.active);
    const next = at < 0 ? (step > 0 ? 0 : enabled.length - 1) : (at + step + enabled.length) % enabled.length;
    this.active = enabled[next] ?? -1;
    this.$requestUpdate();
  }

  /** @param {number} index */
  _pick(index) {
    const item = this.menu?.items[index];
    if (item === undefined || item.disabled || item.separator) return;
    this.$emit("carlos-files-menu", { type: "select", id: item.id });
  }

  _key(/** @type {{ key: string, preventDefault: () => void }} */ event) {
    if (event.key === "Escape") {
      event.preventDefault();
      this.$emit("carlos-files-menu", { type: "close" });
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      this._walk(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this._walk(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      this._pick(this.active);
    }
  }

  render() {
    const menu = this.menu;
    if (menu === null) return nothing;
    return html`
      <div class="menu" role="menu" tabindex="-1" style=${"left:" + menu.x + "px;top:" + menu.y + "px"} @keydown=${(event) => this._key(event)}>
        ${menu.items.map((item, index) => item.separator
          ? html`<div class="menu-sep" role="separator"></div>`
          : html`<button type="button" role="menuitem" class=${"menu-item" + (index === this.active ? " on" : "") + (item.danger === true ? " danger" : "")}
              ?disabled=${item.disabled === true}
              @pointerenter=${() => { this.active = index; this.$requestUpdate(); }}
              @click=${() => this._pick(index)}>
              ${item.icon !== undefined ? html`<lc-icon name=${item.icon}></lc-icon>` : nothing}
              <span>${item.label}</span>
            </button>`)}
      </div>
    `;
  }
}

View.register("carlos-files-menu", FilesMenu);
