/** @file One recents row: who, how, when, the provider, and Call and More. A long press opens the details. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";
import { avatarColour, initialOf, recentsTime } from "../lib/phone.js";

/** @import { CallGroup } from "../lib/phone.js" */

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

  /** @param {string} provider */
  _providerName(provider) {
    if (provider === "" || provider === "modem") return t("phone.provider.modem");
    const name = provider.charAt(0).toUpperCase() + provider.slice(1);
    return t("phone.provider.app", { name });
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
          <span class="phone-who-name">${group.name}</span>
          ${group.count > 1 ? html`<span class="phone-count"> (${group.count})</span>` : nothing}
        </div>
        <div class="phone-how">
          <span class=${"phone-provider " + (group.provider === "modem" ? "modem" : "app")}>${this._providerName(group.provider)}</span>
          <span>${how} · ${group.kind}</span>
        </div>
      </div>
      <span class="phone-time">${recentsTime(group.at, Date.now(), t("phone.recents.yesterday"))}</span>
      <button class="phone-dial" type="button" aria-label=${t("phone.call.callBack")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        phone.callGroup(group);
      }}><lc-icon name="phone"></lc-icon></button>
      <button class="phone-more" type="button" aria-label=${t("phone.call.more")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        phone.openDetails(group);
      }}><lc-icon name="ellipsis"></lc-icon></button>
    </div>`;
  }
}

View.register("phone-call-row", PhoneCallRow);
