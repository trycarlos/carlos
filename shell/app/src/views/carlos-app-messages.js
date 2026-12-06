import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import messages from "../controllers/messages.js";
import { avatarChar, avatarColour, filterConversations, formatTime, nameFor } from "../lib/messages.js";

/** @import { Conversation, Message } from "../../../contract.ts" */

class MessagesApp extends View {
  _lastConversation = "";
  _lastCount = -1;
  _searchOpen = false;

  /** @param {Conversation} entry */
  thread(entry) {
    const who = nameFor(messages.contacts.value, entry.number);
    return html`
      <lc-list-row label=${who} hint=${entry.last} @select=${() => void messages.openConversation(entry.number)}>
        <span slot="leading" class="messages-avatar" style=${"background:" + avatarColour(who)}>${avatarChar(who)}</span>
        <div slot="trailing" class="messages-thread-meta">
          <span class="messages-time">${formatTime(entry.at)}</span>
          ${entry.unread > 0 ? html`<span class="messages-unread">${entry.unread}</span>` : nothing}
        </div>
      </lc-list-row>
    `;
  }

  /** @param {Conversation} entry */
  suggestion(entry) {
    const who = nameFor(messages.contacts.value, entry.number);
    return html`
      <lc-list-row label=${who} hint=${t("messages.suggestion.hint")} @select=${() => {
        messages.newTo.value = entry.number;
        /** @type {HTMLInputElement | null} */ (this.$(".messages-new-input input"))?.focus();
      }}>
        <span slot="leading" class="messages-avatar" style=${"background:" + avatarColour(who)}>${avatarChar(who)}</span>
      </lc-list-row>
    `;
  }

  /** @param {Message} message @param {Message | undefined} next */
  bubble(message, next) {
    const time = next === undefined || next.mine !== message.mine;
    return key(message.id + (time ? ":time" : ""), html`
      <div class=${"messages-bubble " + (message.mine ? "me" : "them")}>${message.text}</div>
      ${time ? html`<div class=${"messages-msgtime " + (message.mine ? "end" : "start")}>${formatTime(message.at)}</div>` : nothing}
    `);
  }

  threads() {
    if (messages.listError.value.length > 0)
      return html`<lc-empty-state description=${messages.listError.value}></lc-empty-state>`;

    if (!messages.available.value)
      return html`<lc-empty-state description=${t("messages.empty.noModem")}></lc-empty-state>`;

    const shown = filterConversations(messages.conversations.value, messages.search.value, messages.contacts.value);
    if (shown.length === 0)
      return html`<lc-empty-state description=${messages.search.value.trim().length > 0 ? t("messages.empty.noMatch") : t("messages.empty.noMessages")}></lc-empty-state>`;

    return shown.map((entry) => key(entry.number, this.thread(entry)));
  }

  conversation() {
    return html`
      <section class="messages-conversation">
        <div class="messages-conv-head">
          <div class="messages-eyebrow">${t("messages.eyebrow")}</div>
          <div class="messages-number">${nameFor(messages.contacts.value, messages.currentNumber.value)}</div>
        </div>
        <div class="messages-bubbles">
          ${messages.messages.value.length === 0
            ? html`<lc-empty-state description=${t("messages.empty.noMessages")}></lc-empty-state>`
            : messages.messages.value.map((message, index) => this.bubble(message, messages.messages.value[index + 1]))}
        </div>
        <div class="messages-error" ?hidden=${messages.convError.value.length === 0}>${messages.convError.value}</div>
        <div class="messages-compose">
          <lc-input class="messages-input" type="text" autocomplete="off" spellcheck="false" placeholder=${t("messages.compose.messagePlaceholder")} aria-label=${t("messages.compose.messageLabel")} .value=${messages.draft.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => {
            messages.draft.value = event.detail.value;
          }} @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void messages.sendCurrent();
          }}></lc-input>
          <button class="messages-send" type="button" aria-label=${t("messages.compose.send")} title=${t("messages.compose.send")} @click=${() => void messages.sendCurrent()}><lc-icon name="os-send"></lc-icon></button>
        </div>
      </section>
    `;
  }

