/**
 * @file Quick settings' notifications: the heading with Clear all, a row per notice (its app mark,
 * title, text and actions), a horizontal swipe to dismiss one, and the empty state.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";

/** @import { Notice } from "../controllers/notifications.js" */

/** @typedef {{ type: "open", item: Notice } | { type: "action", item: Notice, action: Notice["actions"][number] } | { type: "dismiss", id: string } | { type: "clear" }} NoticesEvent */

const SWIPE_ROW = 24;
const APP_IDS = new Set(["browser", "files", "music", "terminal", "notes", "settings", "photos", "tasks"]);

const NoticesProps = View.props({
  items: /** @type {import("@lightstart/light/types").TypeDefinition<Notice[]>} */ (T.array({ defaultValue: [] })),
});

const NoticesBase = /** @type {typeof NoticesProps} */ (View.createClass("carlos-quick-notices", { mixins: [withPointerDrag({ handle: ".qs-message", capture: false })] }, NoticesProps));

class QuickNotices extends NoticesBase {
  static $methodHooks = true;

  /** @type {string | null} */
  _swiped = null;
  /** @type {string | null} */
  _pressed = null;

  updated() {
    const notes = this.querySelector(".qs-notes");
    if (notes instanceof HTMLElement) notes.classList.toggle("scrolls", notes.scrollHeight > notes.clientHeight + 1);
  }

  /** @param {{ event: Event }} gesture */
  onDragStart({ event }) {
    this._swiped = null;
    const row = event.target instanceof Element ? event.target.closest(".qs-message") : null;
    this._pressed = row instanceof HTMLElement ? row.dataset.notice ?? null : null;
  }

  /** @param {{ dx: number, dy: number, cancelled: boolean }} gesture */
  onDragEnd({ dx, dy, cancelled }) {
    const id = this._pressed;
    this._pressed = null;
    if (id === null || cancelled || Math.abs(dx) < SWIPE_ROW || Math.abs(dx) <= Math.abs(dy)) return;
    this._swiped = id;
    this.$emit("carlos-quick-notices", { type: "dismiss", id });
  }

  /** @param {Notice} item */
  _open(item) {
    if (this._swiped === item.id) {
      this._swiped = null;
      return;
    }
    this.$emit("carlos-quick-notices", { type: "open", item });
  }

  /** @param {Notice} item */
  note(item) {
    return html`
      <carlos-notice
        variant="item"
        data-notice=${item.id}
        .app=${item.record}
        .appId=${item.app}
        ?known=${item.record === null && APP_IDS.has(item.app)}
        .title=${item.title}
        .text=${item.text}
        .actions=${item.actions}
        @open=${() => this._open(item)}
        @act=${(/** @type {CustomEvent<{ action: Notice["actions"][number] }>} */ event) => this.$emit("carlos-quick-notices", { type: "action", item, action: event.detail.action })}>
      </carlos-notice>`;
  }

  render() {
    const items = this.items;
    return html`<div class="qs-notifications">
      <div class="qs-notes-head"><div class="qs-eyebrow">${t("shell.quick.notifications")}</div>${items.length === 0 ? nothing : html`<button type="button" class="qs-clear" @click=${() => this.$emit("carlos-quick-notices", { type: "clear" })}>${t("shell.quick.clearAll")}</button>`}</div>
      <div class="qs-notes">${items.length === 0 ? html`<lc-empty-state description=${t("shell.quick.noNotifications")}></lc-empty-state>` : items.map((item) => this.note(item))}</div>
    </div>`;
  }
}

View.register("carlos-quick-notices", QuickNotices);
