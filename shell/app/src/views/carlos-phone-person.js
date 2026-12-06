/** @file A person's page in Phone: the name and picture, the ways to reach them and their calls. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { avatarColour, initialOf, personCalls } from "../lib/phone.js";

/** @import { CallLogEntry, Contact } from "../../../contract.ts" */
/** @import { CallRowEvent } from "./carlos-phone-call-row.js" */

/** @typedef {{ type: "open", person: Contact } | { type: "call", number: string } | { type: "text", number: string }} PersonEvent */

class PhonePerson extends View.props({
  person: /** @type {import("@lightstart/light/types").TypeDefinition<Contact | null>} */ (T.object({ attribute: false, defaultValue: null })),
  log: /** @type {import("@lightstart/light/types").TypeDefinition<CallLogEntry[]>} */ (T.array({ defaultValue: [] })),
  contacts: /** @type {import("@lightstart/light/types").TypeDefinition<Contact[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {CallRowEvent} detail */
  _row(detail) {
    if (detail.type === "open") this.$emit("carlos-phone-person", { type: "open", person: detail.person });
    else this.$emit("carlos-phone-person", { type: "call", number: detail.number });
  }

  render() {
    const person = this.person;
    if (person === null) return nothing;
    const first = (person.numbers || [])[0];
    const recent = personCalls(person, this.log);
    return html`
      <div class="phone-contact-name">${person.name}</div>
      <div class="phone-photo" style=${"background:" + avatarColour(person.name)}>${initialOf(person.name)}</div>
      ${(person.numbers || []).map((entry) => html`
        <button class="phone-lrow" type="button" aria-label=${t("phone.call.kind", { kind: entry.kind })} @click=${() => this.$emit("carlos-phone-person", { type: "call", number: entry.number })}>
          <span class="phone-kind" style="background:var(--color-lime)"><lc-icon name="os-phone"></lc-icon></span>
          <div class="phone-grow">
            <div class="phone-lrow-title">${t("phone.call.kind", { kind: entry.kind || t("phone.call.mobile") })}</div>
            <div class="phone-lrow-caption">${entry.number}</div>
          </div>
        </button>
      `)}
      ${first === undefined ? nothing : html`
        <button class="phone-lrow" type="button" aria-label=${t("phone.call.text")} @click=${() => this.$emit("carlos-phone-person", { type: "text", number: first.number })}>
          <span class="phone-kind" style="background:var(--color-teal)"><lc-icon name="os-message"></lc-icon></span>
          <div class="phone-grow">
            <div class="phone-lrow-title">${t("phone.call.text")}</div>
            <div class="phone-lrow-caption">${t("phone.call.inMessages")}</div>
          </div>
        </button>
      `}
      ${recent.length === 0 ? nothing : html`
        <div class="phone-eyebrow phone-recent-eyebrow">${t("phone.call.recent")}</div>
        ${recent.slice(0, 6).map((entry) => key(entry.id, html`<carlos-phone-call-row .entry=${{ ...entry, name: person.name, count: 0 }} .contacts=${this.contacts}
          @carlos-phone-call-row=${(/** @type {CustomEvent<CallRowEvent>} */ event) => this._row(event.detail)}></carlos-phone-call-row>`))}
      `}
    `;
  }
}

View.register("carlos-phone-person", PhonePerson);
