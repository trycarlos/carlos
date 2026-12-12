/**
 * @file People's settings: the CardDAV accounts the records come from, a disabled Add account,
 * importing a .vcf from a path under the home or the contacts on the SIM, exporting every person
 * as one .vcf.
 */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { downloadText, sourceLabel } from "../lib/people.js";

class PeopleSettings extends View {
  path = signal("Downloads/contacts.vcf");
  notice = signal("");

  async _import() {
    this.notice.value = "";
    const path = this.path.value.trim();
    if (path.length === 0) {
      this.notice.value = t("people.settings.pathNeeded");
      return;
    }
    const added = await people.importVcf(path);
    if (added < 0) this.notice.value = t("people.settings.importInside");
    else this.notice.value = t("people.settings.imported", { count: added });
  }

  async _importSim() {
    this.notice.value = "";
    const answer = await people.importSim();
    if (answer.reason === "inside") this.notice.value = t("people.settings.importInside");
    else if (answer.reason === "no-modem") this.notice.value = t("people.settings.simNoModem");
    else if (answer.reason === "no-sim") this.notice.value = t("people.settings.simNoSim");
    else if (answer.reason === "read-failed") this.notice.value = t("people.settings.simFailed");
    else if (answer.added > 0) this.notice.value = t("people.settings.simImported", { count: answer.added });
    else this.notice.value = t("people.settings.simEmpty");
  }

  async _exportAll() {
    this.notice.value = "";
    const text = await people.exportAll();
    if (text.length === 0) {
      this.notice.value = t("people.settings.nothingToExport");
      return;
    }
    downloadText("people.vcf", text);
    this.notice.value = t("people.settings.exported");
  }

  render() {
    const accounts = [...new Set(people.records.value.map((record) => record.source).filter((source) => source.startsWith("carddav:")))];
    return html`<div class="pl-app">
      <header class="pl-head pl-person-head">
        <button type="button" class="pl-back" aria-label=${t("people.command.back")} @click=${() => navigate("/")}><lc-icon name="chevron-left" size="20"></lc-icon></button>
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
        <h1 class="pl-edit-title">${t("people.settings.title")}</h1>
        <div class="pl-subtitle">${t("people.settings.subtitle")}</div>
      </header>
      <div class="pl-scroll">
        <div class="pl-section">${t("people.settings.accounts")}</div>
        ${accounts.map((source) => key(source, html`<lc-list-row static label=${sourceLabel(source)} hint=${t("people.settings.accountHint", { count: people.records.value.filter((record) => record.source === source).length })}>
          <lc-icon slot="leading" name="globe" size="18"></lc-icon>
        </lc-list-row>`))}
        <lc-list-row disabled label=${t("people.settings.addAccount")} hint=${t("people.settings.addAccountHint")}>
          <lc-icon slot="leading" name="plus" size="18"></lc-icon>
        </lc-list-row>
        <div class="pl-section">${t("people.settings.files")}</div>
        <div class="pl-form-block">
          <label class="pe-label-text" for="pp-path">${t("people.settings.importPath")}</label>
          <div class="pl-import-row">
            <lc-input id="pp-path" .value=${this.path.value} placeholder=${t("people.settings.importPathHint")} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.path.value = event.detail.value; }}></lc-input>
            <button type="button" class="pl-act primary" @click=${() => this._import()}>${t("people.settings.import")}</button>
          </div>
        </div>
        <button type="button" class="pl-link-row" @click=${() => this._importSim()}>
          <span class="pl-kind"><lc-icon name="phone" size="18"></lc-icon></span>
          <div class="pl-contact-text"><div class="pl-contact-title">${t("people.settings.simImport")}</div><div class="pl-contact-sub">${t("people.settings.simImportHint")}</div></div>
        </button>
        <button type="button" class="pl-link-row" @click=${() => this._exportAll()}>
          <span class="pl-kind"><lc-icon name="send" size="18"></lc-icon></span>
          <div class="pl-contact-text"><div class="pl-contact-title">${t("people.settings.exportAll")}</div><div class="pl-contact-sub">${t("people.settings.exportHint")}</div></div>
        </button>
        ${this.notice.value.length > 0 ? html`<div class="pl-note">${this.notice.value}</div>` : ""}
      </div>
    </div>`;
  }
}

View.register("people-settings", PeopleSettings);
