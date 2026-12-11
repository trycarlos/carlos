/**
 * @file People's jump list: every letter as a square, the ones with people bright and the rest
 * dimmed. A tap opens the hub at that letter.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import people from "../controllers/people.js";
import { groupByLetter, LETTERS } from "../lib/people.js";

/** @typedef {{ id: string }} CommandEvent */

class PeopleJump extends View {
  commandItems() {
    return [{ id: "back", icon: "chevron-left", short: t("people.command.back"), long: t("people.command.back") }];
  }

  /** @param {string} letter */
  _pick(letter) {
    people.jumpTo(letter);
    navigate("/");
  }

  /** @param {CommandEvent} detail */
  _command(detail) {
    if (detail.id === "back") navigate("/");
  }

  render() {
    const have = new Set(groupByLetter(people.rows.value).map((group) => group.letter));
    const letters = LETTERS.filter((letter) => have.has(letter));
    return html`<div class="pl-app">
      <header class="pl-head">
        <div class="pl-eyebrow">${t("people.eyebrow")}</div>
        <h1 class="pl-edit-title">${t("people.jumpTitle")}</h1>
      </header>
      <div class="pl-scroll">
        <div class="pj-grid">
          ${LETTERS.map((letter) => {
            const on = have.has(letter);
            return html`<button type="button" class="pj-letter${on ? "" : " dim"}" ?disabled=${!on}
              aria-label=${t("people.jumpTo", { letter })} @click=${() => this._pick(letter)}>${letter}</button>`;
          })}
        </div>
        ${letters.length === 0 ? html`<p class="pj-note">${t("people.jumpNone")}</p>` : ""}
      </div>
      <carlos-command-bar .items=${this.commandItems()}
        @command=${(/** @type {CustomEvent<CommandEvent>} */ event) => this._command(event.detail)}></carlos-command-bar>
    </div>`;
  }
}

View.register("people-jump", PeopleJump);
