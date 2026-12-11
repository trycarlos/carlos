/**
 * @file Messages: the conversations and the messages, models of the `device` store followed with
 * `liveRows`; the people and records that name a conversation from its handle; and the actions the
 * list, a conversation and New message take. Sending, marking read, keeping a draft and deleting go
 * through the host API (`messages.send`, `messages.markRead`, `messages.draft`,
 * `messages.remove`), and New message asks the system's picker with `people.pick`. In a tab opened
 * on its own the demo rows are the store's, so the controller changes them directly instead.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, effect, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import { t } from "@lightstart/i18n";
import { whenCarlos } from "@carlos/host";
import conversation from "../models/conversation.js";
import message from "../models/message.js";
import person from "../models/person.js";
import record from "../models/record.js";
import { demo } from "../seed.js";
import { conversationIdForHandle, digitsOf, draftOf, peopleIndex } from "../lib/messages.js";

/** @import { ConversationEntry, MessageEntry, PickedPerson } from "../lib/messages.js" */

/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, ready: Promise<unknown>, can: (name: string) => boolean }} Carlos */

/**
 * A key's text in the current language, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
const text = (key, fallback) => {
  const value = t(key);
  return value === key ? fallback : value;
};

/** @param {unknown} value @returns {string} */
const stringOf = (value) => (typeof value === "string" ? value : "");

/** @param {unknown} value @returns {number} */
const numberIn = (value) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/**
 * @param {Record<string, unknown>} row
 * @returns {ConversationEntry}
 */
const conversationEntry = (row) => ({
  id: String(row.id ?? ""),
  number: stringOf(row.number),
  name: stringOf(row.name),
  last: stringOf(row.last),
  at: numberIn(row.at),
  unread: numberIn(row.unread),
  provider: stringOf(row.provider) || "sms",
  handle: stringOf(row.handle),
  person: stringOf(row.person),
  draft: stringOf(row.draft),
});

/**
 * @param {Record<string, unknown>} row
 * @returns {MessageEntry}
 */
const messageEntry = (row) => ({
  id: String(row.id ?? ""),
  number: stringOf(row.number),
  text: stringOf(row.text),
  at: numberIn(row.at),
  mine: row.mine === true,
  state: stringOf(row.state),
  read: row.read === true,
  provider: stringOf(row.provider) || "sms",
});

