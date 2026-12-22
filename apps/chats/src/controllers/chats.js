/** @file The chats: the list, newest first with the pinned ones on top, the open one and its messages as the views draw them, and opening one with a person. */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import chat from "../models/chat.js";
import message from "../models/message.js";
import { write } from "../lib/store.js";
import people from "./people.js";
import whatsapp from "./whatsapp.js";

/** @import { ToldChat } from "../lib/engine.js" */
/** @import { Chat } from "../models/chat.js" */
/** @import { Message } from "../models/message.js" */

const SHOWN = 60;

class Chats extends Controller {
  current = signal("");

  /** @type {import("@lightstart/light/model/binder").LiveRows<Chat>} */
  rows = liveRows(this, chat, () => ({ where: { archived: false, at: { ">": 0 } }, order: "-pinned,-at" }));

  /** @type {import("@lightstart/light/signals").Computed<Chat[]>} the last spoken in first, pinned or not */
  newest = computed(() => [...this.rows.value].sort((a, b) => b.at - a.at));

  shown = signal(SHOWN);

  /** @type {import("@lightstart/light/model/binder").LiveRows<Message>} newest first */
  thread = liveRows(this, message, () => ({ where: { chat: this.current.value }, order: "-at", limit: this.shown.value }));

  /** @type {import("@lightstart/light/model/binder").LiveRows<Chat>} the open chat, also one nothing was said in yet */
  _its = liveRows(this, chat, () => ({ where: { id: this.current.value } }));

  /** @type {import("@lightstart/light/signals").Computed<Chat | undefined>} */
  its = computed(() => /** @type {Chat | undefined} */ (this._its.value[0]));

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

  /**
   * The chat with a person, made when there is none.
   * @param {string} id
   * @returns {Promise<string>} the chat's id
   */
  async talkTo(id) {
    if (await chat.get(id)) return id;
    const found = await (await whatsapp.ready()).find(id);
    await whatsapp.queue(() => this.told(found));
    return found.id;
  }

  /**
   * The person has a chat in front of them, so what is in it is read.
   * @param {string} id
   */
  async seen(id) {
    const row = await chat.get(id);
    if (!row || row.unread === 0 || !whatsapp.visible.value || whatsapp.status.value !== "ready") return;
    await whatsapp.queue(() => chat.edit(id, { unread: 0 }));
    await whatsapp.current().seen(id);
  }

  /** What the engine says of a chat. Runs inside the queue. @param {ToldChat} its */
  async told(its) {
    const held = await chat.get(its.id);
    await write(chat, held ? [held] : [], [its]);
    if (its.group) await people.meet([its.lastAuthor ?? ""]);
  }

  /** @param {string} id @param {number} unread */
  async counted(id, unread) {
    if (await chat.get(id)) await chat.edit(id, { unread });
  }
}

export default new Chats();
