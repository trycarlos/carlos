/**
 * @file One chat: its messages in runs, older ones as the person scrolls up, and the composer. What
 * is inside a bubble is its kind's (`src/kinds/`). A photo seen whole is an address of its own over
 * the same view, so Back closes it and the conversation stays where it was.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { navigate } from "@lightstart/app/web";
import { t } from "@lightstart/i18n";
import chats from "../controllers/chats.js";
import media from "../controllers/media.js";
import messages from "../controllers/messages.js";
import people from "../controllers/people.js";
import whatsapp from "../controllers/whatsapp.js";
import { onScreen } from "../attach/on-screen.js";
import { kindOf } from "../kinds/index.js";
import { chatIn, chatPath } from "../lib/places.js";
import { clock, colorOf, placed } from "../lib/thread.js";

/** @import { Message } from "../models/message.js" */

class ChatsConversation extends View.props({ id: T.string({ defaultValue: "" }), photo: T.string({ defaultValue: "" }) }) {
  _shown = "";
  _seen = "";
  _came = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  _saving = undefined;
  draft = signal("");
  loading = signal(false);

  _photos = onScreen(this, "photo", (id) => void media.preview(id).catch((error) => console.warn("[chats] a photo has no small copy", error)));
  _picture = onScreen(this, "picture", (id) => void media.picture(id).catch((error) => console.warn("[chats] a chat's picture was not fetched", error)));

  connected() {
    this.$own(() => {
      this._photos.stop();
      this._picture.stop();
      media.clear();
    });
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
    this._photos.look();
    this._picture.look();
    this._look();
    chats.seen(this._chat).catch((error) => console.warn("[chats] a chat was not marked as read", error));
  }

  _look() {
    if (this.photo.length === 0) this._came = true;
    if (this.photo === this._seen) return;
    this._seen = this.photo;
    if (this.photo.length > 0) void media.need(decodeURIComponent(this.photo));
  }

  get _chat() {
    return chatIn(this.id);
  }

  _enter() {
    const id = this._chat;
    if (id === this._shown) return;
    this._shown = id;
    this._draftOf(id);
    media.clear();
    chats.open(id);
    messages.open(id).catch((error) => console.warn("[chats] a chat was not brought up to date", error));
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
      else if (await messages.older(this._chat)) chats.more();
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
    void messages.send(this._chat, event.detail.value);
  }

  /** @param {Message} row @param {boolean} timed */
  _time(row, timed) {
    if (!timed && row.state !== "failed" && !row.edited) return "";
    return row.edited ? `${t("chats.edited")} ${clock(row.at)}` : clock(row.at);
  }

  _whole() {
    const id = decodeURIComponent(this.photo);
    const { state, src } = media.of(id);
    const row = chats.thread.value.find((one) => one.id === id);
    return html`<lc-image-viewer ?open=${id.length > 0} src=${src} preview=${row?.preview ?? ""} .state=${state} label=${t("chats.kind.image")} @viewer-close=${() => this._leave()} @viewer-retry=${() => void media.need(id)}></lc-image-viewer>`;
  }

  _leave() {
    if (this._came) history.back();
    else navigate(chatPath(this._chat));
  }

  /** @param {Message} row @param {boolean} timed @param {"single" | "first" | "middle" | "last"} position @param {boolean} group */
  _bubble(row, timed, position, group) {
    const kind = kindOf(row);
    return html`<lc-message class=${row.revoked ? "chats-deleted" : ""} ?mine=${row.mine} position=${position} text=${kind.text(row)} time=${this._time(row, timed)} state=${timed || row.state === "failed" ? row.state : ""} author=${group && !row.mine ? people.nameOf(row.author) : ""} authorColor=${colorOf(row.author)} @message-retry=${() => void messages.retry(row.id)}>
      ${kind.draw(row)}
      ${Object.keys(row.reactions).length > 0 ? html`<span slot="reactions">${[...new Set(Object.values(/** @type {Record<string, string>} */ (row.reactions)))].join(" ")}</span>` : nothing}
    </lc-message>`;
  }

  render() {
    void whatsapp.visible.value;
    void whatsapp.status.value;
    void media.opened.value;
    const its = chats.its.value;
    return html`<main class="chats-screen">
      <header class="chats-head">
        <button type="button" class="chats-icon chats-back" aria-label=${t("chats.back")} @click=${() => navigate("/")}><lc-icon name="arrow-left"></lc-icon></button>
        <lc-avatar size="sm" data-picture=${this._chat} name=${its?.name ?? ""} seed=${this._chat} src=${its?.picture ?? ""}></lc-avatar>
        <h1>${its?.name ?? ""}</h1>
      </header>
      <lc-message-list class="chats-thread" .loading=${this.loading.value} @load-older=${() => void this._older()}>
        ${placed([...chats.thread.value].reverse()).flatMap(({ row, position, timed, day }) => [
          ...day.length > 0 ? [key(`day:${day}`, html`<div class="chats-day">${day}</div>`)] : [],
          key(row.id, this._bubble(row, timed, position, its?.group === true)),
        ])}
      </lc-message-list>
      <lc-composer label=${t("chats.message")} placeholder=${t("chats.message")} .value=${this.draft.value} @composer-input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._write(event.detail.value)} @composer-send=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._send(event)}></lc-composer>
      ${this._whole()}
    </main>`;
  }
}

View.register("chats-conversation", ChatsConversation);
