/**
 * @file Keeps the app's store true to WhatsApp. The views read only the store, so the chats are
 * there at once, before the engine is; this controller brings them up to date when it is ready and
 * then writes each event into its row. Writes run one after another, so an event that arrives
 * during a reconcile is applied after it.
 *
 * On carlOS the engine is in the app's companion page, which goes on without the app; while the
 * account is not linked yet the page is let go as the app leaves the screen. In a tab on its own the
 * app follows the demo's engine, which reaches nobody.
 *
 * A message deleted "for me" on another device is not reported by the engine and stays here.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import chat from "../models/chat.js";
import contact from "../models/contact.js";
import message from "../models/message.js";
import { whenCarlos } from "@carlos/host";
import { pageEngine } from "../lib/page-engine.js";
import { LOCAL, difference, further, hasGap, inOrder, stateOf } from "../lib/rows.js";

/** @import { Engine, EngineEvent, ToldMessage } from "../lib/engine.js" */

const PAGE = 50;
const FILLED = 20;
const AGAIN_MS = 5000;

export class Sync extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<"offline" | import("../lib/engine.js").EngineState>} */
  status = signal(/** @type {"offline" | import("../lib/engine.js").EngineState} */ ("offline"));
  code = signal("");
  visible = signal(true);

  /** @type {Engine | null} */
  _engine = null;
  /** @type {Promise<unknown>} */
  _last = Promise.resolve();
  _made = 0;
  _following = false;
  _unlisten = () => {};
  /** @type {Set<string>} */
  _askedPreview = new Set();

  constructor() {
    super("sync");
  }

  connected() {
    this.$own(() => this._unlisten());
    if (typeof window === "undefined") return null;
    if (Reflect.get(window, "__dev") !== undefined) void import("../lib/demo-engine.js").then(({ demoEngine }) => this.connect(demoEngine()));
    else void whenCarlos().then((carlos) => {
      if (carlos !== null) this.follow(/** @type {import("../lib/page-engine.js").Host} */ (/** @type {unknown} */ (carlos)));
    });
    return null;
  }

  /** @param {import("../lib/page-engine.js").Host} carlos */
  follow(carlos) {
    let engine = pageEngine(carlos);
    let open = true;
    const leave = () => {
      if (this.visible.value || !open) return;
      open = false;
      engine.close().catch(() => {});
    };
    const start = () => {
      const following = this.connect(engine);
      engine.listen((event) => {
        if (event.kind === "state" && event.state === "link") leave();
      });
      return following.catch((error) => console.warn("[chats] WhatsApp was not followed", error));
    };
    this.$own(carlos.on("app.paused", () => {
      this.visible.value = false;
      if (this.status.value === "link") leave();
    }));
    this.$own(carlos.on("app.resumed", () => {
      this.visible.value = true;
      if (open) return;
      open = true;
      engine = pageEngine(carlos);
      void start();
    }));
    void start();
  }

  /**
   * Follow an engine: apply what it tells, and reconcile each time it becomes ready.
   * @param {Engine} engine
   * @returns {Promise<void>}
   */
  async connect(engine) {
    this._unlisten();
    this._engine = engine;
    this.status.value = "loading";
    this._unlisten = engine.listen((event) => {
      if (event.kind === "state") this._reached(event);
      this._queue(() => this._apply(event)).catch((error) => console.warn("[chats] an event was not kept", event.kind, error));
    });
    await this._queue(() => this._failInterrupted());
    await this._follow();
  }

  /** @param {{ state: import("../lib/engine.js").EngineState, code: string }} told */
  _reached({ state, code }) {
    this.code.value = code;
    if (state !== "ready") this.status.value = state;
    else if (this.status.value !== "ready" && !this._following) this._follow().catch((error) => console.warn("[chats] the chats were not brought up to date", error));
  }

  async _follow() {
    const engine = this._connected();
    this._following = true;
    try {
      for (let done = false; !done;) {
        await engine.ready;
        if (engine !== this._engine) return;
        try {
          await this.reconcile();
          done = true;
        } catch (error) {
          console.warn("[chats] the chats were not brought up to date yet", error);
          await new Promise((next) => setTimeout(next, AGAIN_MS));
        }
      }
      this.status.value = "ready";
    } finally {
      if (engine === this._engine) this._following = false;
    }
    await this._fillLast();
  }

  async _fillLast() {
    const engine = this._connected();
    for (const row of await chat.getAll({ where: { last: "", lastKind: "" }, order: "-at", limit: FILLED })) {
      const { messages } = await engine.messages(row.id, { count: 5, quiet: true });
      const last = messages.at(-1);
      if (last === undefined) continue;
      await this._queue(async () => {
        const now = await chat.get(row.id);
        if (now && now.lastKind.length === 0) await chat.edit(row.id, { last: last.text, lastKind: last.kind });
      });
    }
  }

  /**
   * Run `work` after every write before it.
   * @template R
   * @param {() => Promise<R>} work
   * @returns {Promise<R>}
   */
  _queue(work) {
    const run = this._last.then(work);
    this._last = run.catch(() => {});
    return run;
  }

  /** @returns {Engine} */
  _connected() {
    if (this._engine === null) throw new Error("no engine is connected");
    return this._engine;
  }

  async _failInterrupted() {
    const rows = await message.getAll({ where: { state: "sending", own: true } });
    for (const row of rows) await message.edit(row.id, { state: "failed" });
  }

  async reconcile() {
    const engine = this._connected();
    const chats = await engine.chats();
    const people = await contact.getAll({ fields: ["id"] });
    const contacts = people.length > 0 ? await engine.contacts(people.map((row) => row.id)) : [];
    await this._queue(async () => {
      const held = await chat.getAll();
      await this._write(chat, held, chats);
      const told = new Set(chats.map((row) => row.id));
      if (told.size > 0) for (const row of held)
        if (!told.has(row.id)) {
          await message.removeAll({ chat: row.id });
          await chat.remove(row.id);
        }
      await this._write(contact, await contact.getAll(), contacts);
    });
  }

  /**
   * @param {{ addMany: (rows: any[]) => Promise<unknown>, edit: (id: string, patch: any) => Promise<unknown> }} model
   * @param {any[]} held
   * @param {any[]} told
   */
  async _write(model, held, told) {
    const { add, edit } = difference(held, told);
    if (add.length > 0) await model.addMany(add);
    for (const one of edit) await model.edit(one.id, one.patch);
  }

  /**
   * The rows held of these messages.
   * @param {{ id: string }[]} told
   */
  async _held(told) {
    const rows = await Promise.all(told.map((one) => message.get(one.id)));
    return rows.filter((row) => row !== null);
  }

  /**
   * The oldest message held of a chat that WhatsApp knows too, or null.
   * @param {string} id
   */
  async _oldest(id) {
    const rows = await message.getAll({ where: { chat: id }, order: "at", limit: 20 });
    return rows.find((row) => !row.id.startsWith(LOCAL)) ?? null;
  }

  /**
   * Bring a chat's latest messages up to date, as it is opened: this is also what catches an edit
   * or a deletion made while the app was closed. When more arrived than a page holds, the older
   * rows are dropped, so scrolling up loads them again with nothing missing between.
   * @param {string} id
   */
  async open(id) {
    const engine = this._connected();
    await engine.ready;
    const { messages: page } = await engine.messages(id, { count: PAGE });
    await this._queue(async () => {
      const held = await this._held(page);
      const oldest = await this._oldest(id);
      const first = page[0];
      if (first !== undefined && oldest !== null && hasGap([oldest, ...held], page))
        for (const row of await message.getAll({ where: { chat: id, at: { "<": first.at } } }))
          if (!row.id.startsWith(LOCAL)) await message.remove(row.id);
      await this._writeMessages(held, inOrder(page, held));
    });
  }

  /**
   * The person has a chat in front of them, so what is in it is read.
   * @param {string} id
   */
  async seen(id) {
    const row = await chat.get(id);
    if (!row || row.unread === 0 || !this.visible.value || this.status.value !== "ready") return;
    await this._queue(() => chat.edit(id, { unread: 0 }));
    await this._connected().seen(id);
  }

  /**
   * Load the messages before the oldest one held; answers whether there may be more.
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async older(id) {
    const engine = this._connected();
    await engine.ready;
    const oldest = await this._oldest(id);
    const { messages: page, more } = await engine.messages(id, oldest === null ? { count: PAGE } : { count: PAGE, before: oldest.id });
    await this._queue(async () => {
      const held = await this._held(page);
      await this._writeMessages(held, inOrder(page, held));
    });
    return more;
  }

  /**
   * Send what the person wrote. Its row is there at once, as "sending"; once the engine is ready it
   * takes the id WhatsApp will use, so the engine's own report of it meets the same row.
   * @param {string} to
   * @param {string} text
   */
  async send(to, text) {
    const engine = this._connected();
    const at = Date.now();
    this._made += 1;
    let id = `${LOCAL}${at}-${this._made}`;
    const row = { chat: to, at, mine: true, own: true, kind: "text", text, state: "sending" };
    await this._queue(() => message.add({ id, ...row }));
    try {
      await engine.ready;
      const real = await engine.newId(to);
      await this._queue(async () => {
        await message.add({ id: real, ...row });
        await message.remove(id);
      });
      id = real;
      const { ack } = await engine.send(to, id, text);
      await this._queue(() => this._reach(id, stateOf(ack)));
    } catch (error) {
      console.warn("[chats] a message was not sent", error);
      await this._queue(() => message.edit(id, { state: "failed" }));
    }
  }

  /**
   * Send a failed message again, because the person asked.
   * @param {string} id
   */
  async retry(id) {
    const row = await message.get(id);
    if (!row || !row.own || row.state !== "failed") return;
    await this._queue(() => message.remove(id));
    await this.send(row.chat, row.text);
  }

  async wipe() {
    for (const model of [message, contact, chat]) await model.removeAll({});
  }

  /** @param {string} id @param {string} state */
  async _reach(id, state) {
    const row = await message.get(id);
    if (!row) return;
    const next = further(row.state, state);
    if (next !== row.state) await message.edit(id, { state: next });
  }

  /**
   * Write messages, and the names of the authors not held yet.
   * @param {any[]} held
   * @param {ToldMessage[]} told
   */
  async _writeMessages(held, told) {
    await this._write(message, held, told);
    const authors = [...new Set(told.map((row) => row.author))].filter((id) => id.length > 0);
    const known = await Promise.all(authors.map((id) => contact.get(id)));
    const unknown = authors.filter((_, i) => !known[i]);
    if (unknown.length > 0) await contact.addMany(await this._connected().contacts(unknown));
  }

  /**
   * Keep a small copy of a photo, the first time it is on screen.
   * @param {string} id
   */
  async preview(id) {
    const row = await message.get(id);
    if (!row || row.kind !== "image" || row.revoked || row.preview.length > 0 || this._askedPreview.has(id)) return;
    this._askedPreview.add(id);
    await this._connected().ready;
    const preview = await this._connected().preview(id);
    await this._queue(async () => {
      const now = await message.get(id);
      if (now && !now.revoked) await message.edit(id, { preview });
    });
  }

  /** @param {ToldMessage} told */
  async _keep(told) {
    const held = await this._held([told]);
    const [newest] = await message.getAll({ where: { chat: told.chat }, order: "-at", limit: 1 });
    await this._writeMessages(held, inOrder([told], held, newest?.at));
    const its = await chat.get(told.chat);
    if (its && told.at >= its.at) await chat.edit(its.id, { at: told.at, last: told.text, lastKind: told.kind });
  }

  /** @param {EngineEvent} event */
  async _apply(event) {
    if (event.kind === "message") return this._keep(event.message);
    if (event.kind === "logout") return this.wipe();
    if (event.kind === "state") return event.state === "link" ? this.wipe() : undefined;
    if (event.kind === "ack") {
      for (const id of event.ids) await this._reach(id, stateOf(event.ack));
      return;
    }
    if (event.kind === "chat") {
      const held = await chat.get(event.chat.id);
      return this._write(chat, held ? [held] : [], [event.chat]);
    }
    if (event.kind === "unread") {
      if (await chat.get(event.chat)) await chat.edit(event.chat, { unread: event.unread });
      return;
    }
    const row = await message.get(event.id);
    if (!row) return;
    if (event.kind === "edit" || event.kind === "revoke") {
      const text = event.kind === "edit" ? event.text : "";
      await message.edit(row.id, event.kind === "edit" ? { text, edited: true } : { text, preview: "", revoked: true });
      const [newest] = await message.getAll({ where: { chat: row.chat }, order: "-at", limit: 1 });
      if (newest?.id === row.id && await chat.get(row.chat)) await chat.edit(row.chat, { last: text, lastKind: event.kind === "edit" ? row.kind : "deleted" });
    }
    else {
      const reactions = { .../** @type {Record<string, string>} */ (row.reactions) };
      if (event.emoji.length > 0) reactions[event.author] = event.emoji;
      else delete reactions[event.author];
      await message.edit(row.id, { reactions });
    }
  }
}

export default new Sync();
