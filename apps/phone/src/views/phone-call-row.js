/** @file One recents row: who, how, when, the provider's mark, and Call. A long press opens the details. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing, svg } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";
import { avatarColour, formatNumber, initialOf, recentsTime } from "../lib/phone.js";

/** @import { CallGroup } from "../lib/phone.js" */

const ARROW_OUT = svg`<path d="M8 16L18 6M11 6h7v7"></path>`;
const ARROW_IN = svg`<path d="M18 6L8 16M8 9v7h7"></path>`;
const WHATSAPP = svg`<path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5z"></path><path d="M9.2 8.2c-.6.6-.6 1.8.3 3.3 1 1.7 2.4 2.9 3.9 3.4 1.1.4 2 .1 2.4-.5l.3-.9-1.9-1-.8.8c-1-.4-2-1.4-2.5-2.4l.7-.8-.8-2z"></path>`;
const MESSAGE = svg`<path d="M4 5h16v11H9l-4 4z"></path>`;

class PhoneCallRow extends View.props({
  group: /** @type {import("@lightstart/light/types").TypeDefinition<CallGroup | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  /** @type {ReturnType<typeof setTimeout> | null} */
  _holdTimer = null;
  _held = false;

  disconnected() {
    this._holdCancel();
    return null;
  }

  _holdCancel() {
    if (this._holdTimer !== null) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
  }

  /**
   * The provider's small square after the how-line: none for the modem, the provider's glyph for
   * an app such as WhatsApp.
   * @param {string} provider
   */
  _providerMark(provider) {
    if (provider === "" || provider === "modem") return nothing;
    const name = provider.charAt(0).toUpperCase() + provider.slice(1);
    if (provider.toLowerCase().includes("whatsapp"))
      return html`<span class="phone-mark wa" aria-label=${name}>${html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WHATSAPP}</svg>`}</span>`;
    return html`<span class="phone-mark other" aria-label=${name}>${html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MESSAGE}</svg>`}</span>`;
  }

  /** @param {Event} event */
  _down(event) {
    const target = event.target;
    if (target instanceof Element && target.closest("button") !== null) return;
    this._held = false;
    this._holdCancel();
    this._holdTimer = setTimeout(() => {
      this._held = true;
      const group = this.group;
      if (group !== null) phone.openDetails(group);
    }, 550);
  }

  _up() {
    this._holdCancel();
  }

  _call() {
    if (this._held) {
      this._held = false;
      return;
    }
    const group = this.group;
    if (group !== null) phone.callGroup(group);
  }

  render() {
    const group = this.group;
    if (group === null) return nothing;
    const known = group.person !== null;
    const how = group.missed ? t("phone.call.missed") : group.direction === "out" ? t("phone.call.outgoing") : t("phone.call.incoming");
    const incoming = group.missed || group.direction !== "out";
    return html`<div class=${"phone-call" + (group.missed ? " missed" : "")} role="button" tabindex="0"
      @click=${() => this._call()}
      @keydown=${(/** @type {KeyboardEvent} */ event) => {
        if (event.key === "Enter" && !event.repeat) this._call();
      }}
      @pointerdown=${(/** @type {Event} */ event) => this._down(event)}
      @pointerup=${() => this._up()}
      @pointerleave=${() => this._up()}
      @contextmenu=${(/** @type {Event} */ event) => {
        event.preventDefault();
        phone.openDetails(group);
      }}>
      <span class=${"phone-avatar" + (known ? "" : " unknown")} style=${known ? "background:" + avatarColour(group.name) : ""}>
        ${known ? initialOf(group.name) : html`<lc-icon name="user"></lc-icon>`}
      </span>
      <div class="phone-grow">
        <div class=${"phone-who" + (group.missed ? " missed" : "")}>
          <span class="phone-who-name">${known ? group.name : formatNumber(group.name)}</span>
          ${group.count > 1 ? html`<span class="phone-count"> (${group.count})</span>` : nothing}
        </div>
        <div class="phone-how">
          <svg class="phone-how-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${incoming ? ARROW_IN : ARROW_OUT}</svg>
          <span class="phone-how-text">${how} · ${group.kind}</span>
          ${this._providerMark(group.provider)}
        </div>
      </div>
      <span class="phone-time">${recentsTime(group.at, Date.now(), t("phone.recents.yesterday"))}</span>
      <button class="phone-dial" type="button" aria-label=${t("phone.call.callBack")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        phone.callGroup(group);
      }}><lc-icon name="phone"></lc-icon></button>
    </div>`;
  }
}

View.register("phone-call-row", PhoneCallRow);
