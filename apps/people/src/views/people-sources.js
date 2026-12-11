/**
 * @file A person's sources: the records linked to it with Unlink, and Link another person, which
 * picks a person to join and lets the backend make one card of both.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { personRoute, sourceLabel, summaryOf } from "../lib/people.js";

class PeopleSources extends View.props({
  id: T.string({ defaultValue: "" }),
}) {
  picking = signal(false);

  _back() {
    navigate(personRoute(this.id));
  }

  /** @param {string} other */
  async _link(other) {
    const id = await people.link(this.id, other);
    this.picking.value = false;
    navigate(personRoute(id));
  }

  render() {
    const person = people.personFor(this.id);
    if (person === null)
      return html`<div class="pl-app"><header class="pl-head"><div class="pl-eyebrow">${t("people.eyebrow")}</div></header>
        <div class="pl-scroll"><lc-empty-state description=${t("people.person.missing")}></lc-empty-state></div></div>`;
    const records = people.recordsFor(this.id);
    const others = people.rows.value.filter((row) => row.id !== this.id);
    const notice = people.notice.value;
    return html`<div class="pl-app">
      <header class="pl-head pl-person-head">
        <button type="button" class="pl-back" aria-label=${t("people.command.back")} @click=${() => this._back()}><lc-icon name="chevron-left" size="20"></lc-icon></button>
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
        <h1 class="pl-edit-title">${person.name}</h1>
        <div class="pl-subtitle">${t("people.sources.subtitle")}</div>
      </header>
      <div class="pl-scroll">
        ${records.length === 0
          ? html`<lc-empty-state description=${t("people.sources.empty")}></lc-empty-state>`
          : records.map((entry) => key(entry.id, html`<lc-list-row static label=${sourceLabel(entry.source)} hint=${entry.name} meta=${String(entry.handles.length)}>
              <lc-icon slot="leading" name="file-text" size="18"></lc-icon>
              <button slot="trailing" type="button" class="pl-act" @click=${() => people.unlink(this.id, entry.id)}>${t("people.sources.unlink")}</button>
            </lc-list-row>`))}
        <button type="button" class="pl-link-row" @click=${() => { this.picking.value = true; }}>
          <span class="pl-kind"><lc-icon name="plus" size="18"></lc-icon></span>
          <div class="pl-contact-text"><div class="pl-contact-title">${t("people.sources.linkAnother")}</div><div class="pl-contact-sub">${t("people.sources.linkHint")}</div></div>
        </button>
        <div class="pl-note">${t("people.sources.note")}</div>
        ${notice.length > 0 ? html`<div class="pl-note">${notice}</div>` : nothing}
      </div>
      ${this.picking.value
        ? html`<carlos-sheet ?open=${true} ?grip=${true} title=${t("people.sources.linkAnother")} caption=${t("people.sources.linkHint")} @close=${() => { this.picking.value = false; }}>
            <div class="pl-pick">
              ${others.length === 0
                ? html`<lc-empty-state description=${t("people.sources.noOthers")}></lc-empty-state>`
                : others.map((row) => key(row.id, html`<lc-list-row label=${row.name} hint=${summaryOf(row.id, people.records.value)} @select=${() => this._link(row.id)}>
                    <lc-avatar slot="leading" shape="square" size="sm" .name=${row.name} .src=${row.picture}></lc-avatar>
                  </lc-list-row>`))}
            </div>
          </carlos-sheet>`
        : nothing}
    </div>`;
  }
}

View.register("people-sources", PeopleSources);
