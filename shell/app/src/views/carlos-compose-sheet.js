/**
 * @file The system's SMS composer: a site's sms: link opens it with the number and text it asked
 * for, the person may change either, and Send goes through Messages.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import sheets from "../controllers/people-sheets.js";
import { personForName, personForNumber } from "../lib/people-sheets.js";

class ComposeSheet extends View {
  render() {
    const sheet = sheets.request.value;
    if (sheet === null || sheet.kind !== "compose") return nothing;
    const people = sheets.people.value;
    const who = personForName(people, sheets.to.value) ?? personForNumber(people, sheets.to.value);
    return html`<carlos-sheet class="compose-sheet" ?open=${true} ?grip=${true}
      title=${t("phone.systemSheets.composeTitle")}
      @close=${() => sheets.cancel()}>
      <div style="color:var(--text-secondary);font:var(--font-eyebrow);letter-spacing:var(--font-eyebrow-tracking);text-transform:uppercase;margin:8px 0 6px">${t("phone.systemSheets.to")}</div>
      <lc-input class="compose-to" type="text" autocomplete="off" spellcheck="false"
        placeholder=${t("phone.systemSheets.toPlaceholder")} aria-label=${t("phone.systemSheets.to")}
        .value=${sheets.to.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => sheets.setTo(event.detail.value)}></lc-input>
      <div ?hidden=${who === null} style="color:var(--text-secondary);font:var(--font-caption);margin-top:4px">
        ${who === null ? "" : who.name + (who.tels[0] === undefined ? "" : " · " + who.tels[0].label + " " + who.tels[0].value)}
      </div>
      <div style="color:var(--text-secondary);font:var(--font-eyebrow);letter-spacing:var(--font-eyebrow-tracking);text-transform:uppercase;margin:14px 0 6px">${t("phone.systemSheets.message")}</div>
      <textarea class="compose-text" rows="3" spellcheck="false"
        placeholder=${t("phone.systemSheets.messagePlaceholder")} aria-label=${t("phone.systemSheets.message")}
        .value=${sheets.text.value}
        style="width:100%;box-sizing:border-box;min-height:72px;padding:10px 14px;border:0;border-radius:0;resize:none;background:var(--color-field);color:var(--color-on-field);font:var(--font-body)"
        @input=${(/** @type {Event} */ event) => sheets.setText(/** @type {HTMLTextAreaElement} */ (event.target).value)}></textarea>
      <div ?hidden=${sheets.error.value.length === 0} style="color:var(--color-danger);font:var(--font-caption);margin-top:8px">${sheets.error.value}</div>
      <div style="color:var(--text-secondary);font:var(--font-caption);margin-top:8px">${t("phone.systemSheets.composeCaption")}</div>
      <div slot="actions" style="display:flex;justify-content:flex-end;gap:8px">
        <lc-button class="compose-cancel" @click=${() => sheets.cancel()}>${t("phone.systemSheets.cancel")}</lc-button>
        <lc-button class="compose-send" primary @click=${() => void sheets.send()}>${t("phone.systemSheets.send")}</lc-button>
      </div>
    </carlos-sheet>`;
  }
}

View.register("carlos-compose-sheet", ComposeSheet);
