/** @file The sync over the browser's own IndexedDB, with a chat as long as a busy group's. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { configureModel } from "@lightstart/light/model";
import { createStore, storeRequest } from "@lightstart/light/model/store";
import IndexedDBAdapter from "@lightstart/light/model/indexeddb";
import chat from "../src/models/chat.js";
import contact from "../src/models/contact.js";
import message from "../src/models/message.js";
import messages from "../src/controllers/messages.js";
import { Sync } from "../src/controllers/sync.js";
import whatsapp from "../src/controllers/whatsapp.js";
import { aChat, aMessage, fakeEngine } from "./fake-engine.js";

const name = `chats-test-${Date.now()}`;
const models = { chat: chat.schema, contact: contact.schema, message: message.schema };
const drop = () => new Promise((resolve) => {
  const asked = indexedDB.deleteDatabase(name);
  asked.onsuccess = asked.onerror = () => resolve(undefined);
});

describe("the store on IndexedDB", () => {
  /** @type {any} */
  let adapter;

  before(async () => {
    adapter = Object.assign(Object.create(IndexedDBAdapter), { name, version: 1, models, isDefaultAdapter: true });
    await adapter.init();
    configureModel({ request: storeRequest(createStore({ models, databases: { indexeddb: adapter }, defaultAdapter: "indexeddb" })) });
  });
  after(async () => {
    await adapter.close();
    await drop();
  });

  it("opens a chat of 5000 messages among 20000 and adds only the new ones", async () => {
    const many = (/** @type {string} */ id, /** @type {number} */ count) => Array.from({ length: count }, (_, i) => aMessage(id, i + 1));
    /** @type {Record<string, number>} */
    const took = {};
    /** @template R @param {string} what @param {() => Promise<R>} run @returns {Promise<R>} */
    const time = async (what, run) => {
      const start = performance.now();
      const got = await run();
      took[what] = Math.round(performance.now() - start);
      return got;
    };
    await time("fill 20000", async () => {
      await message.addMany(many("busy", 5000));
      await message.addMany(many("other", 15000));
    });
    const { engine, state } = fakeEngine();
    state.chats = Array.from({ length: 100 }, (_, i) => aChat({ id: `c${i}`, at: i }));
    state.messages = many("busy", 5010);
    const sync = new Sync();
    state.start();
    await time("connect, 100 chats", () => sync.connect(engine));
    await time("connect again", () => sync.reconcile());
    await time("open busy", () => messages.open("busy"));
    assert.equal(await message.count({ where: { chat: "busy" } }), 5010);
    await time("one event", async () => {
      state.tell({ kind: "message", message: aMessage("busy", 6000) });
      await whatsapp.queue(async () => {});
    });
    await time("read 60 newest", () => message.getAll({ where: { chat: "busy" }, order: "-at", limit: 60 }));
    await time("read chats", () => chat.getAll({ order: "-pinned,-at" }));
    assert.ok((took["read 60 newest"] ?? Infinity) < 200, JSON.stringify(took));
    assert.ok((took["open busy"] ?? Infinity) < 3000, JSON.stringify(took));
  });
});
