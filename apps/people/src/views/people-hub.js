/**
 * @file People's hub: the all and favourites pivots, the search, the letter jump list, Me first and
 * the rest grouped by letter. A tap opens a person; the command bar makes one and reaches Settings.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { groupByLetter, LETTERS, meOf, personRoute, summaryOf } from "../lib/people.js";

/** @typedef {{ id: string }} CommandEvent */

class PeopleHub extends View {
  commandItems() {
    return [
      { id: "new", icon: "plus", short: t("people.command.new"), long: t("people.command.new") },
      { id: "settings", icon: "settings", short: t("people.command.settings"), long: t("people.command.settings") },
    ];
  }

  /** @param {string} id */
  _open(id) {
    navigate(personRoute(id));
  }

  /** @param {string} letter */
  _jump(letter) {
    const group = this.$('.pl-group[data-letter="' + letter + '"]');
    if (group instanceof HTMLElement) group.scrollIntoView({ block: "start" });
  }

  /** @param {CommandEvent} detail */
  _command(detail) {
    if (detail.id === "new") navigate("/new");
    if (detail.id === "settings") navigate("/settings");
  }

  /** @param {import("../lib/people.js").Person} person @param {import("../lib/people.js").RecordRow[]} records */
  _row(person, records) {
    return key(person.id, html`<lc-list-row label=${person.name} hint=${summaryOf(person.id, records)} @select=${() => this._open(person.id)}>
      <lc-avatar slot="leading" shape="square" size="md" .name=${person.name} .src=${person.picture}></lc-avatar>
      ${person.favorite ? html`<lc-icon slot="trailing" name="star" size="17"></lc-icon>` : nothing}
    </lc-list-row>`);
  }

  render() {
    const visible = people.visible();
    const records = people.records.value;
    const me = meOf(visible);
    const rest = me === null ? visible : visible.filter((person) => person.id !== me.id);
    const groups = groupByLetter(rest);
    const letters = new Set(groups.map((group) => group.letter));
    const empty = visible.length === 0;
    return html`<div class="pl-app">
      <header class="pl-head">
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
        <lc-segmented class="pl-pivots" block size="lg" .options=${[{ value: "all", label: t("people.filter.all") }, { value: "favourites", label: t("people.filter.favourites") }]} .value=${people.filter.value}
          @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => people.setFilter(event.detail.value)}></lc-segmented>
        <lc-search class="pl-search" inline placeholder=${t("people.search")} .query=${people.query.value}
          @search-input=${(/** @type {CustomEvent<string>} */ event) => people.setQuery(event.detail)}></lc-search>
        <div class="pl-jump" role="navigation" aria-label=${t("people.jump")}>
          ${LETTERS.map((letter) => html`<button type="button" class=${letters.has(letter) ? "pl-jump-letter" : "pl-jump-letter dim"} ?disabled=${!letters.has(letter)} aria-label=${t("people.jumpTo", { letter })} @click=${() => this._jump(letter)}>${letter.toLowerCase()}</button>`)}
        </div>
      </header>
      <div class="pl-scroll">
        ${empty
          ? html`<lc-empty-state description=${people.query.value.trim().length > 0 ? t("people.emptySearch") : t("people.empty")}></lc-empty-state>`
          : html`${me === null
              ? nothing
              : html`<section class="pl-group pl-me-group" data-letter="me">
                  <div class="pl-letter">${t("people.me")}</div>
                  <lc-list-row label=${me.name} hint=${summaryOf(me.id, records)} @select=${() => this._open(me.id)}>
                    <lc-avatar slot="leading" shape="square" size="md" .name=${me.name} .src=${me.picture}></lc-avatar>
                    <span slot="trailing" class="pl-me-tag">${t("people.me")}</span>
                  </lc-list-row>
                </section>`}
            ${groups.map((group) => key(group.letter, html`<section class="pl-group" data-letter=${group.letter}>
              <div class="pl-letter">${group.letter.toLowerCase()}</div>
              ${group.people.map((person) => this._row(person, records))}
            </section>`))}`}
      </div>
      <carlos-command-bar variant=${people.compact.value ? "band" : "bar"} .items=${this.commandItems()}
        @command=${(/** @type {CustomEvent<CommandEvent>} */ event) => this._command(event.detail)}></carlos-command-bar>
    </div>`;
  }
}

View.register("people-hub", PeopleHub);
