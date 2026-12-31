/**
 * @file A desktop window's frame: its title bar with the app's mark, the extra, spacer and caption
 * buttons, the content the default slot fills, and the resize handles. Presentational: the view
 * above it reads the windows controller and acts on `minimize`, `maximize`, `close` and `focus`, and
 * whoever drags the window by its title bar reads the double-click there too.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @import { AppRecord } from "../app-mark/mark.js" */

/** @typedef {AppRecord & { kind?: string, window?: { bare?: boolean } | null }} WindowApp */

export default defineComponent({
  tag: "carlos-window",
  style: true,
  props: {
    title: T.string({ defaultValue: "" }),
    app: /** @type {import("@lightstart/light/types").TypeDefinition<WindowApp | string | null>} */ (T.union({ types: [T.object(), T.string()], attribute: false, defaultValue: null })),
    titleClass: T.string({ defaultValue: "" }),
    focused: T.boolean({ defaultValue: false }),
    maximized: T.boolean({ defaultValue: false }),
    resizable: T.boolean({ defaultValue: true }),
  },
  events: {
    minimize: T.object({}),
    maximize: T.object({}),
    close: T.object({}),
    focus: T.object({}),
  },

  connected() {
    this.classList.add("fwin");
    const focus = () => this.$emit("focus", {});
    this.addEventListener("pointerdown", focus);
    this.$own(() => this.removeEventListener("pointerdown", focus));
  },

  /** @param {WindowApp | string | null} app */
  _bare(app) {
    return typeof app !== "string" && app !== null && app.kind === "shell" && app.window?.bare === true;
  },

  /** @param {WindowApp | string | null} app */
  _mark(app) {
    if (typeof app === "string") return html`<span class=${"app-icon " + app + " small"}><lc-icon name=${"os-app-" + app}></lc-icon></span>`;
    if (app === null) return nothing;
    const name = app.kind === "shell" ? "app-icon " + app.id + " small" : "app-icon small";
    return html`<carlos-app-mark class=${name} .app=${app}></carlos-app-mark>`;
  },

  render() {
    const app = this.app;
    this.classList.toggle("focused", this.focused === true);
    this.classList.toggle("maximized", this.maximized === true);
    this.classList.toggle("bare", this._bare(app));
    return html`
      <header class=${"titlebar" + (this.titleClass.length > 0 ? " " + this.titleClass : "")}>
        ${this._bare(app) ? nothing : html`${this._mark(app)}<span class="titlebar-title">${this.title}</span>`}
        <div class="titlebar-extra"></div>
        <span class="titlebar-spacer"></span>
        <div class="caption">
          <button type="button" class="cap-btn" aria-label="Minimise" @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this.$emit("minimize", {}); }}><lc-icon name="os-min"></lc-icon></button>
          ${this.resizable ? html`<button type="button" class="cap-btn" aria-label=${this.maximized ? "Restore" : "Maximise"} @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this.$emit("maximize", {}); }}><lc-icon name=${"os-" + (this.maximized ? "restore" : "max")}></lc-icon></button>` : nothing}
          <button type="button" class="cap-btn close" aria-label="Close" @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this.$emit("close", {}); }}><lc-icon name="os-x"></lc-icon></button>
        </div>
      </header>
      <slot class="win-content" part="carlos-window-content"></slot>
      ${this.resizable
        ? html`<div class="rz rz-l"></div><div class="rz rz-t"></div><div class="rz rz-r"></div><div class="rz rz-b"></div>
          <div class="rz rz-tl"></div><div class="rz rz-tr"></div><div class="rz rz-bl"></div><div class="rz rz-br"></div>`
        : nothing}
    `;
  },
});

/**
 * Window
 *
 * @component
 * @tag carlos-window
 *
 * A desktop window's frame: the title bar with the app's mark, title and the Minimise, Maximise or
 * Restore and Close buttons, the app's view in the default slot, and the right, bottom and corner
 * resize handles. It draws only what it is handed and answers with `minimize`, `maximize`, `close`
 * and `focus` on a press.
 *
 * @prop {string} title The window's title.
 * @prop {WindowApp | string | null} app The app's record, or the id of the fallback glyph; null draws no mark. A shell app whose `window.bare` is true (the Browser) draws its own title bar at the top of its view, and the frame lays only the caption buttons over its end.
 * @prop {string} titleClass An extra class for the title bar (the Browser's `tabbar`).
 * @prop {boolean} focused Whether the window is in front.
 * @prop {boolean} maximized Whether the window fills the screen.
 * @prop {boolean} resizable Whether it resizes: false hides the maximise button and the resize handles.
 *
 * @slot - The app's view.
 *
 * @part carlos-window-content - The default slot's container, the window's content.
 *
 * @event minimize - Minimise was pressed.
 * @event maximize - Maximise or Restore was pressed.
 * @event close - Close was pressed.
 * @event focus - The window was pressed.
 */