  newMessage() {
    const suggestions = messages.conversations.value.slice(0, 5);
    return html`
      <section class="messages-new">
        <div class="messages-conv-head">
          <div class="messages-eyebrow">${t("messages.eyebrow")}</div>
          <div class="messages-new-title">${t("messages.new.title")}</div>
        </div>
        <div class="messages-to">
          <lc-input class="messages-to-input" type="text" autocomplete="off" spellcheck="false" placeholder=${t("messages.new.numberPlaceholder")} aria-label=${t("messages.new.toLabel")} .value=${messages.newTo.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => {
            messages.newTo.value = event.detail.value;
          }} @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            /** @type {HTMLInputElement | null} */ (this.$(".messages-new-input input"))?.focus();
          }}></lc-input>
        </div>
        <div class="messages-suggestions">
          ${suggestions.length === 0 ? nothing : html`
            <div class="messages-eyebrow messages-suggestions-label">${t("messages.new.suggestions")}</div>
            ${suggestions.map((entry) => key(entry.number, this.suggestion(entry)))}
          `}
        </div>
        <div class="messages-new-space"></div>
        <div class="messages-error" ?hidden=${messages.newError.value.length === 0}>${messages.newError.value}</div>
        <div class="messages-compose">
          <lc-input class="messages-new-input" type="text" autocomplete="off" spellcheck="false" placeholder=${t("messages.compose.messagePlaceholder")} aria-label=${t("messages.compose.messageLabel")} .value=${messages.newDraft.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => {
            messages.newDraft.value = event.detail.value;
          }} @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void messages.sendNew();
          }}></lc-input>
          <button class="messages-send" type="button" aria-label=${t("messages.compose.send")} title=${t("messages.compose.send")} @click=${() => void messages.sendNew()}><lc-icon name="os-send"></lc-icon></button>
        </div>
      </section>
    `;
  }

  commandItems() {
    return [
      { id: "new-message", icon: "os-plus", short: t("messages.command.newMessage"), long: t("messages.command.newMessage") },
      { id: "search", icon: "os-search", short: t("messages.command.search"), long: t("messages.command.search") },
    ];
  }

  /** @param {CustomEvent<{ id: string }>} event */
  command(event) {
    if (event.detail.id === "new-message") messages.openNew();
    else if (event.detail.id === "search") messages.openSearch();
  }

  connected() {
    messages.show();
    return null;
  }

  disconnected() {
    messages.close();
    return null;
  }

  updated() {
    const open = messages.searchOpen.value;
    if (open && !this._searchOpen)
      /** @type {HTMLInputElement | null} */ (this.$(".messages-search-input"))?.focus();

    this._searchOpen = open;
    const number = messages.currentNumber.value;
    const count = messages.messages.value.length;
    if (number !== this._lastConversation || count !== this._lastCount) {
      this._lastConversation = number;
      this._lastCount = count;
      const bubbles = this.$(".messages-bubbles");
      if (bubbles !== null) bubbles.scrollTop = bubbles.scrollHeight;
    }
  }

  render() {
    const view = messages.view.value;
    return html`
      <div class="messages-app" data-view=${view}>
        <div class="messages-sidebar">
          <div class="messages-head">
            <div class="messages-eyebrow">${t("messages.eyebrow")}</div>
            <div class="messages-headrow">
              <div class="messages-pivot">${t("messages.conversations")}</div>
              <button class="messages-newbtn" type="button" aria-label=${t("messages.buttons.newMessage")} title=${t("messages.buttons.newMessage")} @click=${() => messages.openNew()}><lc-icon name="os-plus"></lc-icon></button>
            </div>
          </div>
          <div class="messages-search" ?hidden=${!messages.searchOpen.value}>
            <lc-icon name="os-search"></lc-icon>
            <input class="messages-search-input" type="text" spellcheck="false" autocomplete="off" placeholder=${t("messages.search.placeholder")} aria-label=${t("messages.search.label")} .value=${messages.search.value} @input=${(/** @type {Event} */ event) => messages.setSearch(/** @type {HTMLInputElement} */ (event.target).value)}>
            <button class="messages-search-close" type="button" aria-label=${t("messages.search.close")} title=${t("messages.search.close")} @click=${() => messages.closeSearch()}><lc-icon name="os-x"></lc-icon></button>
          </div>
          <div class="messages-threads" data-cascade="">${this.threads()}</div>
          <carlos-command-bar .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.command(event)}></carlos-command-bar>
        </div>
        <div class="messages-content">
          ${this.conversation()}
          ${this.newMessage()}
          <div class="messages-placeholder">${t("messages.empty.select")}</div>
        </div>
      </div>
    `;
  }
}

View.register("carlos-app-messages", MessagesApp);
