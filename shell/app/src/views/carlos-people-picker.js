/**
 * @file The system's people picker: another app asks for people, this sheet shows the ones People
 * knows, and the app gets only the fields it asked for.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import sheets from "../controllers/people-sheets.js";
import { avatarColour, initialOf } from "../lib/phone.js";
import { filterPeople } from "../lib/people-sheets.js";

/** @typedef {import("../lib/people-sheets.js").PersonEntry} PersonEntry */

/** @param {PersonEntry} person @param {boolean} selected */
const row = (person, selected) => {
  const reach = person.tels[0] ?? person.emails[0];
  const hint = reach === undefined ? "" : (reach.label.length > 0 ? reach.label + " · " : "") + reach.value;
  return html`<button type="button" data-person=${person.id}
    style=${"display:flex;align-items:center;gap:14px;width:100%;min-height:56px;padding:0;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;background:" + (selected ? "var(--color-primary-soft)" : "transparent")}
    @click=${() => sheets.toggle(person.id)}>
    <span style=${"display:grid;place-items:center;width:40px;height:40px;flex:none;color:#fff;font:600 17px/1 var(--font-family-base);background:" + avatarColour(person.name)}>${initialOf(person.name)}</span>
    <span style="flex:1;min-width:0">
      <span style="display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:300 20px/1.2 var(--font-family-base)">${person.name}</span>
      <span style="display:block;color:var(--text-secondary);font:var(--font-caption)">${hint}</span>
    </span>
    ${selected
      ? html`<lc-icon name="os-check" style="flex:none;color:var(--color-primary)"></lc-icon>`
      : html`<lc-icon name="os-chevron" style="flex:none;color:var(--text-muted)"></lc-icon>`}
  </button>`;
};

class PeoplePicker extends View {
  render() {
    const sheet = sheets.request.value;
    if (sheet === null || sheet.kind !== "pick") return nothing;
    const people = filterPeople(sheets.people.value, sheets.query.value);
    const caption = sheet.multiple ? t("phone.systemSheets.pickCaption", { app: sheet.app }) : t("phone.systemSheets.pickCaptionOne", { app: sheet.app });
    return html`<carlos-sheet class="people-picker-sheet" ?open=${true} ?grip=${true}
      title=${t("phone.systemSheets.pickTitle")} caption=${caption}
      @close=${() => sheets.cancel()}>
      <lc-search block size="lg" placeholder=${t("phone.systemSheets.searchPlaceholder")} aria-label=${t("phone.systemSheets.searchPlaceholder")} .query=${sheets.query.value}
        @search-input=${(/** @type {CustomEvent<string>} */ event) => sheets.setQuery(event.detail)}></lc-search>
      <div style="display:flex;flex-direction:column;max-height:50vh;overflow:auto;margin-top:6px">
        ${people.length === 0
          ? html`<div style="padding:16px 0;color:var(--text-secondary);font:var(--font-caption)">${t("phone.systemSheets.noPeople")}</div>`
          : people.map((person) => row(person, sheets.selected.value.includes(person.id)))}
      </div>
      ${sheet.multiple
        ? html`<div slot="actions" style="display:flex;justify-content:flex-end;gap:8px">
            <lc-button class="people-picker-cancel" @click=${() => sheets.cancel()}>${t("phone.systemSheets.cancel")}</lc-button>
            <lc-button class="people-picker-share" primary ?disabled=${sheets.selected.value.length === 0} @click=${() => sheets.confirmPick()}>${t("phone.systemSheets.share")}</lc-button>
          </div>`
        : nothing}
    </carlos-sheet>`;
  }
}

View.register("carlos-people-picker", PeoplePicker);
