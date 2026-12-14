/**
 * @file One of quick settings' sliders: its icon (the volume one a mute button), and a track the
 * finger drags or the arrow keys step; it reports the level it lands on and asks for a mute.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";

/** @typedef {{ type: "level", kind: string, level: number } | { type: "mute" }} SliderEvent */

const SliderProps = View.props({
  kind: T.string({ defaultValue: "brightness" }),
  level: T.number({ defaultValue: 0 }),
  muted: T.boolean({ defaultValue: false }),
  wide: T.boolean({ defaultValue: false }),
});

const SliderBase = /** @type {typeof SliderProps} */ (View.createClass("carlos-quick-slider", { mixins: [withPointerDrag({ handle: ".qs-track", capture: false })] }, SliderProps));

class QuickSlider extends SliderBase {
  static $methodHooks = true;

  /** @type {HTMLElement | null} */
  _track = null;
  /** @type {HTMLElement | null} */
  _fill = null;
  /** @type {HTMLElement | null} */
  _value = null;
  _lastSent = -Infinity;
  _sendTimer = 0;
  /** @type {number | null} */
  _pending = null;

  connected() {
    this.$own(() => this._cancelSend());
    return null;
  }

  /**
   * @param {Element} track
   * @param {number} x
   * @returns {number}
   */
  _levelAt(track, x) {
    const rect = track.getBoundingClientRect();
    return Math.max(0, Math.min(100, Math.round(rect.width > 0 ? ((x - rect.left) / rect.width) * 100 : 0)));
  }

  /** @param {number} level */
  _commit(level) {
    this.$emit("carlos-quick-slider", { type: "level", kind: this.kind, level });
  }

  _cancelSend() {
    if (this._sendTimer !== 0) window.clearTimeout(this._sendTimer);
    this._sendTimer = 0;
    this._pending = null;
  }

  /** @param {number} level */
  _send(level) {
    this._lastSent = performance.now();
    this._commit(level);
  }

  /** @param {number} level */
  _live(level) {
    const wait = 100 - (performance.now() - this._lastSent);
    if (wait <= 0) {
      this._cancelSend();
      this._send(level);
      return;
    }
    this._pending = level;
    if (this._sendTimer !== 0) return;
    this._sendTimer = window.setTimeout(() => {
      this._sendTimer = 0;
      const pending = this._pending;
      this._pending = null;
      if (pending !== null) this._send(pending);
    }, wait);
  }

  /**
   * @param {number} x
   * @returns {number | null}
   */
  _show(x) {
    if (this._track === null) return null;
    const level = this._levelAt(this._track, x);
    if (this._fill !== null) this._fill.style.width = level + "%";
    if (this._value !== null) this._value.textContent = level + "%";
    return level;
  }

  /** @param {{ event: Event }} gesture */
  onDragStart({ event }) {
    this._cancelSend();
    this._lastSent = -Infinity;
    const track = event.target instanceof Element ? event.target.closest(".qs-track") : null;
    this._track = track instanceof HTMLElement ? track : null;
    const fill = this._track?.querySelector(".qs-fill") ?? null;
    this._fill = fill instanceof HTMLElement ? fill : null;
    const value = this._track?.querySelector(".qs-value") ?? null;
    this._value = value instanceof HTMLElement ? value : null;
  }

  /** @param {{ x: number }} gesture */
  onDragMove({ x }) {
    const level = this._show(x);
    if (level !== null) this._live(level);
  }

  /** @param {{ x: number, cancelled: boolean }} gesture */
  onDragEnd({ x, cancelled }) {
    const track = this._track;
    this._track = null;
    this._fill = null;
    this._value = null;
    this._cancelSend();
    if (cancelled || track === null) return;
    this._commit(this._levelAt(track, x));
  }

  /** @param {KeyboardEvent} event */
  _trackKey(event) {
    const step = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -5 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 5 : 0;
    let next = null;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 100;
    else if (step !== 0) next = Math.max(0, Math.min(100, this.level + step));
    if (next === null) return;
    event.preventDefault();
    this._commit(next);
  }

  render() {
    const icon = this.kind === "volume"
      ? html`<button type="button" class=${"qs-slider-icon" + (this.muted ? " muted" : "")} aria-label=${this.muted ? t("shell.quick.unmute") : t("shell.quick.mute")} @click=${() => this.$emit("carlos-quick-slider", { type: "mute" })}><lc-icon name=${"os-" + (this.muted ? "mute" : "volume")}></lc-icon></button>`
      : html`<span class="qs-slider-icon"><lc-icon name="os-sun"></lc-icon></span>`;
    return html`<div class="qs-slider">
      ${icon}
      <div class="qs-track" data-quick-track=${this.kind} tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${String(this.level)} @keydown=${(/** @type {KeyboardEvent} */ event) => this._trackKey(event)}>
        <div class="qs-track-line"><i class="qs-fill" style=${"width:" + this.level + "%"}></i></div>
        ${this.wide ? html`<span class="qs-value">${this.level}%</span>` : nothing}
      </div>
    </div>`;
  }
}

View.register("carlos-quick-slider", QuickSlider);
