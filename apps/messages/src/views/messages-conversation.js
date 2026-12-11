/**
 * @file One conversation: its bubbles in runs by speaker, one time under each run, a state under a
 * message of mine that is sending, failed (with Retry) or sent, and the composer that sends through
 * `messages.send`. On a wide window the list stays beside it; on a phone it is the one screen, with
 * Back. Leaving keeps the text as the conversation's draft.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import messages from "../controllers/messages.js";
import { formatNumber, formatTime, groupMessages, idFromParam, providerLabel } from "../lib/messages.js";

const ConversationProps = View.props({
  id: T.string({ defaultValue: "" }),
});

const ConversationBase = View.createClass("messages-conversation", {}, ConversationProps);

class MessagesConversation extends ConversationBase {
  _shownId = "";
  _lastCount = -1;

  firstUpdated() {
    this._enter();
  }

  updated() {
    if (this._shownId !== this.id) this._enter();
    this._scrollToEnd();
  }

  disconnected() {
    if (this._shownId.length > 0) messages.leave(this._shownId);
    this._shownId = "";
    return null;
  }

  _enter() {
    const previous = this._shownId;
    const id = idFromParam(this.id);
    if (previous.length > 0 && previous !== id) messages.leave(previous);
    this._shownId = id;
    this._lastCount = -1;
    messages.open(id);
  }

  _scrollToEnd() {
    const id = idFromParam(this.id);
    const count = messages.thread(id).length;
    if (this._shownId === id && count === this._lastCount) return;
    this._lastCount = count;
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      const scroller = this.$(".messages-bubbles");
      if (scroller instanceof HTMLElement) scroller.scrollTop = scroller.scrollHeight;
    });
  }

  commandItems() {
    return [
      { id: "new", icon: "os-plus", short: t("messages.command.new"), long: t("messages.command.new") },
      { id: "delete", icon: "trash-2", short: t("messages.command.delete"), long: t("messages.command.delete") },
    ];
  }

  /** @param {CustomEvent<{ id: string }>} event */
  _command(event) {
    if (event.detail.id === "new") navigate("/new");
    else if (event.detail.id === "delete") messages.sheet.value = "delete";
  }

  async _send() {
    await messages.send(idFromParam(this.id));
    this._scrollToEnd();
  }

  /** @param {string} text */
  async _retry(text) {
    await messages.sendText(idFromParam(this.id), text);
  }

  async _delete() {
    await messages.remove(idFromParam(this.id));
    navigate("/");
  }

  renderSheet() {
    if (messages.sheet.value !== "delete") return nothing;
    return html`<carlos-sheet ?open=${true} ?grip=${true} title=${t("messages.delete.title")} caption=${t("messages.delete.caption")} @close=${() => messages.sheet.value = ""}>
      <div slot="actions" class="messages-actions">
        <button type="button" class="messages-btn" @click=${() => messages.sheet.value = ""}>${t("messages.delete.cancel")}</button>
        <button type="button" class="messages-btn primary" @click=${() => this._delete()}>${t("messages.delete.confirm")}</button>
      </div>
    </carlos-sheet>`;
  }

  renderBubbles() {
    const id = idFromParam(this.id);
    const thread = messages.thread(id);
    if (thread.length === 0)
      return html`<lc-empty-state description=${t("messages.empty.noMessages")}></lc-empty-state>`;
    return groupMessages(thread).map((group) => key(group.messages[0]?.id ?? "", html`
      <div class=${"messages-group " + (group.mine ? "me" : "them")}>
        ${group.messages.map((entry) => key(entry.id, html`
          <div class="messages-line">
            <div class="messages-bubble">${entry.text}</div>
            ${entry.mine && entry.state === "failed"
              ? html`<button type="button" class="messages-retry" @click=${() => this._retry(entry.text)}>${t("messages.retry")}</button>`
              : nothing}
            ${entry.mine && entry.state === "sending" ? html`<span class="messages-state">${t("messages.state.sending")}</span>` : nothing}
          </div>`))}
        <div class="messages-group-time">${formatTime(group.at)}</div>
      </div>`));
  }

  render() {
    const id = idFromParam(this.id);
    const entry = messages.conversationFor(id);
    const name = entry === null ? "" : messages.nameOf(entry);
    const provider = entry === null ? "" : providerLabel(entry.provider);
    return html`<div class="messages-app wide">
      <div class="messages-sidebar-embed"><messages-list></messages-list></div>
      <section class="messages-conversation">
        <div class="messages-conv-head">
          <button class="messages-back" type="button" aria-label=${t("messages.back")} title=${t("messages.back")} @click=${() => navigate("/")}><lc-icon name="os-left"></lc-icon></button>
          <div class="messages-conv-title">
            <div class="messages-eyebrow">${provider}</div>
            <div class="messages-number">${formatNumber(name)}</div>
          </div>
        </div>
        <div class="messages-bubbles">
          ${this.renderBubbles()}
        </div>
        <div class="messages-error" ?hidden=${messages.error.value.length === 0}>${messages.error.value}</div>
        <div class="messages-compose">
          <lc-input class="messages-input" type="text" autocomplete="off" spellcheck="false" placeholder=${t("messages.compose.placeholder")} aria-label=${t("messages.compose.label")} .value=${messages.draft.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => messages.setDraft(event.detail.value)} @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void this._send();
          }}></lc-input>
          <button class="messages-send" type="button" aria-label=${t("messages.compose.send")} title=${t("messages.compose.send")} @click=${() => void this._send()}><lc-icon name="os-send"></lc-icon></button>
        </div>
        <carlos-command-bar .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this._command(event)}></carlos-command-bar>
        ${this.renderSheet()}
      </section>
    </div>`;
  }
}

View.register("messages-conversation", MessagesConversation);
