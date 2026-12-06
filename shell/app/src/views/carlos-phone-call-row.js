/** @file One call in Phone's recents, a person's page included: who, how, when, and the call button. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { avatarColour, contactFor, formatTime, initialOf } from "../lib/phone.js";

/** @import { CallLogEntry, Contact } from "../../../contract.ts" */
/** @typedef {CallLogEntry & { count?: number, name?: string }} RowEntry */
/** @typedef {{ type: "open", person: Contact } | { type: "call", number: string }} CallRowEvent */

class PhoneCallRow extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<RowEntry | null>} */ (T.object({ attribute: false, defaultValue: null })),
  contacts: /** @type {import("@lightstart/light/types").TypeDefinition<Contact[]>} */ (T.array({ defaultValue: [] })),
}) {
  render() {
    const entry = this.entry;
    if (entry === null) return nothing;
    const known = contactFor(this.contacts, entry.number);
    const name = typeof entry.name === "string" && entry.name.length > 0 ? entry.name : known !== null ? known.contact.name : "";
    const who = name.length > 0 ? name : entry.number;
    const count = typeof entry.count === "number" ? entry.count : 0;
    const how = entry.missed ? t("phone.call.missed") : entry.direction === "out" ? t("phone.call.outgoing") : t("phone.call.incoming");
    return html`
      <lc-list-row static @click=${() => {
        if (known !== null) this.$emit("carlos-phone-call-row", { type: "open", person: known.contact });
        else this.$emit("carlos-phone-call-row", { type: "call", number: entry.number });
      }}>
        <span slot="leading" class=${"phone-avatar" + (name.length > 0 ? "" : " unknown")} style=${name.length > 0 ? "background:" + avatarColour(name) : ""}>
          ${name.length > 0 ? initialOf(name) : html`<lc-icon name="os-user"></lc-icon>`}
        </span>
        <div slot="label" class=${"phone-who" + (entry.missed ? " missed" : "")}>
          <span class="phone-who-name">${who}</span>
          ${count > 1 ? html`<span class="phone-count"> (${count})</span>` : nothing}
        </div>
        <div slot="label" class="phone-how">
          <lc-icon name=${"os-" + (entry.missed ? "callin" : entry.direction === "out" ? "callout" : "callin")}></lc-icon>
          <span>${how + " · " + (name.length > 0 ? t("phone.call.mobile") : t("phone.call.location"))}</span>
        </div>
        <span slot="trailing" class="phone-time">${formatTime(entry.at)}</span>
        <button slot="trailing" class="phone-dial" type="button" aria-label=${t("phone.call.call", { name: who })} @click=${(/** @type {Event} */ event) => {
          event.stopPropagation();
          this.$emit("carlos-phone-call-row", { type: "call", number: entry.number });
        }}><lc-icon name="os-phone"></lc-icon></button>
      </lc-list-row>
    `;
  }
}

View.register("carlos-phone-call-row", PhoneCallRow);
