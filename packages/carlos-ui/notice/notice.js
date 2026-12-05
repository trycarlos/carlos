/**
 * @file A notification card: an app's mark, an app name, a title, a first line of text and up to
 * two actions, drawn as the banner over the shell or as the row quick settings lists. Presentational:
 * the view above it keeps the controller and acts on `open` and `act`.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @import { AppRecord } from "../app-mark/mark.js" */

/** @typedef {{ id?: string, label: string, primary?: boolean }} NoticeAction */

export default defineComponent({
  tag: "carlos-notice",
  style: true,
  props: {
    variant: T.string({ defaultValue: "banner", enum: ["banner", "item"] }),
    app: /** @type {import("@lightstart/light/types").TypeDefinition<AppRecord | null>} */ (T.object({ attribute: false, defaultValue: null })),
    appId: T.string({ defaultValue: "" }),
    known: T.boolean({ defaultValue: false }),
    appName: T.string({ defaultValue: "" }),
    title: T.string({ defaultValue: "" }),
    text: T.string({ defaultValue: "" }),
    actions: /** @type {import("@lightstart/light/types").TypeDefinition<NoticeAction[]>} */ (T.array({ defaultValue: [] })),
  },
  events: {
    open: T.object({}),
    act: T.object({ action: T.object({}) }),
  },

  _open() {
    this.$emit("open", {});
  },

  /** @param {NoticeAction} action */
  _act(action) {
    this.$emit("act", { action });
  },

  _mark() {
    const app = this.app;
    const appId = this.appId;
    return app !== null
      ? html`<carlos-app-mark class="app-icon" part="carlos-notice-mark" .app=${app}></carlos-app-mark>`
      : html`<span class=${"app-icon" + (this.known ? " " + appId : "")} part="carlos-notice-mark" style=${this.known ? "" : "background:var(--text-muted)"}><lc-icon name=${"os-" + (this.known ? "app-" + appId : appId)}></lc-icon></span>`;
  },

  /** @param {NoticeAction[]} actions */
  _actions(actions) {
    if (actions.length === 0) return nothing;
    return html`<div class="notification-actions" part="carlos-notice-actions">${actions.map((action) => html`
      <button type="button" part="carlos-notice-action" class=${"notification-action" + (action.primary === true ? " primary" : "")} @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this._act(action); }}>${action.label}</button>`)}</div>`;
  },

  render() {
    const appId = this.appId;
    const actions = /** @type {NoticeAction[]} */ (this.actions);
    if (this.variant === "item") {
      return html`
        <div class="qs-message" part="carlos-notice-card" role="button" tabindex="0" data-notice=${this.dataset.notice ?? ""} @click=${() => this._open()}>
          ${this._mark()}
          <div class="qs-message-body" part="carlos-notice-body">
            <div class="qs-message-title" part="carlos-notice-title">${this.title}</div><div class="qs-message-text" part="carlos-notice-text">${this.text}</div>
            ${this._actions(actions)}
          </div>
        </div>`;
    }
    return html`
      <div class="notification-banner" part="carlos-notice-card" id="notification-banner" role="status" tabindex="0" @click=${() => this._open()}>
        ${this._mark()}
        <div class="notification-body" part="carlos-notice-body">
          <div class="notification-app" part="carlos-notice-app">${this.appName.length > 0 ? this.appName : appId}</div>
          <div class="notification-title" part="carlos-notice-title">${this.title}</div>
          ${this.text.length > 0 ? html`<div class="notification-text" part="carlos-notice-text">${this.text}</div>` : nothing}
          ${this._actions(actions)}
        </div>
      </div>`;
  },
});

/**
 * Notice
 *
 * @component
 * @tag carlos-notice
 *
 * A notification card drawn as one of two variants: the banner over the shell, with the app's name
 * above the title, or the row quick settings lists. It draws only what it is handed and answers a
 * press with `open` and an action with `act`; the view that owns it keeps the controller.
 *
 * @prop {"banner"|"item"} variant The card's shape: the banner or a quick settings row.
 * @prop {AppRecord | null} app The app's record, whose mark is drawn; null draws the fallback square.
 * @prop {string} appId The app's id, used by the fallback square and the banner's name.
 * @prop {boolean} known The fallback is a built-in app, so its id names its colour and glyph.
 * @prop {string} appName The banner's app name; the app id when empty.
 * @prop {string} title The notice's title.
 * @prop {string} text The notice's first line, left out of the banner when empty.
 * @prop {NoticeAction[]} actions Up to two actions under the text.
 *
 * @event open - The card was pressed.
 * @event act - An action was pressed; its detail is `{ action }`.
 *
 * @part carlos-notice-card - The banner or the row.
 * @part carlos-notice-mark - The app's mark or the fallback glyph square.
 * @part carlos-notice-body - The title, text and actions' container.
 * @part carlos-notice-app - The banner's app name.
 * @part carlos-notice-title - The notice's title.
 * @part carlos-notice-text - The notice's first line.
 * @part carlos-notice-actions - The action row.
 * @part carlos-notice-action - One action.
 */
