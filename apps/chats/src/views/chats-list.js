/** @file The chats, pinned first and then the newest; the code to link the account while there is none. */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { navigate } from "@lightstart/app/web";
import { t } from "@lightstart/i18n";
import chats from "../controllers/chats.js";
import sync from "../controllers/sync.js";
import { when } from "../lib/thread.js";
import { lineOf } from "../lib/words.js";

class ChatsList extends View {
  render() {
    const status = sync.status.value;
    if (status === "link") return html`<chats-link></chats-link>`;
    const rows = chats.rows.value;
    return html`<main class="chats-screen">
      <header class="chats-head"><h1>${t("chats.title")}</h1><span class="chats-status" role="status">${t(`chats.status.${status}`)}</span></header>
      <div class="chats-rows">
        ${rows.length === 0
          ? status === "ready" ? html`<lc-empty-state description=${t("chats.empty")}></lc-empty-state>` : nothing
          : rows.map((row) => key(row.id, html`<lc-conversation-row name=${row.name} seed=${row.id} src=${row.picture} last=${row.draft.trim().length > 0 ? `${t("chats.draft")} ${row.draft}` : lineOf(row.last, row.lastKind)} time=${when(row.at)} .unread=${row.unread} ?muted=${row.muted} ?pinned=${row.pinned} @select=${() => navigate(`/chat/${encodeURIComponent(row.id)}`)}></lc-conversation-row>`))}
      </div>
    </main>`;
  }
}

View.register("chats-list", ChatsList);
