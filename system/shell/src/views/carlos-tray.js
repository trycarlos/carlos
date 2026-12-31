/**
 * @file The desktop tray's flyout: the same quick settings tiles and sliders as the phone, and the
 * notifications list, in one panel above the taskbar's right corner. It opens from the tray's
 * status icons and notifications button and closes on Escape, on a click outside, or on its button
 * again.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import { withClickOutside } from "@lightstart/components/mixins/click-outside.js";
import { withEscapeKey } from "@lightstart/components/mixins/escape-key.js";
import clock from "../controllers/clock.js";
import notifications from "../controllers/notifications.js";
import pageScreen from "../controllers/page-screen.js";
import permissions from "../controllers/permissions.js";
import phoneControl from "../controllers/phone-control.js";
import quick from "../controllers/quick.js";
import settings from "../controllers/settings.js";
import { permissionOf } from "../lib/permissions.js";
import { clockText, shortDate } from "../lib/locale.js";
/** @import { TogglesEvent } from "./carlos-quick-toggles.js" */
/** @import { SliderEvent } from "./carlos-quick-slider.js" */
/** @import { NoticesEvent } from "./carlos-quick-notices.js" */

const TrayBase = View.createClass("carlos-tray", { mixins: [withClickOutside({ events: "pointerdown" }), withEscapeKey] });

class TrayView extends TrayBase {
  static $trackRender = true;
  static $methodHooks = true;

  /** @type {string} */
  _scrolledFor = "";

  connected() {
    this.classList.add("tray-panel", "on-layer");
    const follow = effect(() => {
      this.hidden = !quick.trayOpen.value;
    });
    this.$own(() => follow.dispose());
  }

  /** @param {Event} event */
  onClickOutside(event) {
    if (!quick.trayOpen.value) return;
    const target = event.target;
    if (target instanceof Element && target.closest("[data-tray]") !== null) return;
    quick.closeTray();
  }

  /** @param {KeyboardEvent} event */
  onEscape(event) {
    if (!quick.trayOpen.value) return;
    event.preventDefault();
    quick.closeTray();
  }

  updated() {
    if (!quick.trayOpen.value || quick.traySection.value !== "notifications") {
      this._scrolledFor = "";
      return;
    }
    if (this._scrolledFor === "notifications") return;
    const section = this.querySelector(".qs-notifications");
    if (section instanceof HTMLElement) {
      this._scrolledFor = "notifications";
      this.scrollTop = Math.max(0, section.offsetTop - 12);
    }
  }

  /** @param {TogglesEvent} detail */
  _onToggles(detail) {
    if (detail.type === "wifi") void quick.toggleWifi();
    else if (detail.type === "mobile") void quick.toggleMobile();
    else if (detail.type === "hotspot") void quick.toggleHotspot();
    else if (detail.type === "hotspot-list") void quick.openSettingsPage("hotspot");
    else if (detail.type === "airplane") void quick.toggleAirplane();
    else if (detail.type === "blocking") void quick.toggleBlocking();
    else if (detail.type === "quiet") void notifications.setQuiet(!notifications.quiet.value);
    else if (detail.type === "location") void quick.toggleLocation();
    else if (detail.type === "location-settings") void quick.openSettingsPage("location");
    else if (detail.type === "control") phoneControl.cycleMode();
    else if (detail.type === "page-screen") pageScreen.toggle();
    else if (detail.type === "control-settings") void quick.openSettingsPage("ai");
    else if (detail.type === "power") void quick.power();
    else quick.openSettings();
  }

  /** @param {SliderEvent} detail */
  _onSlider(detail) {
    if (detail.type === "mute") {
      void quick.toggleMute();
      return;
    }
    if (detail.kind === "volume") void quick.setVolume(detail.level);
    else void quick.setBrightness(detail.level);
  }

  /** @param {NoticesEvent} detail */
  _onNotices(detail) {
    if (detail.type === "dismiss") notifications.dismiss(detail.id);
    else if (detail.type === "clear") notifications.clear();
    else if (detail.type === "open") {
      quick.closeTray();
      notifications.open(detail.item);
    } else notifications.act(detail.item, detail.action);
  }

  _onUsing() {
    quick.closeTray();
    settings.openPage("permissions");
  }

  render() {
    const now = clock.now.value;
    const date = shortDate(now);
    const battery = quick.battery.value;
    const brightness = quick.brightness.value;
    const volume = quick.volume.value;
    const using = permissions.inUse.value.filter((entry) => permissionOf(entry.permission)?.sign === true);
    return html`
      <carlos-quick-head .time=${clockText(now)} .when=${battery.length > 0 ? date + " · " + battery : date}
        .using=${using}
        @carlos-quick-head-open=${() => this._onUsing()}></carlos-quick-head>
      <carlos-quick-toggles .wifi=${quick.wifi.value} .mobile=${quick.mobile.value} .hotspot=${quick.hotspot.value} .airplane=${quick.airplane.value}
        .blocking=${quick.blocking.value} .quiet=${notifications.quiet.value}
        .location=${quick.locationOn.value} .locationUsing=${quick.locationUsing.value} .locationPlace=${quick.locationPlace.value}
        .pageScreen=${pageScreen.offered.value} .pageScreenOn=${pageScreen.active.value}
          .control=${phoneControl.paired.value ? phoneControl.mode.value : ""} .controlUntil=${phoneControl.until.value}
        @carlos-quick-toggles=${(/** @type {CustomEvent<TogglesEvent>} */ event) => this._onToggles(event.detail)}></carlos-quick-toggles>
      <div class="qs-sliders">
        ${brightness.present ? html`<carlos-quick-slider .kind=${"brightness"} .level=${brightness.level}
          @carlos-quick-slider=${(/** @type {CustomEvent<SliderEvent>} */ event) => this._onSlider(event.detail)}></carlos-quick-slider>` : nothing}
        ${volume.present ? html`<carlos-quick-slider .kind=${"volume"} .level=${volume.level} .muted=${volume.muted}
          @carlos-quick-slider=${(/** @type {CustomEvent<SliderEvent>} */ event) => this._onSlider(event.detail)}></carlos-quick-slider>` : nothing}
      </div>
      <carlos-quick-notices .items=${notifications.items.value}
        @carlos-quick-notices=${(/** @type {CustomEvent<NoticesEvent>} */ event) => this._onNotices(event.detail)}></carlos-quick-notices>
    `;
  }
}

View.register("carlos-tray", TrayView);
