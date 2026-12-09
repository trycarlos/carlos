/**
 * @file The desktop's notification toasts: up to three stacked above the taskbar's right corner,
 * each an app's mark, title, text and actions, kept while the pointer rests on it and dismissed by
 * its close button, a click, or the same time as the phone's banner.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import notifications from "../controllers/notifications.js";

/** @import { Notice, NoticeAction } from "../controllers/notifications.js" */

const APP_IDS = new Set(["browser", "files", "music", "terminal", "notes", "settings", "photos", "tasks"]);

class ToastsView extends View {
  /** @param {Notice} notice */
  _toast(notice) {
    return html`<div class="toast" @pointerenter=${() => notifications.holdToast(notice.id)} @pointerleave=${() => notifications.releaseToast(notice.id)}>
      <carlos-notice variant="item" data-notice=${notice.id}
        .app=${notice.record}
        .appId=${notice.app}
        ?known=${notice.record === null && APP_IDS.has(notice.app)}
        .appName=${notice.appName}
        .title=${notice.title}
        .text=${notice.text}
        .actions=${notice.actions}
        @open=${() => notifications.open(notice)}
        @act=${(/** @type {CustomEvent<{ action: NoticeAction }>} */ event) => notifications.act(notice, event.detail.action)}></carlos-notice>
      <button type="button" class="toast-close" aria-label=${t("shell.tray.dismiss")} title=${t("shell.tray.dismiss")}
        @click=${(/** @type {Event} */ event) => { event.stopPropagation(); notifications.dismiss(notice.id); }}><lc-icon name="os-x"></lc-icon></button>
    </div>`;
  }

  render() {
    const items = notifications.toasts.value;
    if (items.length === 0) return nothing;
    return html`<div class="toasts">${items.map((notice) => this._toast(notice))}</div>`;
  }
}

View.register("carlos-toasts", ToastsView);