class Messages extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<ConversationEntry>} */
  conversations = liveRows(this, conversation, () => ({ order: [{ field: "at", direction: "desc" }] }), conversationEntry);
  /** @type {import("@lightstart/light/model/binder").LiveRows<MessageEntry>} */
  messages = liveRows(this, message, () => ({ order: [{ field: "at", direction: "asc" }] }), messageEntry);
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/person.js").PersonRow>} */
  persons = liveRows(this, person, () => ({ order: [{ field: "name", direction: "asc" }] }));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/record.js").RecordRow>} */
  records = liveRows(this, record, () => ({ order: [{ field: "name", direction: "asc" }] }));

  /** The open conversation's id, or "". @type {import("@lightstart/light/signals").Signal<string>} */
  currentId = signal("");
  /** What the person typed in the open conversation. @type {import("@lightstart/light/signals").Signal<string>} */
  draft = signal("");
  /** New message's To, typed or picked. @type {import("@lightstart/light/signals").Signal<string>} */
  newTo = signal("");
  /** New message's text. @type {import("@lightstart/light/signals").Signal<string>} */
  newText = signal("");
  /** The name People gave the picked number, or "". @type {import("@lightstart/light/signals").Signal<string>} */
  pickedName = signal("");
  /** The last error, for the screen. @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** The sheet open over a conversation: "" or "delete". @type {import("@lightstart/light/signals").Signal<string>} */
  sheet = signal("");
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);
  /** @type {import("@lightstart/light/signals").Computed<Map<string, string>>} */
  people = computed(() => peopleIndex(this.persons.value, this.records.value));

  /** @type {Carlos | null} */
  _carlos = null;
  _loadedDraft = "";
  busy = false;

  constructor() {
    super("messages");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    const applied = effect(() => {
      const id = this.currentId.value;
      if (id.length === 0 || this._loadedDraft === id) return;
      const row = this.conversations.value.find((entry) => entry.id === id);
      if (row === undefined) return;
      this._loadedDraft = id;
      this.draft.value = row.draft;
    });
    this.$own(() => applied.dispose());
    return null;
  }

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  }

  /**
   * The conversation with `id`, or null while the rows load or when it is gone.
   * @param {string} id
   * @returns {ConversationEntry | null}
   */
  conversationFor(id) {
    return this.conversations.value.find((entry) => entry.id === id) ?? null;
  }

  /**
   * A conversation's name: People's, else the row's, else the number.
   * @param {ConversationEntry} entry
   * @returns {string}
   */
  nameOf(entry) {
    return (entry.handle.length > 0 ? this.people.value.get(entry.handle) : undefined)
      ?? (entry.person.length > 0 ? this.people.value.get("#id:" + entry.person) : undefined)
      ?? (entry.name.length > 0 ? entry.name : entry.number.length > 0 ? entry.number : entry.id);
  }

  /**
   * `id`'s messages, oldest first.
   * @param {string} id
   * @returns {MessageEntry[]}
   */
  thread(id) {
    return this.messages.value.filter((entry) => entry.number === id);
  }

  /**
   * Open a conversation: read its draft and mark it read.
   * @param {string} id
   */
  open(id) {
    if (this.currentId.value !== id) {
      this._loadedDraft = "";
      this.currentId.value = id;
      this.draft.value = "";
    }
    const row = this.conversationFor(id);
    if (row !== null && this._loadedDraft !== id) {
      this._loadedDraft = id;
      this.draft.value = draftOf(row);
    }
    this.error.value = "";
    this.sheet.value = "";
    void this.markRead(id);
  }

  /**
   * Leave a conversation, keeping what was typed as its draft.
   * @param {string} id
   */
  leave(id) {
    if (id.length > 0 && this.currentId.value === id) void this.saveDraft(id, this.draft.value);
    this.currentId.value = "";
    this._loadedDraft = "";
  }

  /** @param {string} value */
  setDraft(value) {
    this.draft.value = value;
  }

  /** @param {string} value */
  setNewTo(value) {
    this.newTo.value = value;
    this.pickedName.value = "";
  }

  /** @param {string} value */
  setNewText(value) {
    this.newText.value = value;
  }

  /** Reset New message's fields. */
  openNew() {
    this.newTo.value = "";
    this.newText.value = "";
    this.pickedName.value = "";
    this.error.value = "";
  }

  /** @param {string} id */
  async markRead(id) {
    const row = this.conversationFor(id);
    if (demo) {
      if (row !== null && row.unread > 0) await conversation.edit(id, { unread: 0 });
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("messages.markRead", [{ conversation: id }]);
    } catch {}
  }

  /**
   * @param {string} id
   * @param {string} value
   */
  async saveDraft(id, value) {
    const row = this.conversationFor(id);
    if (demo) {
      if (row !== null) await conversation.edit(id, { draft: value });
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("messages.draft", [{ conversation: id, text: value }]);
    } catch {}
  }

  /**
   * Send what the open conversation holds.
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  send(id) {
    const value = this.draft.value;
    if (value.trim().length === 0) return Promise.resolve(false);
    return this.sendText(id, value);
  }

  /**
   * Send `value` to conversation `id`, clearing the composer when it is the open one.
   * @param {string} id
   * @param {string} value
   * @returns {Promise<boolean>}
   */
  async sendText(id, value) {
    this.error.value = "";
    if (value.trim().length === 0) return false;
    if (demo) {
      const row = this.conversationFor(id);
      const at = Date.now();
      const provider = row === null ? "sms" : row.provider;
      await message.add({
        id: "local@" + String(at) + "#" + String(this.messages.value.length),
        number: id,
        text: value,
        at,
        mine: true,
        state: "sent",
        read: true,
        provider,
      });
      if (row !== null) await conversation.edit(id, { last: value.split("\n")[0] ?? "", at, unread: 0, draft: "" });
      this.afterSend(id);
      return true;
    }
    const carlos = await this.host();
    if (carlos === null) {
      this.error.value = text("messages.errors.send", "Could not send");
      return false;
    }
    try {
      const result = /** @type {{ ok?: boolean, error?: string } | null} */ (await carlos.request("messages.send", [{ conversation: id, text: value }]));
      if (result !== null && result.ok === true) {
        this.afterSend(id);
        return true;
      }
      this.error.value = typeof result?.error === "string" && result.error.length > 0 ? result.error : text("messages.errors.send", "Could not send");
      return false;
    } catch {
      this.error.value = text("messages.errors.send", "Could not send");
      return false;
    }
  }

  /** @param {string} id */
  afterSend(id) {
    if (this.currentId.value === id) {
      this.draft.value = "";
      this._loadedDraft = id;
    }
  }

  /**
   * Send New message's text to its To; answers the conversation's id to open, or "".
   * @returns {Promise<string>}
   */
  async sendNew() {
    this.error.value = "";
    const handle = this.newTo.value.trim();
    const value = this.newText.value;
    if (handle.length === 0) {
      this.error.value = text("messages.errors.to", "Enter a number first");
      return "";
    }
    if (value.trim().length === 0) return "";
    const id = conversationIdForHandle(handle);
    if (demo) {
      const row = this.conversationFor(id);
      const at = Date.now();
      if (row === null) {
        await conversation.add({
          id,
          number: id,
          name: this.pickedName.value,
          last: "",
          at,
          unread: 0,
          provider: "sms",
          handle: handle.startsWith("tel:") ? handle : "tel:" + digitsOf(handle),
          person: "",
          draft: "",
        });
      }
      await message.add({
        id: "local@" + String(at) + "#" + String(this.messages.value.length),
        number: id,
        text: value,
        at,
        mine: true,
        state: "sent",
        read: true,
        provider: "sms",
      });
      await conversation.edit(id, { last: value.split("\n")[0] ?? "", at, unread: 0, draft: "" });
      this.newTo.value = "";
      this.newText.value = "";
      this.pickedName.value = "";
      return id;
    }
    const carlos = await this.host();
    if (carlos === null) {
      this.error.value = text("messages.errors.send", "Could not send");
      return "";
    }
    try {
      const result = /** @type {{ ok?: boolean, error?: string } | null} */ (await carlos.request("messages.send", [{ handle, text: value }]));
      if (result !== null && result.ok === true) {
        this.newTo.value = "";
        this.newText.value = "";
        this.pickedName.value = "";
        return id;
      }
      this.error.value = typeof result?.error === "string" && result.error.length > 0 ? result.error : text("messages.errors.send", "Could not send");
      return "";
    } catch {
      this.error.value = text("messages.errors.send", "Could not send");
      return "";
    }
  }

  /**
   * Ask People for someone to write to; answers the people picked.
   * @returns {Promise<PickedPerson[]>}
   */
  async pickPeople() {
    if (demo) {
      /** @type {PickedPerson[]} */
      const people = [];
      for (const one of this.persons.value) {
        const handles = this.records.value.filter((row) => row.person === one.id);
        const tels = handles.flatMap((row) => (Array.isArray(row.handles) ? row.handles : []).map((handle) => {
          const value = handle !== null && typeof handle === "object" ? /** @type {{ value?: unknown }} */ (handle).value : undefined;
          return typeof value === "string" ? value : "";
        })).filter((value) => value.length > 0);
        if (tels.length > 0) people.push({ id: one.id, name: one.name, tels });
      }
      return people;
    }
    const carlos = await this.host();
    if (carlos === null) return [];
    try {
      const answer = /** @type {{ people?: Array<{ name?: string, tels?: string[] }> }} */ (await carlos.request("people.pick", [{ fields: ["name", "tels"], multiple: false }]));
      const list = Array.isArray(answer.people) ? answer.people : [];
      return list.map((one, index) => ({ id: "pick-" + String(index), name: typeof one.name === "string" ? one.name : "", tels: Array.isArray(one.tels) ? one.tels : [] }));
    } catch {
      return [];
    }
  }

  /**
   * Pick `who`: set To to their first number and show their name.
   * @param {PickedPerson} who
   */
  pick(who) {
    const tel = who.tels[0] ?? "";
    if (tel.length === 0) return;
    this.newTo.value = tel;
    this.pickedName.value = who.name;
  }

  /**
   * Forget a conversation and its messages.
   * @param {string} id
   * @returns {Promise<void>}
   */
  async remove(id) {
    this.sheet.value = "";
    if (demo) {
      await message.removeAll({ number: id });
      if (this.conversationFor(id) !== null) await conversation.remove(id);
      if (this.currentId.value === id) this.currentId.value = "";
      this._loadedDraft = "";
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("messages.remove", [{ conversation: id }]);
    } catch {
      this.error.value = text("messages.errors.remove", "Could not delete");
    }
  }
}

export default new Messages();
