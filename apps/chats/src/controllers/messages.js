/**
 * @file Messages: read as a chat is opened and as the person scrolls up, sent when they write one,
 * and kept true to what the engine tells of each.
 *
 * A message deleted "for me" on another device is not reported by the engine and stays here.
 */
import { Controller } from "@lightstart/light/controller/class";
import chat from "../models/chat.js";
import file from "../models/file.js";
import message from "../models/message.js";
import { LOCAL, further, hasGap, inOrder, stateOf } from "../lib/rows.js";
import { heldOf, write } from "../lib/store.js";
import people from "./people.js";
import whatsapp from "./whatsapp.js";

/** @import { ToldMessage } from "../lib/engine.js" */

const PAGE = 50;

class Messages extends Controller {
  _made = 0;

  constructor() {
    super("messages");
  }

  /**
   * The oldest message held of a chat that WhatsApp knows too, or null.
   * @param {string} id
   */
  async _oldest(id) {
    const rows = await message.getAll({ where: { chat: id }, order: "at", limit: 20 });
    return rows.find((row) => !row.id.startsWith(LOCAL)) ?? null;
  }

  /** @param {string} id */
  async _newest(id) {
    const [row] = await message.getAll({ where: { chat: id }, order: "-at", limit: 1 });
    return row;
  }

  /**
   * Write messages, and the names of their authors.
   * @param {any[]} held
   * @param {ToldMessage[]} told
   */
  async _write(held, told) {
    await write(message, held, told);
    await people.meet(told.map((row) => row.author));
  }

  /**
   * Bring a chat's latest messages up to date, as it is opened: this is also what catches an edit
   * or a deletion made while the app was closed. When more arrived than a page holds, the older
   * rows are dropped, so scrolling up loads them again with nothing missing between.
   * @param {string} id
   */
  async open(id) {
    const { messages: page } = await (await whatsapp.ready()).messages(id, { count: PAGE });
    await whatsapp.queue(async () => {
      const held = await heldOf(message, page);
      const oldest = await this._oldest(id);
      const first = page[0];
      if (first !== undefined && oldest !== null && hasGap([oldest, ...held], page))
        for (const row of await message.getAll({ where: { chat: id, at: { "<": first.at } } }))
          if (!row.id.startsWith(LOCAL)) await message.remove(row.id);
      await this._write(held, inOrder(page, held));
    });
  }

  /**
   * Load the messages before the oldest one held; answers whether there may be more.
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async older(id) {
    const engine = await whatsapp.ready();
    const oldest = await this._oldest(id);
    const { messages: page, more } = await engine.messages(id, oldest === null ? { count: PAGE } : { count: PAGE, before: oldest.id });
    await whatsapp.queue(async () => {
      const held = await heldOf(message, page);
      await this._write(held, inOrder(page, held));
    });
    return more;
  }

  /**
   * Send what the person wrote; nothing is ever sent by itself. Its row is there at once, as "sending"; once the engine is ready it takes the id WhatsApp will
   * use, so the engine's own report of it meets the same row.
   * @param {string} to
   * @param {string} text
   */
  async send(to, text) {
    const at = Date.now();
    this._made += 1;
    let id = `${LOCAL}${at}-${this._made}`;
    const row = { chat: to, at, mine: true, own: true, kind: "text", text, state: "sending" };
    await whatsapp.queue(() => message.add({ id, ...row }));
    try {
      const engine = await whatsapp.ready();
      const real = await engine.newId(to);
      await whatsapp.queue(async () => {
        await message.add({ id: real, ...row });
        await message.remove(id);
      });
      id = real;
      const { ack } = await engine.send(to, id, text);
      await whatsapp.queue(() => this.reach(id, stateOf(ack)));
    } catch (error) {
      console.warn("[chats] a message was not sent", error);
      await whatsapp.queue(() => message.edit(id, { state: "failed" }));
    }
  }

  /**
   * Send a failed message again, because the person asked.
   * @param {string} id
   */
  async retry(id) {
    const row = await message.get(id);
    if (!row || !row.own || row.state !== "failed") return;
    await whatsapp.queue(() => message.remove(id));
    await this.send(row.chat, row.text);
  }

  async failInterrupted() {
    const rows = await message.getAll({ where: { state: "sending", own: true } });
    for (const row of rows) await message.edit(row.id, { state: "failed" });
  }

  /** @param {ToldMessage} told */
  async arrived(told) {
    const held = await heldOf(message, [told]);
    const newest = await this._newest(told.chat);
    await this._write(held, inOrder([told], held, newest?.at));
    const its = await chat.get(told.chat);
    if (its && told.at >= its.at) await chat.edit(its.id, { at: told.at, last: told.text, lastKind: told.revoked ? "deleted" : told.kind, lastAuthor: told.author, lastMine: told.mine });
  }

  /** @param {string} id @param {string} state */
  async reach(id, state) {
    const row = await message.get(id);
    if (!row) return;
    const next = further(row.state, state);
    if (next !== row.state) await message.edit(id, { state: next });
  }

  /** @param {string[]} ids @param {number} ack */
  async acked(ids, ack) {
    for (const id of ids) await this.reach(id, stateOf(ack));
  }

  /** @param {string} id @param {string} text */
  async edited(id, text) {
    const row = await message.get(id);
    if (!row) return;
    await message.edit(id, { text, edited: true });
    await this._lastLine(row, text, row.kind);
  }

  /** @param {string} id */
  async revoked(id) {
    const row = await message.get(id);
    if (!row) return;
    await message.edit(id, { text: "", preview: "", revoked: true });
    if (await file.get(id)) await file.remove(id);
    await this._lastLine(row, "", "deleted");
  }

  /** @param {{ id: string, chat: string }} row @param {string} last @param {string} lastKind */
  async _lastLine(row, last, lastKind) {
    const newest = await this._newest(row.chat);
    if (newest?.id === row.id && await chat.get(row.chat)) await chat.edit(row.chat, { last, lastKind });
  }

  /** @param {string} id @param {string} author @param {string} emoji "" when it was taken back */
  async reacted(id, author, emoji) {
    const row = await message.get(id);
    if (!row) return;
    const reactions = { .../** @type {Record<string, string>} */ (row.reactions) };
    if (emoji.length > 0) reactions[author] = emoji;
    else delete reactions[author];
    await message.edit(id, { reactions });
  }
}

export default new Messages();
