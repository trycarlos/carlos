/**
 * @file New message: To from the system's people picker (`people.pick`) or a number typed by hand,
 * then the text, sent through `messages.send` with a handle. On a wide window the list stays beside
 * it.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import messages from "../controllers/messages.js";
import { conversationRoute, formatNumber } from "../lib/messages.js";

/** @import { PickedPerson } from "../lib/messages.js" */

class MessagesNew extends View {
  /** @type {import("@lightstart/light/signals").Signal<PickedPerson[]>} */
  choices = signal(/** @type {PickedPerson[]} */ ([]));

  firstUpdated() {
    messages.openNew();
  }

  disconnected() {
    messages.openNew();
    this.choices.value = [];
    return null;
  }

  async _pick() {
    const picked = await messages.pickPeople();
    this.choices.value = picked;
    if (picked.length === 1) {
      const only = picked[0];
      if (only !== undefined) messages.pick(only);
    }
  }

  async _send() {
    const id = await messages.sendNew();
    if (id.length > 0) navigate(conversationRoute(id));
  }

  renderChoices() {
    const choices = this.choices.value;
    if (choices.length === 0) return nothing;
    return html`<div class="messages-choices">
      <div class="messages-eyebrow">${t("messages.new.people")}</div>
      ${choices.map((who) => key(who.id, html`<button type="button" class="messages-choice" @click=${() => messages.pick(who)}>
        <span class="messages-choice-name">${who.name.length > 0 ? who.name : formatNumber(who.tels[0] ?? "")}</span>
        <span class="messages-choice-tel">${formatNumber(who.tels[0] ?? "")}</span>
      </button>`))}
    </div>`;
  }

  render() {
    const picked = messages.pickedName.value;
    return html`<div class="messages-app wide">
      <div class="messages-sidebar-embed"><messages-list></messages-list></div>
      <section class="messages-conversation messages-new">
        <div class="messages-conv-head">
          <button class="messages-back" type="button" aria-label=${t("messages.back")} title=${t("messages.back")} @click=${() => navigate("/")}><lc-icon name="os-left"></lc-icon></button>
          <div class="messages-conv-title">
            <div class="messages-eyebrow">${t("messages.eyebrow")}</div>
            <div class="messages-number">${t("messages.new.title")}</div>
          </div>
        </div>
        <div class="messages-new-body">
          <div class="messages-field">
            <label class="messages-field-label" for="messages-to">${t("messages.new.to")}</label>
            <div class="messages-to-row">
              <lc-input id="messages-to" class="messages-input" type="tel" autocomplete="off" spellcheck="false" placeholder=${t("messages.new.numberPlaceholder")} aria-label=${t("messages.new.to")} .value=${messages.newTo.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => messages.setNewTo(event.detail.value)}></lc-input>
              <button class="messages-pick" type="button" @click=${() => this._pick()}>${t("messages.new.pick")}</button>
            </div>
            ${picked.length > 0 ? html`<div class="messages-picked">${t("messages.new.picked")} ${picked}</div>` : nothing}
          </div>
          ${this.renderChoices()}
          <div class="messages-error" ?hidden=${messages.error.value.length === 0}>${messages.error.value}</div>
        </div>
        <div class="messages-compose">
          <lc-input class="messages-input" type="text" autocomplete="off" spellcheck="false" placeholder=${t("messages.compose.placeholder")} aria-label=${t("messages.compose.label")} .value=${messages.newText.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => messages.setNewText(event.detail.value)} @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void this._send();
          }}></lc-input>
          <button class="messages-send" type="button" aria-label=${t("messages.compose.send")} title=${t("messages.compose.send")} @click=${() => void this._send()}><lc-icon name="os-send"></lc-icon></button>
        </div>
      </section>
    </div>`;
  }
}

View.register("messages-new", MessagesNew);
