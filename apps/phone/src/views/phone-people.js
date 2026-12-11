/** @file Phone's people: favourites first, then everyone with a number. A tap calls; a name opens People. */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";
import { avatarColour, formatNumber, initialOf } from "../lib/phone.js";

/** @import { PersonMatch } from "../lib/phone.js" */

class PhonePeople extends View {
  static $trackRender = true;

  /** @param {PersonMatch} match */
  _row(match) {
    return html`<div class="phone-person" role="button" tabindex="0" @click=${() => phone.place(match.number)}
      @keydown=${(/** @type {KeyboardEvent} */ event) => {
        if (event.key === "Enter" && !event.repeat) void phone.place(match.number);
      }}>
      <span class="phone-avatar" style=${"background:" + avatarColour(match.person.name)}>${initialOf(match.person.name)}</span>
      <div class="phone-grow">
        <button class="phone-person-name" type="button" title=${t("phone.people.open")} @click=${(/** @type {Event} */ event) => {
          event.stopPropagation();
          void phone.openPerson(match.person);
        }}>${match.person.name}</button>
        <div class="phone-person-number">${match.kind} · ${formatNumber(match.number)}</div>
      </div>
      <button class="phone-dial" type="button" aria-label=${t("phone.people.call")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        void phone.place(match.number);
      }}><lc-icon name="phone"></lc-icon></button>
    </div>`;
  }

  render() {
    const all = phone.everyone.value;
    if (all.length === 0) return html`<lc-empty-state description=${t("phone.people.empty")}></lc-empty-state>`;
    const favourites = all.filter((match) => match.person.favorite);
    const rest = all.filter((match) => !match.person.favorite);
    return html`<div class="phone-people">
      ${favourites.length === 0 ? "" : html`<div class="phone-section">${t("phone.people.favourites")}</div>
        ${favourites.map((match) => key(match.person.id, this._row(match)))}`}
      ${rest.length === 0 ? "" : html`<div class="phone-section">${t("phone.people.all")}</div>
        ${rest.map((match) => key(match.person.id, this._row(match)))}`}
    </div>`;
  }
}

View.register("phone-people", PhonePeople);
