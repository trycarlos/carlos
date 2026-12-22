/**
 * @file Keeps the app's store true to WhatsApp. The views read only the store, so the chats are
 * there at once, before the engine is; this brings them up to date when it is ready, and then hands
 * each event to the controller of what it is about (`_apply`), one after another, so one that arrives during a
 * reconcile is applied after it.
 *
 * On carlOS the engine is in the app's companion page, which goes on without the app; while the
 * account is not linked yet the page is let go as the app leaves the screen. In a tab on its own the
 * app follows the demo's engine, which reaches nobody.
 */
import { Controller } from "@lightstart/light/controller/class";
import { whenCarlos } from "@carlos/host";
import chat from "../models/chat.js";
import contact from "../models/contact.js";
import file from "../models/file.js";
import message from "../models/message.js";
import { pageEngine } from "../lib/page-engine.js";
import { write } from "../lib/store.js";
import chats from "./chats.js";
import media from "./media.js";
import messages from "./messages.js";
import people from "./people.js";
import whatsapp from "./whatsapp.js";

/** @import { Engine, EngineEvent, EngineState } from "../lib/engine.js" */

const FILLED = 20;
const AGAIN_MS = 5000;

export class Sync extends Controller {
  _following = false;
  _unlisten = () => {};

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
      if (whatsapp.visible.value || !open) return;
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
      whatsapp.visible.value = false;
      if (whatsapp.status.value === "link") leave();
    }));
    this.$own(carlos.on("app.resumed", () => {
      whatsapp.visible.value = true;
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
    whatsapp.engine = engine;
    media.again();
    whatsapp.status.value = "loading";
    this._unlisten = engine.listen((event) => {
      if (event.kind === "state") this._reached(event);
      whatsapp.queue(() => this._apply(event)).catch((error) => console.warn("[chats] an event was not kept", event.kind, error));
    });
    await whatsapp.queue(() => messages.failInterrupted());
    await this._follow();
  }

  /** @param {{ state: EngineState, code: string }} told */
  _reached({ state, code }) {
    whatsapp.code.value = code;
    if (state !== "ready") whatsapp.status.value = state;
    else if (whatsapp.status.value !== "ready" && !this._following) this._follow().catch((error) => console.warn("[chats] the chats were not brought up to date", error));
  }

  async _follow() {
    const engine = whatsapp.current();
    this._following = true;
    try {
      for (let done = false; !done;) {
        await engine.ready;
        if (engine !== whatsapp.engine) return;
        try {
          await this.reconcile();
          done = true;
        } catch (error) {
          console.warn("[chats] the chats were not brought up to date yet", error);
          await new Promise((next) => setTimeout(next, AGAIN_MS));
        }
      }
      whatsapp.status.value = "ready";
    } finally {
      if (engine === whatsapp.engine) this._following = false;
    }
    await this._fillLast();
  }

  async _fillLast() {
    const engine = whatsapp.current();
    for (const row of await chat.getAll({ where: { last: "", lastKind: "" }, order: "-at", limit: FILLED })) {
      const last = (await engine.messages(row.id, { count: 5, quiet: true })).messages.at(-1);
      if (last === undefined) continue;
      await whatsapp.queue(async () => {
        const now = await chat.get(row.id);
        if (!now || now.lastKind.length > 0) return;
        await chat.edit(row.id, { last: last.text, lastKind: last.revoked ? "deleted" : last.kind, lastAuthor: last.author, lastMine: last.mine });
        await people.meet([last.author]);
      });
    }
  }

  async reconcile() {
    const engine = whatsapp.current();
    const told = await engine.chats();
    const met = await contact.getAll({ fields: ["id"] });
    const contacts = met.length > 0 ? await engine.contacts(met.map((row) => row.id)) : [];
    await whatsapp.queue(async () => {
      const held = await chat.getAll();
      await write(chat, held, told);
      const there = new Set(told.map((row) => row.id));
      if (there.size > 0) for (const row of held)
        if (!there.has(row.id)) {
          await message.removeAll({ chat: row.id });
          await file.removeAll({ chat: row.id });
          await chat.remove(row.id);
        }
      await write(contact, await contact.getAll(), contacts);
      await people.meet(told.map((row) => row.group ? row.lastAuthor ?? "" : ""));
    });
  }

  async wipe() {
    media.again();
    for (const model of [file, message, contact, chat]) await model.removeAll({});
  }

  /** @param {EngineEvent} event */
  async _apply(event) {
    switch (event.kind) {
      case "message": return messages.arrived(event.message);
      case "edit": return messages.edited(event.id, event.text);
      case "revoke": return messages.revoked(event.id);
      case "ack": return messages.acked(event.ids, event.ack);
      case "reaction": return messages.reacted(event.id, event.author, event.emoji);
      case "chat": return chats.told(event.chat);
      case "unread": return chats.counted(event.chat, event.unread);
      case "logout": return this.wipe();
      case "state": return event.state === "link" ? this.wipe() : undefined;
    }
  }
}

export default new Sync();
