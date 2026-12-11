/** @file Phone's recents: the calls, grouped by person, newest first. */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";

class PhoneRecents extends View {
  static $trackRender = true;

  render() {
    const groups = phone.recents.value;
    if (groups.length === 0) return html`<lc-empty-state description=${t("phone.recents.empty")}></lc-empty-state>`;
    return html`<div class="phone-recents">
      ${groups.map((group) => key(group.key, html`<phone-call-row .group=${group}></phone-call-row>`))}
    </div>`;
  }
}

View.register("phone-recents", PhoneRecents);
