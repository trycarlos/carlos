/**
 * @file The alert bar (carlos-alert): a short message at the bottom of the screen, above the phone's
 * navigation bar and a desktop's taskbar. It slides up from below and fades in, and slides back
 * down and fades out when it goes; with reduced motion only the fade remains (attach/motion.js). A
 * tap on the bar dismisses it, and its action runs and dismisses it.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import alerts from "../controllers/alerts.js";
import { animate } from "../attach/motion.js";

/** @import { Alert } from "../controllers/alerts.js" */

class AlertView extends View {
  static $trackRender = true;
  static $methodHooks = true;

  /** The alert drawn last. @type {Alert | null} */
  _last = null;
  /** The alert sliding out, still drawn until it is gone. @type {Alert | null} */
  _closing = null;
  /** @type {Animation | null} */
  _out = null;

  connected() {
    this.$own(() => {
      this._out?.cancel();
      this._out = null;
    });
    return null;
  }

  willUpdate() {
    const alert = alerts.current.value;
    if (alert !== null) {
      this._last = alert;
      this._closing = null;
    } else if (this._last !== null && this._closing === null) {
      this._closing = this._last;
    }
  }

  updated() {
    const current = alerts.current.value;
    const bar = /** @type {HTMLElement | null} */ (this.querySelector(".alert"));
    if (current !== null) {
      if (this._out !== null) {
        this._out.cancel();
        this._out = null;
      }
      if (bar === null || bar.dataset.alert === String(current.id)) return;
      bar.dataset.alert = String(current.id);
      animate(bar, [{ opacity: 0, transform: "translateY(var(--motion-slide))" }, { opacity: 1, transform: "none" }], { duration: "enter", easing: "ease", fill: "backwards" });
      return;
    }
    if (this._closing === null || bar === null || this._out !== null) return;
    const out = animate(bar, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(var(--motion-slide))" }], { duration: "leave", easing: "ease-in", fill: "forwards" });
    this._out = out;
    void out.finished.then(() => {
      if (this._out !== out) return;
      this._out = null;
      this._closing = null;
      this._last = null;
      this.$requestUpdate();
    }, () => {});
  }

  render() {
    const alert = alerts.current.value ?? this._closing;
    if (alert === null) return nothing;
    return html`
      <div class="alert" data-tone=${alert.tone} role=${alert.tone === "error" ? "alert" : "status"} @click=${() => alerts.dismiss()}>
        <span class="alert-text">${alert.text}</span>
        ${alert.action === null
          ? nothing
          : html`<button type="button" class="alert-action" @click=${(/** @type {Event} */ event) => { event.stopPropagation(); alerts.act(); }}>${alert.action.label}</button>`}
      </div>
    `;
  }
}

View.register("carlos-alert", AlertView);
