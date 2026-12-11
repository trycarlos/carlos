/**
 * @file Messages: the conversations and the contacts that name them, models of the `device` store
 * followed with `liveRows`; a conversation's messages, a keyed resource read again after a send;
 * the list read again every 15 seconds while the app is open. The rest is what the app shows.
 */
import { Controller } from "@lightstart/light/controller/class";
import { keyedResource } from "@lightstart/light/controller/resource";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import windows from "./windows.js";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";
import contact from "../models/contact.js";
import conversation from "../models/conversation.js";

/** @import { Contact, Conversation, Message } from "../../../contract.ts" */

const POLL = 15000;

/**
 * A key's text, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
const label = (key, fallback) => {
  const value = t(key);
  return value === key ? fallback : value;
};

class Messages extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<"list" | "conversation" | "new">} */
  view = signal(/** @type {"list" | "conversation" | "new"} */ ("list"));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  currentNumber = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  search = signal("");
  searchOpen = signal(false);
  available = signal(true);
  /** @type {import("@lightstart/light/model/binder").LiveRows<Conversation>} */
  conversations = /** @type {import("@lightstart/light/model/binder").LiveRows<Conversation>} */ (/** @type {unknown} */ (liveRows(this, conversation, () => ({ order: [{ field: "at", direction: "desc" }] }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<Contact>} */
  contacts = /** @type {import("@lightstart/light/model/binder").LiveRows<Contact>} */ (/** @type {unknown} */ (liveRows(this, contact, () => ({ order: "created" }))));
  thread = keyedResource((number) => act("messages.read", { number }), { name: "messages.thread", ready: false });
  /** The open conversation's messages. @type {import("@lightstart/light/signals").Computed<Message[]>} */
  messages = computed(() => (this.currentNumber.value.length === 0 ? [] : this.thread.get(this.currentNumber.value).value.value ?? []));
  draft = signal("");
  newTo = signal("");
  newDraft = signal("");
  convError = signal("");
  newError = signal("");
  listError = signal("");
  /** @type {ReturnType<typeof setInterval> | null} */
  timer = null;
  wasFocused = false;

  constructor() {
    super("messages");
  }

  connected() {
    this.$own(windows.onBack("messages", () => this.back()));
    this.$own(windows.onHome("messages", () => this.home()));
    const applied = effect(() => {
      const open = windows.list.value.some((win) => win.id === "messages");
      const focused = open && windows.focused.value === "messages";
      if (!focused) {
        this.wasFocused = false;
        return;
      }
      if (this.wasFocused) return;
      this.wasFocused = true;
      void this.loadContacts();
    });
    this.$own(() => applied.dispose());
    return null;
  }

  /** The contacts are the backend's rows, followed live: there is nothing to load. @returns {Promise<void>} */
  async loadContacts() {}

  show() {
    this.startPolling();
    void this.refresh();
  }

  home() {
    this.close();
    this.show();
  }

  close() {
    this.stopPolling();
    this.view.value = "list";
    this.currentNumber.value = "";
    this.search.value = "";
    this.searchOpen.value = false;
    this.draft.value = "";
    this.newTo.value = "";
    this.newDraft.value = "";
    this.convError.value = "";
    this.newError.value = "";
    this.listError.value = "";
    this.available.value = true;
    this.wasFocused = false;
  }

  /** @returns {Promise<void>} */
  async refresh() {
    try {
      const present = await backend().call.messagesAvailable();
      this.available.value = present === true;
      await act("messages.sync", null);
      this.listError.value = "";
      if (this.view.value === "conversation" && this.currentNumber.value.length > 0) await this.loadConversation();
    } catch {
      this.listError.value = label("messages.errors.list", "Could not read messages");
    }
  }

  startPolling() {
    this.stopPolling();
    this.timer = setInterval(() => {
      void this.refresh();
    }, POLL);
  }

  stopPolling() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** @param {string} number @returns {Promise<void>} */
  async openConversation(number) {
    this.currentNumber.value = number;
    this.view.value = "conversation";
    this.draft.value = "";
    this.convError.value = "";
    await this.loadConversation();
  }

  /** @returns {Promise<void>} */
  async loadConversation() {
    const number = this.currentNumber.value;
    if (number.length === 0) return;
    try {
      await this.thread.get(number).refresh();
    } catch {
      this.convError.value = label("messages.errors.conversation", "Could not read this conversation");
    }
  }

  openNew() {
    this.view.value = "new";
    this.currentNumber.value = "";
    this.newTo.value = "";
    this.newDraft.value = "";
    this.newError.value = "";
  }

  openSearch() {
    this.search.value = "";
    this.searchOpen.value = true;
  }

  closeSearch() {
    this.search.value = "";
    this.searchOpen.value = false;
  }

  /** @param {string} value */
  setSearch(value) {
    this.search.value = value;
  }

  /** @returns {Promise<void>} */
  async sendCurrent() {
    const number = this.currentNumber.value;
    if (number.length === 0) return;
    const text = this.draft.value;
    try {
      const result = await act("messages.send", { number, text });
      if (result !== null && result.ok === true) {
        this.draft.value = "";
        this.convError.value = "";
        await this.loadConversation();
      } else
        this.convError.value = result !== null && typeof result.error === "string" && result.error.length > 0 ? result.error : label("messages.errors.send", "Could not send");

    } catch {
      this.convError.value = label("messages.errors.send", "Could not send");
    }
  }

  /** @returns {Promise<void>} */
  async sendNew() {
    const number = this.newTo.value.trim();
    const text = this.newDraft.value;
    try {
      const result = await act("messages.send", { number, text });
      if (result !== null && result.ok === true) {
        this.newTo.value = "";
        this.newDraft.value = "";
        this.newError.value = "";
        await this.openConversation(number);
      } else
        this.newError.value = result !== null && typeof result.error === "string" && result.error.length > 0 ? result.error : label("messages.errors.send", "Could not send");

    } catch {
      this.newError.value = label("messages.errors.send", "Could not send");
    }
  }

  back() {
    if (!windows.list.value.some((win) => win.id === "messages")) return false;
    if (this.view.value !== "list") {
      this.view.value = "list";
      return true;
    }
    if (this.searchOpen.value) {
      this.closeSearch();
      return true;
    }
    return false;
  }

  /**
   * Sends a message to a number for another app's sheet; true when it sent.
   * @param {string} number
   * @param {string} text
   * @returns {Promise<boolean>}
   */
  async sendTo(number, text) {
    const clean = String(number).trim();
    if (clean.length === 0) return false;
    try {
      const result = await act("messages.send", { number: clean, text });
      return result !== null && result.ok === true;
    } catch {
      return false;
    }
  }

  /** The Phone's Text row: the app comes forward on that number's conversation. @param {string} number */
  openNumber(number) {
    windows.open("messages");
    if (typeof number === "string" && number.length > 0) void this.openConversation(number);
  }
}

export default new Messages();
