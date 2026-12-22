/** @file Pictures and files: each asked for the first time it is wanted, and kept. */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import chat from "../models/chat.js";
import file from "../models/file.js";
import message from "../models/message.js";
import whatsapp from "./whatsapp.js";

/** @typedef {{ state: "" | "loading" | "failed", src: string }} Opened */

const PICTURE_MS = 7 * 24 * 3600_000;
/** @type {Opened} */
const NONE = { state: "", src: "" };

class Media extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Map<string, Opened>>} the open chat's files, by message */
  opened = signal(/** @type {Map<string, Opened>} */ (new Map()));
  /** @type {Set<string>} */
  _asked = new Set();

  constructor() {
    super("media");
  }

  again() {
    this._asked.clear();
  }

  /**
   * Keep a small copy of a photo, the first time it is on screen.
   * @param {string} id
   */
  async preview(id) {
    const row = await message.get(id);
    if (!row || row.kind !== "image" || row.revoked || row.preview.length > 0 || this._asked.has(id)) return;
    this._asked.add(id);
    const preview = await (await whatsapp.ready()).preview(id);
    await whatsapp.queue(async () => {
      const now = await message.get(id);
      if (now && !now.revoked) await message.edit(id, { preview });
    });
  }

  /**
   * Keep a chat's small picture the first time it is on screen, and look again after a week.
   * @param {string} id
   */
  async picture(id) {
    const row = await chat.get(id);
    if (!row || Date.now() - row.pictureAt < PICTURE_MS || this._asked.has(id)) return;
    this._asked.add(id);
    const picture = await (await whatsapp.ready()).picture(id);
    await whatsapp.queue(async () => {
      if (await chat.get(id)) await chat.edit(id, { picture, pictureAt: Date.now() });
    });
  }

  /**
   * A message's file as a data URL: the copy kept, or WhatsApp's the first time.
   * @param {string} id
   * @returns {Promise<string>}
   */
  async file(id) {
    const held = await file.get(id);
    if (held) return held.data;
    const engine = await whatsapp.ready();
    const first = await engine.file(id, 0);
    let data = `data:${first.type};base64,${first.data}`;
    for (let part = 1; part < first.parts; part += 1) data += (await engine.file(id, part)).data;
    await whatsapp.queue(async () => {
      const its = await message.get(id);
      if (its && !its.revoked && !await file.get(id)) await file.add({ id, chat: its.chat, data });
    });
    return data;
  }

  /** @param {string} id @returns {Opened} */
  of(id) {
    return this.opened.value.get(id) ?? NONE;
  }

  /** @param {string} id @param {Opened} next */
  _set(id, next) {
    this.opened.value = new Map(this.opened.peek()).set(id, next);
  }

  /** The person wants a message's file: it is in `of(id)` once it is there. @param {string} id */
  async need(id) {
    const its = this.opened.peek().get(id) ?? NONE;
    if (its.state === "loading" || its.src.length > 0) return;
    this._set(id, { state: "loading", src: "" });
    try {
      this._set(id, { state: "", src: await this.file(id) });
    } catch (error) {
      console.warn("[chats] a file was not fetched", error);
      this._set(id, { state: "failed", src: "" });
    }
  }

  clear() {
    this.opened.value = new Map();
  }
}

export default new Media();
