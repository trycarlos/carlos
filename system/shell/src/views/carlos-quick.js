/**
 * @file Quick settings: the panel pulled down from the status bar or tapped open. Its content stays
 * fixed from the top of the screen while the finger moves its bottom edge down; a release rests the
 * edge on the last clean row or closes it. Pointer moves arrive once a frame from the drag mixin, so
 * the view writes only the two transforms and never reads layout while a finger moves.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";
import { withEscapeKey } from "@lightstart/components/mixins/escape-key.js";
import clock from "../controllers/clock.js";
import capture from "../controllers/capture.js";
import notifications from "../controllers/notifications.js";
import pageScreen from "../controllers/page-screen.js";
import permissions from "../controllers/permissions.js";
import phoneControl from "../controllers/phone-control.js";
import quick from "../controllers/quick.js";
import settings from "../controllers/settings.js";
import { permissionOf } from "../lib/permissions.js";
import { clockText, shortDate } from "../lib/locale.js";
import { edgesFrom, edgePixels, liftVelocity } from "../lib/quick-pull.js";
/** @import { QuickEdge, QuickEdges } from "../lib/quick-pull.js" */
/** @import { TogglesEvent } from "./carlos-quick-toggles.js" */
/** @import { SliderEvent } from "./carlos-quick-slider.js" */
/** @import { NoticesEvent } from "./carlos-quick-notices.js" */
const FOLLOW = 8;
/** @typedef {{ startY: number, startEdge: number, lastY: number, lastT: number, velocity: number, following: boolean }} PanelDrag */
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
  _pulling = false;
  /** @type {number} */
  _edge = 0;
  /** @type {QuickEdge | null} */
  _resting = "closed";
  /** @type {QuickEdges | null} */
  _layout = null;
  _settleTimer = 0;
  connected() {
    this.classList.add("quicksettings", "on-layer");
    this.id = "quicksettings";
    this.removeAttribute("hidden");
    this._body()?.style.setProperty("transform", "translateY(100%)");
    this.addEventListener("transitionend", this._onTransitionEnd);
    this.$own(() => {
      this.removeEventListener("transitionend", this._onTransitionEnd);
      if (this._settleTimer !== 0) window.clearTimeout(this._settleTimer);
    });
    const follow = effect(() => {
      const pulled = quick.pulled.value;
      const edge = quick.edge.value;
      this.hidden = false;
      this.classList.toggle("open", quick.shown.value);
      if (pulled !== null) {
        if (!this._pulling) {
          this._pulling = true;
          this._measure();
          this.classList.remove("settling-in", "settling-out");
          this.classList.add("visible", "pulling", "moving");
        }
        this._applyEdge(pulled);
        return;
      }
      if (this._pulling) {
        this._pulling = false;
        this.classList.remove("pulling");
      }
      this._settle(edge);
    });
    this.$own(() => follow.dispose());
  }
  /** @returns {HTMLElement | null} */
  _body() {
    const body = this.querySelector(".qs-body");
    return body instanceof HTMLElement ? body : null;
  }
  /** @returns {QuickEdges} */
  _measure() {
    const body = this._body();
    const height = this.offsetHeight || innerHeight;
    if (body === null) {
      const edges = edgesFrom(0, height, null, null);
      this._layout = edges;
      quick.setEdges(edges);
      return edges;
    }
    const panelTransform = this.style.transform;
    const panelTransition = this.style.transition;
    const bodyTransform = body.style.transform;
    const bodyTransition = body.style.transition;
    this.style.transition = "none";
    this.style.transform = "none";
    body.style.transition = "none";
    body.style.transform = "none";
    const panel = this.getBoundingClientRect();
    const grid = this.querySelector(".qs-grid");
    const sliders = this.querySelector(".qs-sliders");
    const edges = edgesFrom(panel.top, panel.height || height,
      grid instanceof Element ? grid.getBoundingClientRect().bottom : null,
      sliders instanceof Element && this.querySelector("carlos-quick-slider") !== null ? sliders.getBoundingClientRect().bottom : null);
    this.style.transition = panelTransition;
    this.style.transform = panelTransform;
    body.style.transition = bodyTransition;
    body.style.transform = bodyTransform;
    this._layout = edges;
    quick.setEdges(edges);
    return edges;
  }
  /** @returns {QuickEdges} */
  _ensureLayout() { return this._layout ?? this._measure(); }
  /** @param {QuickEdge} value @returns {number} */
  _pixels(value) { return edgePixels(value, this._ensureLayout()); }
  /** @param {number} edge */
  _applyEdge(edge) {
    const height = this._layout?.full ?? this.offsetHeight ?? innerHeight;
    this.style.transform = "translateY(" + String(edge - height) + "px)";
    this._body()?.style.setProperty("transform", "translateY(" + String(height - edge) + "px)");
    this._edge = edge;
  }
  /** @param {QuickEdge} value */
  _settle(value) {
    const target = this._pixels(value);
    this.classList.remove("pulling");
    if (value === this._resting && target === this._edge) return;
    this._resting = value;
    if (value !== "closed") this.classList.add("visible");
    this.classList.remove("settling-in", "settling-out");
    this.classList.add(target > this._edge ? "settling-in" : "settling-out", "moving");
    if (value === "closed") this.classList.remove("visible");
    if (this._settleTimer !== 0) window.clearTimeout(this._settleTimer);
    this._settleTimer = window.setTimeout(this._finishSettle, 300);
    this._applyEdge(target);
  }
  _finishSettle = () => {
    if (this._settleTimer !== 0) window.clearTimeout(this._settleTimer);
    this._settleTimer = 0;
    this.classList.remove("settling-in", "settling-out", "moving");
  };
  /** @param {Event} event */
  _onTransitionEnd = (event) => {
    if (event.target === this && event instanceof TransitionEvent) this._finishSettle();
  };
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
    const own = target?.closest(".qs-track, .qs-message") !== null || target?.closest(".qs-notes.scrolls") != null;
    this._panelDrag = !quick.shown.value || own ? null
      : { startY: y, startEdge: this._edge, lastY: y, lastT: performance.now(), velocity: 0, following: false };
    if (this._panelDrag !== null) this._measure(); // once a gesture: a panel opened by a tap measured before it drew
  }
  /** @param {DragMove} gesture */
  onDragMove({ y }) {
    const state = this._panelDrag;
    if (state === null) return;
    const now = performance.now();
    const rise = state.startY - y;
    if (!state.following && Math.abs(rise) > FOLLOW) { // up closes it, down opens it further
      state.following = true;
      this._resting = null;
      this.classList.remove("settling-in", "settling-out");
      this.classList.add("moving", "pulling");
    }
    state.velocity = (y - state.lastY) / Math.max(1, now - state.lastT);
    state.lastY = y;
    state.lastT = now;
    if (state.following) this._applyEdge(Math.max(0, Math.min(this._layout?.full ?? this.offsetHeight ?? innerHeight, state.startEdge - rise)));
  }
  /** @param {DragEnd} gesture */
  onDragEnd({ cancelled }) {
    const state = this._panelDrag;
    this._panelDrag = null;
    if (state === null || !state.following) return;
    this._dragged = true;
    const target = quick.resting(cancelled ? state.startEdge : this._edge, cancelled ? 0 : liftVelocity(state.velocity, performance.now() - state.lastT));
    quick.rest(target);
    this._settle(target);
  }
  /** @param {Event} event */
  _onControl(event) { return event.target instanceof Element && event.target.closest(".qs-tile, .qs-slider, .qs-track, .qs-action, .qs-notifications") !== null; }
  /** @param {TogglesEvent} detail */
  _onToggles(detail) {
    if (detail.type === "wifi") void quick.toggleWifi();
    else if (detail.type === "bluetooth") void quick.toggleBluetooth();
    else if (detail.type === "mobile") void quick.toggleMobile();
    else if (detail.type === "hotspot") void quick.toggleHotspot();
    else if (detail.type === "airplane") void quick.toggleAirplane();
    else if (detail.type === "blocking") void quick.toggleBlocking();
    else if (detail.type === "quiet") notifications.setQuiet(!notifications.quiet.value);
    else if (detail.type === "location") void quick.toggleLocation();
    else if (detail.type === "location-settings") void quick.openSettingsPage("location");
    else if (detail.type === "stop-recording") void capture.stop();
    else if (detail.type === "control") phoneControl.cycleMode();
    else if (detail.type === "page-screen") pageScreen.toggle();
    else if (detail.type === "control-settings") void quick.openSettingsPage("ai");
    else if (detail.type === "power") void quick.power();
    else if (detail.type === "wifi-list") void quick.openSettingsPage("network");
    else if (detail.type === "bluetooth-list") void quick.openSettingsPage("bluetooth");
    else if (detail.type === "hotspot-list") void quick.openSettingsPage("hotspot");
    else quick.openSettings();
  }
  /** @param {SliderEvent} detail */
  _onSlider(detail) {
    if (detail.type === "mute") { void quick.toggleMute(); return; }
    if (detail.kind === "volume") void quick.setVolume(detail.level);
    else void quick.setBrightness(detail.level);
  }
  /** @param {NoticesEvent} detail */
  _onNotices(detail) {
    if (detail.type === "dismiss") notifications.dismiss(detail.id);
    else if (detail.type === "clear") notifications.clear();
    else if (detail.type === "open") { quick.close(); notifications.open(detail.item); }
    else notifications.act(detail.item, detail.action);
  }
  _onUsing() { quick.close(); settings.openPage("permissions"); }
  render() {
    const now = clock.now.value;
    const date = shortDate(now);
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
        <carlos-quick-head .time=${clockText(now)} .when=${battery.length > 0 ? date + " · " + battery : date}
          .using=${using} .actions=${true}
          @carlos-quick-head-open=${() => this._onUsing()}
          @carlos-quick-toggles=${(/** @type {CustomEvent<TogglesEvent>} */ event) => this._onToggles(event.detail)}></carlos-quick-head>
        <carlos-quick-toggles .wifi=${quick.wifi.value} .bluetooth=${quick.bluetooth.value} .mobile=${quick.mobile.value} .hotspot=${quick.hotspot.value} .airplane=${quick.airplane.value}
          .blocking=${quick.blocking.value} .quiet=${notifications.quiet.value} .recording=${capture.state.value?.state === "recording"}
          .location=${quick.locationOn.value} .locationUsing=${quick.locationUsing.value} .locationPlace=${quick.locationPlace.value}
          .pageScreen=${pageScreen.offered.value} .pageScreenOn=${pageScreen.active.value}
          .control=${phoneControl.paired.value ? phoneControl.mode.value : ""} .controlUntil=${phoneControl.until.value}
          .wide=${true}
          @carlos-quick-toggles=${(/** @type {CustomEvent<TogglesEvent>} */ event) => this._onToggles(event.detail)}></carlos-quick-toggles>
        <div class="qs-sliders">
          ${brightness.present ? html`<carlos-quick-slider .kind=${"brightness"} .level=${brightness.level} .wide=${true}
            @carlos-quick-slider=${(/** @type {CustomEvent<SliderEvent>} */ event) => this._onSlider(event.detail)}></carlos-quick-slider>` : nothing}
          ${volume.present ? html`<carlos-quick-slider .kind=${"volume"} .level=${volume.level} .muted=${volume.muted} .wide=${true}
            @carlos-quick-slider=${(/** @type {CustomEvent<SliderEvent>} */ event) => this._onSlider(event.detail)}></carlos-quick-slider>` : nothing}
        </div>
        <carlos-quick-notices .items=${notifications.items.value}
          @carlos-quick-notices=${(/** @type {CustomEvent<NoticesEvent>} */ event) => this._onNotices(event.detail)}></carlos-quick-notices>
      </div>
    `;
  }
}
View.register("carlos-quick", QuickView);
