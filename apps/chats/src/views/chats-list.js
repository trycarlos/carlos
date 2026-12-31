/** @file The chats, pinned first and then the newest, all of them or only people or groups; the code to link the account while there is none. */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { navigate } from "@lightstart/app/web";
import { t } from "@lightstart/i18n";
import chats, { TABS } from "../controllers/chats.js";
import media from "../controllers/media.js";
import people from "../controllers/people.js";
import whatsapp from "../controllers/whatsapp.js";
import { onScreen } from "../attach/on-screen.js";
import { chatPath } from "../lib/places.js";
import { when } from "../lib/thread.js";
import { lastOf } from "../lib/words.js";

class ChatsList extends View {
  _pictures = onScreen(this, "picture", (id) => void media.picture(id).catch((error) => console.warn("[chats] a chat's picture was not fetched", error)));

  connected() {
    this.$own(() => this._pictures.stop());
    return null;
  }

  firstUpdated() {
    this._pictures.look();
  }

  updated() {
    this._pictures.look();
  }

  /** Another tab starts at its top. @param {string} tab */
  _pick(tab) {
    chats.pick(tab);
    this.querySelector(".chats-rows")?.scrollTo(0, 0);
  }

  render() {
    const status = whatsapp.status.value;
    if (status === "link") return html`<chats-link></chats-link>`;
    if (status === "unavailable") return html`<main class="chats-screen">
      <header class="chats-head"><h1 class="chats-name">${t("chats.title")}</h1></header>
      <lc-empty-state role="status" title=${t("chats.unavailable.title")} description=${t("chats.unavailable.text")}></lc-empty-state>
    </main>`;
    const tab = chats.tab.value;
    const rows = chats.listed.value;
    return html`<main class="chats-screen">
      <header class="chats-head">
        <h1 class="chats-name">${t("chats.title")}</h1>
        <span class="chats-status" role="status">${t(`chats.status.${status}`)}</span>
        <button type="button" class="chats-icon" aria-label=${t("chats.new.title")} @click=${() => navigate("/new")}><lc-icon name="plus"></lc-icon></button>
      </header>
      <lc-segmented class="chats-tabs" .options=${TABS.map((value) => ({ value, label: t(`chats.tabs.${value}`) }))} value=${tab} aria-label=${t("chats.tabs.label")}
        @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._pick(event.detail.value)}></lc-segmented>
      <div class="chats-rows">
        ${rows.length === 0
          ? status === "ready" ? html`<lc-empty-state description=${t(`chats.empty.${tab}`)}></lc-empty-state>` : nothing
          : rows.map((row) => key(row.id, html`<lc-conversation-row data-picture=${row.id} name=${row.name} seed=${row.id} src=${row.picture} last=${lastOf(row, (id) => people.shortOf(id))} time=${when(row.at)} .unread=${row.unread} ?muted=${row.muted} ?pinned=${row.pinned} @select=${() => navigate(chatPath(row.id))}></lc-conversation-row>`))}
      </div>
    </main>`;
  }
}

View.register("chats-list", ChatsList);
