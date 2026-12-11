/** @file A call's details: who, the number, the provider, its calls, and Call, People and Remove. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";
import { avatarColour, durationText, formatNumber, initialOf, recentsTime, timeOf } from "../lib/phone.js";

/** @import { CallGroup } from "../lib/phone.js" */

class PhoneDetails extends View.props({
  group: /** @type {import("@lightstart/light/types").TypeDefinition<CallGroup | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  /** @param {string} provider */
  _providerName(provider) {
    if (provider === "" || provider === "modem") return t("phone.provider.modem");
    const name = provider.charAt(0).toUpperCase() + provider.slice(1);
    return t("phone.provider.app", { name });
  }

  render() {
    const group = this.group;
    if (group === null) return nothing;
    const known = group.person !== null;
    return html`<div class="phone-details-backdrop" @click=${() => phone.closeDetails()}>
      <section class="phone-details" role="dialog" aria-modal="true" aria-label=${t("phone.details.title")}
        @click=${(/** @type {Event} */ event) => event.stopPropagation()}>
        <header class="phone-details-head">
          <h2>${t("phone.details.title")}</h2>
          <button class="phone-details-close" type="button" aria-label=${t("phone.details.close")} @click=${() => phone.closeDetails()}>
            <lc-icon name="x"></lc-icon>
          </button>
        </header>
        <div class="phone-details-who">
          <span class=${"phone-avatar" + (known ? "" : " unknown")} style=${known ? "background:" + avatarColour(group.name) : ""}>
            ${known ? initialOf(group.name) : html`<lc-icon name="user"></lc-icon>`}
          </span>
          <div class="phone-grow">
            <div class="phone-details-name">${group.name}</div>
            <div class="phone-details-number">${formatNumber(group.number)}</div>
          </div>
        </div>
        <dl class="phone-details-rows">
          <div><dt>${t("phone.details.provider")}</dt><dd>${this._providerName(group.provider)}</dd></div>
          <div><dt>${t("phone.details.direction")}</dt><dd>${group.missed ? t("phone.call.missed") : group.direction === "out" ? t("phone.call.outgoing") : t("phone.call.incoming")}</dd></div>
          <div><dt>${t("phone.details.when")}</dt><dd>${recentsTime(group.at, Date.now(), t("phone.recents.yesterday"))} · ${timeOf(group.at)}</dd></div>
          <div><dt>${t("phone.details.calls")}</dt><dd>${group.count}</dd></div>
        </dl>
        <div class="phone-details-calls">
          ${group.entries.map((entry) => key(entry.id, html`<div class="phone-details-call">
            <span>${timeOf(entry.at)}</span>
            <span>${entry.missed ? t("phone.call.missed") : entry.direction === "out" ? t("phone.call.outgoing") : t("phone.call.incoming")}</span>
            <span>${durationText(entry.seconds)}</span>
          </div>`))}
        </div>
        <div class="phone-details-actions">
          <button class="phone-btn primary" type="button" @click=${() => void phone.place(group.number)}>${t("phone.details.callBack")}</button>
          ${known ? html`<button class="phone-btn" type="button" @click=${() => {
            const person = group.person;
            if (person !== null) void phone.openPerson(person);
          }}>${t("phone.details.open")}</button>` : ""}
          <button class="phone-btn danger" type="button" @click=${() => void phone.forget(group)}>${t("phone.details.remove")}</button>
        </div>
      </section>
    </div>`;
  }
}

View.register("phone-details", PhoneDetails);
