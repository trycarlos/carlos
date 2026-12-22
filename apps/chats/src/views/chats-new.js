/** @file Starting a chat: those spoken with last, then everyone saved, and a search over both. */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { computed, signal } from "@lightstart/light/signals";
import { navigate } from "@lightstart/app/web";
import { t } from "@lightstart/i18n";
import chats from "../controllers/chats.js";
import people from "../controllers/people.js";
import { onScreen } from "../attach/on-screen.js";
import { offered } from "../lib/people.js";
import { chatPath } from "../lib/places.js";

/** @import { Person } from "../lib/people.js" */

const SHOWN = 60;

class ChatsNew extends View {
  query = signal("");
  shown = signal(SHOWN);
  opening = signal("");
  failed = signal(false);
  found = computed(() => offered(chats.newest.value, people.saved.value, this.query.value));

  _end = onScreen(this, "end", () => { this.shown.value += SHOWN; });

  connected() {
    this.$own(() => this._end.stop());
    people.refresh().catch((error) => console.warn("[chats] the people saved were not brought up to date", error));
    return null;
  }

  firstUpdated() {
    this._end.look();
  }

  updated() {
    this._end.look();
  }

  /** @param {string} text */
  _search(text) {
    this.query.value = text;
    this.shown.value = SHOWN;
  }

  /** @param {string} id */
  async _open(id) {
    if (this.opening.value.length > 0) return;
    this.opening.value = id;
    this.failed.value = false;
    try {
      navigate(chatPath(await chats.talkTo(id)));
    } catch (error) {
      console.warn("[chats] a chat was not opened", error);
      this.failed.value = true;
    } finally {
      this.opening.value = "";
    }
  }

  /** @param {Person} one */
  _row(one) {
    return key(one.id, html`<lc-conversation-row name=${one.name} seed=${one.id} src=${one.picture} last=${this.opening.value === one.id ? t("chats.new.opening") : one.number.length > 0 ? `+${one.number}` : ""} @select=${() => void this._open(one.id)}></lc-conversation-row>`);
  }

  render() {
    const { recent, others } = this.found.value;
    const searching = this.query.value.trim().length > 0;
    const shown = others.slice(0, this.shown.value);
    return html`<main class="chats-screen">
      <header class="chats-head">
        <button type="button" class="chats-icon chats-back" aria-label=${t("chats.back")} @click=${() => navigate("/")}><lc-icon name="arrow-left"></lc-icon></button>
        <h1>${t("chats.new.title")}</h1>
      </header>
      <lc-input class="chats-search" type="search" ariaLabel=${t("chats.new.search")} placeholder=${t("chats.new.search")} .value=${this.query.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._search(event.detail.value)}></lc-input>
      ${this.failed.value ? html`<p class="chats-failed" role="alert">${t("chats.new.failed")}</p>` : nothing}
      <div class="chats-rows">
        ${recent.length > 0 && !searching ? html`<h2>${t("chats.new.recent")}</h2>` : nothing}
        ${recent.map((one) => this._row(one))}
        ${others.length > 0 && !searching ? html`<h2>${t("chats.new.saved")}</h2>` : nothing}
        ${shown.map((one) => this._row(one))}
        ${others.length > shown.length ? key(`end:${shown.length}`, html`<div data-end=${shown.length}></div>`) : nothing}
        ${searching && recent.length + others.length === 0 ? html`<lc-empty-state description=${t("chats.new.nobody")}></lc-empty-state>` : nothing}
      </div>
    </main>`;
  }
}

View.register("chats-new", ChatsNew);
