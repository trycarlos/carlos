/**
 * @file A person: the name and the square picture or initial, every number with Call and Text,
 * every address with Mail, the birthday and the notes, and the command bar's edit, favourite,
 * share and sources.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { contactsOf, downloadText, editRoute, numberIn, sourcesRoute, vcardName } from "../lib/people.js";

/** @typedef {{ id: string }} CommandEvent */

class PeoplePerson extends View.props({
  id: T.string({ defaultValue: "" }),
}) {
  commandItems() {
    const person = people.personFor(this.id);
    return [
      { id: "edit", icon: "pencil", short: t("people.command.edit"), long: t("people.command.edit") },
      { id: "favourite", icon: "star", short: t("people.command.favourite"), long: t("people.command.favourite"), active: person?.favorite === true },
      { id: "share", icon: "send", short: t("people.command.share"), long: t("people.command.share") },
      { id: "sources", icon: "link-2", short: t("people.command.sources"), long: t("people.command.sources") },
    ];
  }

  /** @param {CommandEvent} detail */
  async _command(detail) {
    const person = people.personFor(this.id);
    if (detail.id === "edit") navigate(editRoute(this.id));
    else if (detail.id === "sources") navigate(sourcesRoute(this.id));
    else if (detail.id === "favourite" && person !== null) await people.favourite(person.id, !person.favorite);
    else if (detail.id === "share" && person !== null) {
      const vcard = await people.exportVcf(person.id);
      if (vcard.length > 0) downloadText(vcardName(person.name), vcard);
    }
  }

  render() {
    const person = people.personFor(this.id);
    if (person === null) {
      return html`<div class="pl-app"><header class="pl-head"><div class="pl-eyebrow">${t("people.eyebrow")}</div></header>
        <div class="pl-scroll"><lc-empty-state description=${t("people.person.missing")}></lc-empty-state></div>
        <carlos-command-bar variant=${people.compact.value ? "band" : "bar"} .items=${[{ id: "back", icon: "chevron-left", short: t("people.command.back"), long: t("people.command.back") }]}
          @command=${() => navigate("/")}></carlos-command-bar></div>`;
    }
    const contacts = contactsOf(person.id, people.records.value);
    const mail = people.canMail();
    return html`<div class="pl-app">
      <header class="pl-head pl-person-head">
        <button type="button" class="pl-back" aria-label=${t("people.command.back")} @click=${() => navigate("/")}><lc-icon name="chevron-left" size="20"></lc-icon></button>
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
      </header>
      <div class="pl-scroll">
        <h1 class="pl-bigname">${person.name}</h1>
        <lc-avatar class="pl-photo" shape="square" size="xl" .name=${person.name} .src=${person.picture}></lc-avatar>
        ${contacts.handles.map((handle) => html`<div class="pl-contact">
          <span class="pl-kind"><lc-icon name="phone" size="18"></lc-icon></span>
          <div class="pl-contact-text">
            <div class="pl-contact-title">${handle.label || t("people.contact.phone")}</div>
            <div class="pl-contact-sub">${numberIn(handle.value)}</div>
          </div>
          <div class="pl-contact-acts">
            <button type="button" class="pl-act" aria-label=${t("people.action.call")} @click=${() => people.dial(numberIn(handle.value))}>${t("people.action.call")}</button>
            <button type="button" class="pl-act" aria-label=${t("people.action.text")} @click=${() => people.compose(numberIn(handle.value))}>${t("people.action.text")}</button>
          </div>
        </div>`)}
        ${contacts.emails.map((email) => html`<div class="pl-contact">
          <span class="pl-kind pl-kind-mail"><lc-icon name="mail" size="18"></lc-icon></span>
          <div class="pl-contact-text">
            <div class="pl-contact-title">${email.label || t("people.contact.email")}</div>
            <div class="pl-contact-sub">${email.value}</div>
          </div>
          ${mail ? html`<div class="pl-contact-acts"><button type="button" class="pl-act" aria-label=${t("people.action.mail")} @click=${() => people.mail(email.value)}>${t("people.action.mail")}</button></div>` : nothing}
        </div>`)}
        ${person.birthday ? html`<div class="pl-fact"><span class="pl-fact-label">${t("people.field.birthday")}</span><span>${person.birthday}</span></div>` : nothing}
        ${person.notes ? html`<div class="pl-fact pl-notes"><span class="pl-fact-label">${t("people.field.notes")}</span><span>${person.notes}</span></div>` : nothing}
      </div>
      <carlos-command-bar variant=${people.compact.value ? "band" : "bar"} .items=${this.commandItems()} .notice=${people.notice.value}
        @command=${(/** @type {CustomEvent<CommandEvent>} */ event) => this._command(event.detail)}></carlos-command-bar>
    </div>`;
  }
}

View.register("people-person", PeoplePerson);
