/** @file Phone's recents: the call log with consecutive missed calls collapsed, each row a call. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { collapseLog } from "../lib/phone.js";

/** @import { CallLogEntry, Contact } from "../../../contract.ts" */
/** @import { CallRowEvent } from "./carlos-phone-call-row.js" */

/** @typedef {CallRowEvent} RecentsEvent */

class PhoneRecents extends View.props({
  log: /** @type {import("@lightstart/light/types").TypeDefinition<CallLogEntry[]>} */ (T.array({ defaultValue: [] })),
  contacts: /** @type {import("@lightstart/light/types").TypeDefinition<Contact[]>} */ (T.array({ defaultValue: [] })),
}) {
  render() {
    const rows = collapseLog(this.log);
    if (rows.length === 0) return html`<lc-empty-state description=${t("phone.recents.empty")}></lc-empty-state>`;
    return rows.map((entry) => key(entry.id, html`<carlos-phone-call-row .entry=${entry} .contacts=${this.contacts}
      @carlos-phone-call-row=${(/** @type {CustomEvent<CallRowEvent>} */ event) => this.$emit("carlos-phone-recents", event.detail)}></carlos-phone-call-row>`));
  }
}

View.register("carlos-phone-recents", PhoneRecents);
