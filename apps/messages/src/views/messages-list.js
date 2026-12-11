/**
 * @file Messages' list: every conversation newest first, with its avatar, the provider's mark, the
 * last line, the time and the unread count; New message and Delete are the command bar's. A tap
 * opens the conversation.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { navigate } from "@lightstart/app/web";
import messages from "../controllers/messages.js";
import { avatarChar, avatarColour, conversationRoute, formatTime, providerLabel } from "../lib/messages.js";

class MessagesList extends View {
  commandItems() {
    return [
      { id: "new", icon: "os-plus", short: t("messages.command.new"), long: t("messages.command.new") },
    ];
  }

  /** @param {CustomEvent<{ id: string }>} event */
  _command(event) {
    if (event.detail.id === "new") navigate("/new");
    else if (event.detail.id === "delete") messages.sheet.value = "delete";
  }

  /** @param {string} id */
  _open(id) {
    navigate(conversationRoute(id));
  }

  render() {
    const rows = messages.conversations.value;
    return html`<div class="messages-app">
      <div class="messages-head">
        <div class="messages-eyebrow">${t("messages.eyebrow")}</div>
        <div class="messages-headrow">
          <div class="messages-title">${t("messages.title")}</div>
          <button class="messages-newbtn" type="button" aria-label=${t("messages.command.new")} title=${t("messages.command.new")} @click=${() => navigate("/new")}><lc-icon name="os-plus"></lc-icon></button>
        </div>
      </div>
      <div class="messages-scroll">
        ${rows.length === 0
          ? html`<lc-empty-state description=${t("messages.empty.noConversations")}></lc-empty-state>`
          : rows.map((entry) => {
              const name = messages.nameOf(entry);
              return key(entry.id, html`<button type="button" class="messages-thread" data-id=${entry.id} @click=${() => this._open(entry.id)}>
                <span class="messages-avatar" style=${"background:" + avatarColour(name)}>${avatarChar(name)}</span>
                <span class="messages-thread-main">
                  <span class="messages-thread-top">
                    <span class="messages-thread-name">${name}</span>
                    <span class=${"messages-thread-time" + (entry.unread > 0 ? " unread" : "")}>${formatTime(entry.at)}</span>
                  </span>
                  <span class="messages-thread-bottom">
                    <span class="messages-provider">${providerLabel(entry.provider)}</span>
                    <span class="messages-thread-last">${entry.last}</span>
                    ${entry.unread > 0 ? html`<span class="messages-unread">${entry.unread}</span>` : nothing}
                  </span>
                </span>
              </button>`);
            })}
      </div>
      <carlos-command-bar .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this._command(event)}></carlos-command-bar>
    </div>`;
  }
}

View.register("messages-list", MessagesList);
