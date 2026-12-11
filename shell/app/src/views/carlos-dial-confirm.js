/**
 * @file The system's call confirmation: a site's tel: link asks before Phone places the call.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import sheets from "../controllers/people-sheets.js";

class DialConfirm extends View {
  render() {
    const sheet = sheets.request.value;
    if (sheet === null || sheet.kind !== "dial") return nothing;
    const caption = sheet.personName.length > 0
      ? t("phone.systemSheets.dialCaptionPerson", { name: sheet.personName })
      : t("phone.systemSheets.dialCaption");
    return html`<carlos-sheet class="dial-confirm-sheet" ?open=${true} ?grip=${true}
      title=${t("phone.systemSheets.dialTitle", { number: sheet.number })}
      caption=${caption}
      @close=${() => sheets.cancel()}>
      <div slot="actions" style="display:flex;gap:8px">
        <lc-button class="dial-cancel" style="flex:1;justify-content:center" @click=${() => sheets.cancel()}>${t("phone.systemSheets.cancel")}</lc-button>
        <lc-button class="dial-call" style="flex:1;justify-content:center" primary @click=${() => sheets.call()}>${t("phone.systemSheets.call")}</lc-button>
      </div>
    </carlos-sheet>`;
  }
}

View.register("carlos-dial-confirm", DialConfirm);
