/**
 * @file New or edit a person: the name, the numbers with their labels, the mail addresses, the
 * birthday and the notes; Save makes or updates the person and opens it.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { buildPersonCard, contactsOf, personRoute } from "../lib/people.js";

/** @typedef {{ id: string }} CommandEvent */
/** @typedef {{ value: string, label: string }} Field */

class PeopleEdit extends View.props({
  id: T.string({ defaultValue: "" }),
}) {
  name = signal("");
  tels = signal(/** @type {Field[]} */ ([]));
  emails = signal(/** @type {Field[]} */ ([]));
  birthday = signal("");
  notes = signal("");
  problem = signal("");
  _filled = false;

  get editing() {
    return this.id.length > 0;
  }

  connected() {
    return people.whenReady().then(() => this._fill());
  }

  _fill() {
    if (this._filled) return;
    if (this.editing) {
      const person = people.personFor(this.id);
      if (person === null) return;
      this.name.value = person.name;
      this.birthday.value = person.birthday;
      this.notes.value = person.notes;
      const contacts = contactsOf(person.id, people.records.value);
      this.tels.value = contacts.handles.map((handle) => ({ value: handle.value, label: handle.label ?? "" }));
      this.emails.value = contacts.emails.map((email) => ({ value: email.value, label: email.label ?? "" }));
    }
    this._filled = true;
  }

  /** @param {number} index @param {"value" | "label"} field @param {string} value */
  _setTel(index, field, value) {
    const next = this.tels.value.map((entry, at) => (at === index ? { ...entry, [field]: value } : entry));
    this.tels.value = next;
  }

  /** @param {number} index @param {"value" | "label"} field @param {string} value */
  _setEmail(index, field, value) {
    const next = this.emails.value.map((entry, at) => (at === index ? { ...entry, [field]: value } : entry));
    this.emails.value = next;
  }

  _addTel() {
    this.tels.value = [...this.tels.value, { value: "", label: "" }];
  }

  _addEmail() {
    this.emails.value = [...this.emails.value, { value: "", label: "" }];
  }

  /** @param {number} index */
  _removeTel(index) {
    this.tels.value = this.tels.value.filter((_, at) => at !== index);
  }

  /** @param {number} index */
  _removeEmail(index) {
    this.emails.value = this.emails.value.filter((_, at) => at !== index);
  }

  async _save() {
    const card = buildPersonCard({ name: this.name.value, tels: this.tels.value, emails: this.emails.value, birthday: this.birthday.value, notes: this.notes.value });
    if (card.name.length === 0) {
      this.problem.value = t("people.edit.nameNeeded");
      return;
    }
    this.problem.value = "";
    if (this.editing) {
      const saved = await people.update(this.id, card);
      if (saved) navigate(personRoute(this.id));
      return;
    }
    const id = await people.create(card);
    const place = id.length > 0 ? personRoute(id) : "/";
    navigate(place);
  }

  _cancel() {
    navigate(this.editing ? personRoute(this.id) : "/");
  }

  commandItems() {
    return [
      { id: "save", icon: "check", short: t("people.command.save"), long: t("people.command.save") },
      { id: "cancel", icon: "x", short: t("people.command.cancel"), long: t("people.command.cancel") },
    ];
  }

  /** @param {CommandEvent} detail */
  _command(detail) {
    if (detail.id === "save") void this._save();
    if (detail.id === "cancel") this._cancel();
  }

  /** @param {Field} entry @param {number} index @param {"tel" | "email"} kind */
  _field(entry, index, kind) {
    return html`<div class="pe-list-row">
      <lc-input class="pe-label" .value=${entry.label} placeholder=${t("people.edit.label")}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => kind === "tel" ? this._setTel(index, "label", event.detail.value) : this._setEmail(index, "label", event.detail.value)}></lc-input>
      <lc-input class="pe-value" type=${kind === "tel" ? "tel" : "email"} .value=${entry.value} placeholder=${kind === "tel" ? t("people.edit.number") : t("people.edit.email")}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => kind === "tel" ? this._setTel(index, "value", event.detail.value) : this._setEmail(index, "value", event.detail.value)}></lc-input>
      <button type="button" class="pe-remove" aria-label=${t("people.edit.remove")} @click=${() => kind === "tel" ? this._removeTel(index) : this._removeEmail(index)}><lc-icon name="x" size="18"></lc-icon></button>
    </div>`;
  }

  render() {
    this._fill();
    const person = this.editing ? people.personFor(this.id) : null;
    if (this.editing && person === null)
      return html`<div class="pl-app"><header class="pl-head"><div class="pl-eyebrow">${t("people.eyebrow")}</div></header>
        <div class="pl-scroll"><lc-empty-state description=${t("people.person.missing")}></lc-empty-state></div>
        <carlos-command-bar variant=${people.compact.value ? "band" : "bar"} .items=${[{ id: "cancel", icon: "x", short: t("people.command.cancel"), long: t("people.command.cancel") }]}
          @command=${() => this._cancel()}></carlos-command-bar></div>`;
    return html`<div class="pl-app">
      <header class="pl-head pl-person-head">
        <button type="button" class="pl-back" aria-label=${t("people.command.cancel")} @click=${() => this._cancel()}><lc-icon name="chevron-left" size="20"></lc-icon></button>
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
        <h1 class="pl-edit-title">${this.editing ? t("people.edit.title") : t("people.edit.createTitle")}</h1>
      </header>
      <div class="pl-scroll pe-form">
        <label class="pe-label-text" for="pe-name">${t("people.field.name")}</label>
        <lc-input id="pe-name" size="lg" .value=${this.name.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.name.value = event.detail.value; }}></lc-input>
        <div class="pe-heading"><span class="pe-label-text">${t("people.field.numbers")}</span><button type="button" class="pe-add" @click=${() => this._addTel()}>${t("people.edit.addNumber")}</button></div>
        ${this.tels.value.map((entry, index) => this._field(entry, index, "tel"))}
        <div class="pe-heading"><span class="pe-label-text">${t("people.field.emails")}</span><button type="button" class="pe-add" @click=${() => this._addEmail()}>${t("people.edit.addEmail")}</button></div>
        ${this.emails.value.map((entry, index) => this._field(entry, index, "email"))}
        <label class="pe-label-text" for="pe-birthday">${t("people.field.birthday")}</label>
        <lc-input id="pe-birthday" type="date" .value=${this.birthday.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.birthday.value = event.detail.value; }}></lc-input>
        <label class="pe-label-text" for="pe-notes">${t("people.field.notes")}</label>
        <lc-textarea id="pe-notes" rows="4" .value=${this.notes.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { this.notes.value = event.detail.value; }}></lc-textarea>
        ${this.problem.value.length > 0 ? html`<div class="pe-problem">${this.problem.value}</div>` : nothing}
      </div>
      <carlos-command-bar variant=${people.compact.value ? "band" : "bar"} .items=${this.commandItems()}
        @command=${(/** @type {CustomEvent<CommandEvent>} */ event) => this._command(event.detail)}></carlos-command-bar>
    </div>`;
  }
}

View.register("people-edit", PeopleEdit);
