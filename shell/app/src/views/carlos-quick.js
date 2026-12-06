/**
 * @file Quick settings: the panel that pulled down from the status bar or tapped open, sliding in
 * from the top and dragged back up; it composes its head, toggles, sliders and notifications, and
 * wires each to the quick, device and notifications controllers.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";
import { withEscapeKey } from "@lightstart/components/mixins/escape-key.js";
import clock from "../controllers/clock.js";
import notifications from "../controllers/notifications.js";
import permissions from "../controllers/permissions.js";
import quick from "../controllers/quick.js";
import settings from "../controllers/settings.js";
import { permissionOf } from "../lib/permissions.js";
import { pad } from "../lib/time.js";

/** @import { TogglesEvent } from "./carlos-quick-toggles.js" */
/** @import { SliderEvent } from "./carlos-quick-slider.js" */
/** @import { NoticesEvent } from "./carlos-quick-notices.js" */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CLOSE_SHARE = 0.2;
const CLOSE_FLICK = 0.5;
const FOLLOW = 8;

/** @typedef {{ startY: number, lastY: number, lastT: number, velocity: number, following: boolean }} PanelDrag */
/** @typedef {{ x: number, y: number, event: Event }} DragStart */
/** @typedef {{ y: number }} DragMove */
/** @typedef {{ y: number, cancelled: boolean }} DragEnd */

const QuickBase = View.createClass("carlos-quick", { mixins: [withPointerDrag({ capture: false }), withEscapeKey] });

class QuickView extends QuickBase {
  static $methodHooks = true;
  static $trackRender = true;

  /** @type {PanelDrag | null} */
  _panelDrag = null;
  _dragged = false;

  connected() {
    this.classList.add("quicksettings");
    this.id = "quicksettings";
    const follow = effect(() => {
      const pulled = quick.pulled.value;
      const shown = quick.shown.value;
      this.hidden = !shown && pulled === null;
      this.classList.toggle("open", shown);
      this.style.transition = pulled === null ? "" : "none";
      this.style.transform = pulled === null ? "" : "translateY(" + String(Math.min(0, pulled - (this.offsetHeight || innerHeight))) + "px)";
    });
    this.$own(() => follow.dispose());
  }

  /** @param {KeyboardEvent} event */
  onEscape(event) {
    if (!quick.shown.value) return;
    event.preventDefault();
    quick.close();
  }

  /** @param {DragStart} gesture */
  onDragStart({ y, event }) {
    this._dragged = false;
    const target = event.target instanceof Element ? event.target : null;
    const gesture = target?.closest(".qs-track, .qs-message") !== null;
    const scroller = target?.closest(".qs-notes.scrolls") != null;
    this._panelDrag = !quick.shown.value || gesture || scroller
      ? null
      : { startY: y, lastY: y, lastT: performance.now(), velocity: 0, following: false };
  }

  /** @param {DragMove} gesture */
  onDragMove({ y }) {
    const state = this._panelDrag;
    if (state === null) return;
    const now = performance.now();
    const rise = state.startY - y;
    if (!state.following && rise > FOLLOW) {
      state.following = true;
      this.style.transition = "none";
    }
    state.velocity = (state.lastY - y) / Math.max(1, now - state.lastT);
    state.lastY = y;
    state.lastT = now;
    if (state.following) this.style.transform = "translateY(" + String(-Math.max(0, rise)) + "px)";
  }

  /** @param {DragEnd} gesture */
  onDragEnd({ y, cancelled }) {
    const state = this._panelDrag;
    this._panelDrag = null;
    if (state === null) return;
    const rise = cancelled ? 0 : state.startY - y;
    this.style.transition = "";
    this.style.transform = "";
    if (!state.following) return;
    this._dragged = true;
    if (!cancelled && (rise > (this.offsetHeight || innerHeight) * CLOSE_SHARE || state.velocity > CLOSE_FLICK)) quick.close();
  }

  /** @param {Event} event */
  _onControl(event) {
    return event.target instanceof Element && event.target.closest(".qs-tile, .qs-slider, .qs-track, .qs-notifications") !== null;
  }

  /** @param {TogglesEvent} detail */
  _onToggles(detail) {
    if (detail.type === "wifi") void quick.toggleWifi();
    else if (detail.type === "mobile") void quick.toggleMobile();
    else if (detail.type === "airplane") void quick.toggleAirplane();
    else if (detail.type === "blocking") void quick.toggleBlocking();
    else if (detail.type === "quiet") void notifications.setQuiet(!notifications.quiet.value);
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
      quick.close();
      notifications.open(detail.item);
    } else notifications.act(detail.item, detail.action);
  }

  _onUsing() {
    quick.close();
    settings.openPage("permissions");
  }

  render() {
    if (!quick.visible.value) return nothing;
    const now = clock.now.value;
    const date = WEEKDAYS[now.getDay()] + " " + now.getDate() + " " + MONTHS[now.getMonth()];
    const battery = quick.battery.value;
    const brightness = quick.brightness.value;
    const volume = quick.volume.value;
    const using = permissions.inUse.value.filter((entry) => permissionOf(entry.permission)?.sign === true);
    return html`
      <div class="qs-body"
        @click=${(/** @type {Event} */ e) => {
          if (this._dragged) {
            this._dragged = false;
            return;
          }
          if (!this._onControl(e)) quick.close();
        }}>
        <carlos-quick-head .time=${pad(now.getHours()) + ":" + pad(now.getMinutes())} .when=${battery.length > 0 ? date + " · " + battery : date}
          .using=${using}
          @carlos-quick-head-open=${() => this._onUsing()}></carlos-quick-head>
        <carlos-quick-toggles .wifi=${quick.wifi.value} .mobile=${quick.mobile.value} .airplane=${quick.airplane.value}
          .blocking=${quick.blocking.value} .quiet=${notifications.quiet.value}
          @carlos-quick-toggles=${(/** @type {CustomEvent<TogglesEvent>} */ event) => this._onToggles(event.detail)}></carlos-quick-toggles>
        <div class="qs-sliders">
          ${brightness.present ? html`<carlos-quick-slider .kind=${"brightness"} .level=${brightness.level}
            @carlos-quick-slider=${(/** @type {CustomEvent<SliderEvent>} */ event) => this._onSlider(event.detail)}></carlos-quick-slider>` : nothing}
          ${volume.present ? html`<carlos-quick-slider .kind=${"volume"} .level=${volume.level} .muted=${volume.muted}
            @carlos-quick-slider=${(/** @type {CustomEvent<SliderEvent>} */ event) => this._onSlider(event.detail)}></carlos-quick-slider>` : nothing}
        </div>
        <carlos-quick-notices .items=${notifications.items.value}
          @carlos-quick-notices=${(/** @type {CustomEvent<NoticesEvent>} */ event) => this._onNotices(event.detail)}></carlos-quick-notices>
      </div>
    `;
  }
}

View.register("carlos-quick", QuickView);
