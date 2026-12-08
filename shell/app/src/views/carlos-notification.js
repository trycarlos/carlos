import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { withSwipeThreshold } from "@lightstart/components/mixins/swipe-threshold.js";
import notifications from "../controllers/notifications.js";

/** @import { NoticeAction } from "../controllers/notifications.js" */

const APP_IDS = new Set(["browser", "files", "music", "terminal", "notes", "settings", "photos", "tasks"]);
const SWIPE_DISMISS = 24;

const NotificationBase = View.createClass("carlos-notification", {
  mixins: [withSwipeThreshold({ axis: "y", threshold: SWIPE_DISMISS, ratio: 0 })],
});

class NotificationBanner extends NotificationBase {
  static $trackRender = true;
  static $methodHooks = true;

  _swiped = false;
  _shown = "";

  updated() {
    const notice = notifications.banner.value;
    if (notice === null || this._shown === notice.id) return;
    this._shown = notice.id;
    this._swiped = false;
    let tries = 0;
    const reveal = () => {
      const banner = this.querySelector(".notification-banner");
      if (banner === null) {
        if (tries++ < 10) requestAnimationFrame(reveal);
        return;
      }
      requestAnimationFrame(() => banner.classList.add("open"));
    };
    requestAnimationFrame(reveal);
  }

  /** @param {number} direction */
  onSwipe(direction) {
    if (direction >= 0) return;
    const notice = notifications.banner.value;
    if (notice === null) return;
    this._swiped = true;
    notifications.dismiss(notice.id);
  }

  render() {
    const notice = notifications.banner.value;
    if (notice === null) return nothing;
    return html`
      <carlos-notice
        class="on-layer"
        variant="banner"
        .app=${notice.record}
        .appId=${notice.app}
        ?known=${notice.record === null && APP_IDS.has(notice.app)}
        .appName=${notice.appName}
        .title=${notice.title}
        .text=${notice.text}
        .actions=${notice.actions}
        @open=${() => { if (this._swiped) { this._swiped = false; return; } notifications.open(notice); }}
        @act=${(/** @type {CustomEvent<{ action: NoticeAction }>} */ event) => notifications.act(notice, event.detail.action)}>
      </carlos-notice>
    `;
  }
}

View.register("carlos-notification", NotificationBanner);
