/** @file Phone's people: the contacts grouped by their first letter, with the letter jump and Import. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { avatarColour, initialOf } from "../lib/phone.js";

/** @import { Contact } from "../../../contract.ts" */

/** @typedef {{ type: "open", person: Contact } | { type: "import" } | { type: "letters", letters: string[] }} PeopleEvent */

class PhonePeople extends View.props({
  people: /** @type {import("@lightstart/light/types").TypeDefinition<Contact[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {Contact} person */
  _personRow(person) {
    const first = (person.numbers || [])[0];
    return html`
      <lc-list-row label=${person.name} hint=${first !== undefined ? first.kind : ""} @select=${() => this.$emit("carlos-phone-people", { type: "open", person })}>
        <span slot="leading" class="phone-avatar" style=${"background:" + avatarColour(person.name)}>${initialOf(person.name)}</span>
      </lc-list-row>
    `;
  }

  render() {
    const people = [...this.people].sort((left, right) => left.name.localeCompare(right.name));
    if (people.length === 0)
      return html`
        <lc-empty-state description=${t("phone.people.empty")}></lc-empty-state>
        <lc-list-row size="sm" label=${t("phone.people.import")} @select=${() => this.$emit("carlos-phone-people", { type: "import" })}>
          <lc-icon slot="leading" name="os-download"></lc-icon>
          <lc-icon slot="trailing" name="os-chevron"></lc-icon>
        </lc-list-row>
      `;

    /** @type {Map<string, Contact[]>} */
    const groups = new Map();
    for (const person of people) {
      const letter = person.name.trim().charAt(0).toUpperCase() || "#";
      const group = groups.get(letter);
      if (group === undefined) groups.set(letter, [person]);
      else group.push(person);
    }
    const letters = [...groups.keys()];
    return [...groups].map(([letter, list]) => key(letter, html`
      <button class="phone-letter" type="button" aria-label=${t("phone.people.jump", { letter })} data-letter=${letter} @click=${() => this.$emit("carlos-phone-people", { type: "letters", letters })}>${letter.toLowerCase()}</button>
      ${list.map((person) => key(person.id, this._personRow(person)))}
    `));
  }
}

View.register("carlos-phone-people", PhonePeople);
