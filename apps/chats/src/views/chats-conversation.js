/** @file One chat: its messages in runs, older ones as the person scrolls up, and the composer. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { navigate } from "@lightstart/app/web";
import { t } from "@lightstart/i18n";
import chats from "../controllers/chats.js";
import sync from "../controllers/sync.js";
import { clock, colorOf, placed } from "../lib/thread.js";
import { lineOf } from "../lib/words.js";

/** @import { Message } from "../models/message.js" */

class ChatsConversation extends View.props({ id: T.string({ defaultValue: "" }) }) {
  _shown = "";
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  _saving = undefined;
  draft = signal("");
  loading = signal(false);

  /** @type {IntersectionObserver | null} */
  _photos = null;

  connected() {
    this._photos = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries)
        if (isIntersecting && target instanceof HTMLElement) {
          this._photos?.unobserve(target);
          sync.preview(target.dataset.photo ?? "").catch((error) => console.warn("[chats] a photo has no small copy", error));
        }
    });
    this.$own(() => this._photos?.disconnect());
    return null;
  }

  firstUpdated() {
    this._settled();
  }

  updated() {
    this._settled();
  }

  _settled() {
    this._enter();
    for (const one of this.querySelectorAll("[data-photo]")) this._photos?.observe(one);
    sync.seen(this._chat).catch((error) => console.warn("[chats] a chat was not marked as read", error));
  }

  get _chat() {
    return decodeURIComponent(this.id);
  }

  _enter() {
    const id = this._chat;
    if (id === this._shown) return;
    this._shown = id;
    this._draftOf(id);
    chats.open(id);
    sync.open(id).catch((error) => console.warn("[chats] a chat was not brought up to date", error));
  }

  /** @param {string} id */
  async _draftOf(id) {
    this.draft.value = "";
    const draft = await chats.draftOf(id);
    if (this._shown === id) this.draft.value = draft;
  }

  /** @param {string} text */
  _write(text) {
    this.draft.value = text;
    const id = this._chat;
    clearTimeout(this._saving);
    this._saving = setTimeout(() => void chats.keepDraft(id, text), 400);
  }

  async _older() {
    if (this.loading.value) return;
    this.loading.value = true;
    try {
      if (chats.thread.value.length >= chats.shown.value) chats.more();
      else if (await sync.older(this._chat)) chats.more();
    } catch (error) {
      console.warn("[chats] older messages were not loaded", error);
    } finally {
      this.loading.value = false;
    }
  }

  /** @param {CustomEvent<{ value: string }>} event */
  _send(event) {
    this.draft.value = "";
    clearTimeout(this._saving);
    void chats.keepDraft(this._chat, "");
    void sync.send(this._chat, event.detail.value);
  }

  /** @param {Message} row */
  _text(row) {
    if (row.revoked) return t("chats.deleted");
    return row.kind === "image" ? row.text : lineOf(row.text, row.kind);
  }

  /** @param {Message} row @param {boolean} timed */
  _time(row, timed) {
    if (!timed && row.state !== "failed" && !row.edited) return "";
    return row.edited ? `${t("chats.edited")} ${clock(row.at)}` : clock(row.at);
  }

  render() {
    void sync.visible.value;
    void sync.status.value;
    const its = chats.rows.value.find((row) => row.id === this._chat);
    const names = chats.names.value;
    return html`<main class="chats-screen">
      <header class="chats-head">
        <button type="button" class="chats-back" aria-label=${t("chats.back")} @click=${() => navigate("/")}><lc-icon name="arrow-left"></lc-icon></button>
        <lc-avatar size="sm" name=${its?.name ?? ""} seed=${this._chat} src=${its?.picture ?? ""}></lc-avatar>
        <h1>${its?.name ?? ""}</h1>
      </header>
      <lc-message-list class="chats-thread" .loading=${this.loading.value} @load-older=${() => void this._older()}>
        ${placed([...chats.thread.value].reverse()).flatMap(({ row, position, timed, day }) => [
          ...day.length > 0 ? [key(`day:${day}`, html`<div class="chats-day">${day}</div>`)] : [],
          key(row.id, html`<lc-message class=${row.revoked ? "chats-deleted" : ""} ?mine=${row.mine} position=${position} text=${this._text(row)} data-photo=${row.kind === "image" && !row.revoked && row.preview.length === 0 ? row.id : nothing} time=${this._time(row, timed)} state=${timed || row.state === "failed" ? row.state : ""} author=${its?.group && !row.mine ? names.get(row.author) ?? "" : ""} authorColor=${colorOf(row.author)} @message-retry=${() => void sync.retry(row.id)}>
            ${row.kind === "image" && !row.revoked ? html`<div slot="media" class="chats-photo" style=${`aspect-ratio: ${1 / row.ratio}`}>${row.preview.length > 0 ? html`<img src=${row.preview} alt=${t("chats.kind.image")}>` : nothing}</div>` : nothing}
            ${Object.keys(row.reactions).length > 0 ? html`<span slot="reactions">${[...new Set(Object.values(/** @type {Record<string, string>} */ (row.reactions)))].join(" ")}</span>` : nothing}
          </lc-message>`),
        ])}
      </lc-message-list>
      <lc-composer label=${t("chats.message")} placeholder=${t("chats.message")} .value=${this.draft.value} @composer-input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._write(event.detail.value)} @composer-send=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._send(event)}></lc-composer>
    </main>`;
  }
}

View.register("chats-conversation", ChatsConversation);
