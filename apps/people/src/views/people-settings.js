/**
 * @file People's settings: the CardDAV accounts the records come from and a form to add one,
 * importing a .vcf from a path under the home or the contacts on the SIM, exporting every person
 * as one .vcf.
 */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { downloadText } from "../lib/people.js";

/** The host a server URL names, for the list's second line. */
/** @param {string} url @returns {string} */
const hostOf = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

/** A time of day as the list shows it. */
/** @param {number} at @returns {string} */
const timeOf = (at) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

class PeopleSettings extends View {
  path = signal("Downloads/contacts.vcf");
  notice = signal("");
  adding = signal(false);
  busy = signal(false);
  accountName = signal("");
  accountUrl = signal("");
  accountUser = signal("");
  accountPassword = signal("");
  accountProblem = signal("");

  connected() {
    return people.loadAccounts().then(() => undefined);
  }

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

  _startAdd() {
    this.adding.value = true;
    this.accountProblem.value = "";
  }

  _cancelAdd() {
    this.adding.value = false;
    this.accountPassword.value = "";
    this.accountProblem.value = "";
  }

  async _add() {
    this.accountProblem.value = "";
    const name = this.accountName.value.trim();
    const url = this.accountUrl.value.trim();
    const username = this.accountUser.value.trim();
    const password = this.accountPassword.value;
    if (url.length === 0) {
      this.accountProblem.value = t("people.settings.serverNeeded");
      return;
    }
    if (password.length === 0) {
      this.accountProblem.value = t("people.settings.passwordNeeded");
      return;
    }
    this.busy.value = true;
    const answer = await people.addAccount({ name, url, username, password });
    this.busy.value = false;
    if ("error" in answer) {
      this.accountProblem.value = answer.error;
      return;
    }
    this.adding.value = false;
    this.accountName.value = "";
    this.accountUrl.value = "";
    this.accountUser.value = "";
    this.accountPassword.value = "";
  }

  /** @param {string} id @returns {Promise<void>} */
  async _sync(id) {
    this.notice.value = "";
    const answer = await people.syncAccount(id);
    if ("error" in answer) this.notice.value = answer.error;
    else this.notice.value = t("people.settings.syncedNow", { count: answer.added });
  }

  /** @param {{ id: string, name: string }} account @returns {Promise<void>} */
  async _remove(account) {
    if (!globalThis.confirm(t("people.settings.removeConfirm", { name: account.name }))) return;
    this.notice.value = "";
    await people.removeAccount(account.id);
  }

  /** @param {{ id: string, name: string, lastError: string, lastSync: number }} account @returns {string} */
  _status(account) {
    if (account.lastError.length > 0) return account.lastError;
    if (account.lastSync > 0) return t("people.settings.syncedAt", { time: timeOf(account.lastSync) });
    return t("people.settings.notSynced");
  }

  render() {
    const accounts = people.carddavAccounts.value;
    return html`<div class="pl-app">
      <header class="pl-head pl-person-head">
        <button type="button" class="pl-back" aria-label=${t("people.command.back")} @click=${() => navigate("/")}><lc-icon name="chevron-left" size="20"></lc-icon></button>
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
        <h1 class="pl-edit-title">${t("people.settings.title")}</h1>
        <div class="pl-subtitle">${t("people.settings.subtitle")}</div>
      </header>
      <div class="pl-scroll">
        <div class="pl-section">${t("people.settings.accounts")}</div>
        ${accounts.map((account) => key(account.id, html`<div class="pl-account">
          <span class="pl-kind"><lc-icon name="globe" size="18"></lc-icon></span>
          <div class="pl-contact-text">
            <div class="pl-contact-title">${account.name}</div>
            <div class="pl-contact-sub">${hostOf(account.url)} · ${this._status(account)}</div>
          </div>
          <button type="button" class="pl-act" @click=${() => this._sync(account.id)}>${t("people.settings.sync")}</button>
          <button type="button" class="pl-act" @click=${() => this._remove(account)}>${t("people.settings.remove")}</button>
        </div>`))}
        <button type="button" class="pl-link-row" ?disabled=${this.busy.value} @click=${() => this._startAdd()}>
          <span class="pl-kind"><lc-icon name="plus" size="18"></lc-icon></span>
          <div class="pl-contact-text"><div class="pl-contact-title">${t("people.settings.addAccount")}</div><div class="pl-contact-sub">${t("people.settings.addAccountHint")}</div></div>
        </button>
        ${this.adding.value ? html`<div class="pl-form-block">
          <label class="pe-label-text" for="pp-account-name">${t("people.settings.accountName")}</label>
          <lc-input id="pp-account-name" .value=${this.accountName.value} placeholder=${t("people.settings.accountNameHint")} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.accountName.value = event.detail.value; }}></lc-input>
          <label class="pe-label-text" for="pp-account-url">${t("people.settings.serverUrl")}</label>
          <lc-input id="pp-account-url" type="url" .value=${this.accountUrl.value} placeholder=${t("people.settings.serverUrlHint")} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.accountUrl.value = event.detail.value; }}></lc-input>
          <label class="pe-label-text" for="pp-account-user">${t("people.settings.username")}</label>
          <lc-input id="pp-account-user" .value=${this.accountUser.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.accountUser.value = event.detail.value; }}></lc-input>
          <label class="pe-label-text" for="pp-account-password">${t("people.settings.password")}</label>
          <lc-input id="pp-account-password" type="password" .value=${this.accountPassword.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.accountPassword.value = event.detail.value; }}></lc-input>
          ${this.accountProblem.value.length > 0 ? html`<div class="pl-note">${this.accountProblem.value}</div>` : ""}
          <div class="pl-import-row">
            <button type="button" class="pl-act primary" ?disabled=${this.busy.value} @click=${() => this._add()}>${t("people.settings.add")}</button>
            <button type="button" class="pl-act" @click=${() => this._cancelAdd()}>${t("people.command.cancel")}</button>
          </div>
        </div>` : ""}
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
