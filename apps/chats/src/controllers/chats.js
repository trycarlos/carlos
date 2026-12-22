/** @file What the views draw: the chats, newest first with the pinned ones on top, and the open one's messages. */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import chat from "../models/chat.js";
import contact from "../models/contact.js";
import message from "../models/message.js";

/** @import { Chat } from "../models/chat.js" */
/** @import { Message } from "../models/message.js" */

const SHOWN = 60;

class Chats extends Controller {
  current = signal("");

  /** @type {import("@lightstart/light/model/binder").LiveRows<Chat>} */
  rows = liveRows(this, chat, () => ({ where: { archived: false }, order: "-pinned,-at" }));

  shown = signal(SHOWN);

  /** @type {import("@lightstart/light/model/binder").LiveRows<Message>} newest first */
  thread = liveRows(this, message, () => ({ where: { chat: this.current.value }, order: "-at", limit: this.shown.value }));

  people = liveRows(this, contact, () => ({}));

  /** @type {import("@lightstart/light/signals").Computed<Map<string, string>>} the names of the people held, by id */
  names = computed(() => new Map(this.people.value.map((row) => [row.id, row.name])));

  constructor() {
    super("chats");
  }

  /** @param {string} id */
  open(id) {
    this.shown.value = SHOWN;
    this.current.value = id;
  }

  /** @param {string} id @returns {Promise<string>} */
  async draftOf(id) {
    return (await chat.get(id))?.draft ?? "";
  }

  /**
   * Keep what the person has written and not sent.
   * @param {string} id
   * @param {string} draft
   */
  async keepDraft(id, draft) {
    if (await chat.get(id)) await chat.edit(id, { draft });
  }

  more() {
    this.shown.value += SHOWN;
  }
}

export default new Chats();
