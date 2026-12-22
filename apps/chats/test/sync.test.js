import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openApp } from "@lightstart/app/test";
import chat from "../src/models/chat.js";
import contact from "../src/models/contact.js";
import message from "../src/models/message.js";
import chats from "../src/controllers/chats.js";
import sync from "../src/controllers/sync.js";
import { difference, further, hasGap, inOrder } from "../src/lib/rows.js";
import { aChat, aMessage, fakeEngine } from "./fake-engine.js";

/** @type {import("@lightstart/app/manifest").AppManifest} */
const manifest = {
  app: defineApp({ name: "chats-test", host: "web" }),
  models: [{ name: "chat", model: chat }, { name: "contact", model: contact }, { name: "message", model: message }],
  controllers: [{ name: "chats", controller: chats }, { name: "sync", controller: sync }],
  routes: null,
  views: [],
};

const settled = () => sync._queue(async () => {});
/** @param {string} id */
const textsOf = async (id) => (await message.getAll({ where: { chat: id }, order: "at" })).map((row) => row.text);

describe("what to write", () => {
  it("adds the new, changes only what differs, and counts a repeated row once", () => {
    const held = [{ id: "a", text: "one", state: "read" }, { id: "b", text: "two", state: "" }];
    const told = [{ id: "a", text: "one", state: "sent" }, { id: "b", text: "TWO", state: "" }, { id: "c", text: "x" }, { id: "c", text: "three" }];
    assert.deepEqual(difference(held, told), { add: [{ id: "c", text: "three" }], edit: [{ id: "b", patch: { text: "TWO" } }] });
  });

  it("never takes a state back, and lets a failed message be found sent", () => {
    assert.equal(further("read", "delivered"), "read");
    assert.equal(further("failed", "sent"), "sent");
  });

  it("sees a gap only when older rows are held and none of the page is", () => {
    const page = [{ id: "c", at: 3 }, { id: "d", at: 4 }];
    assert.equal(hasGap([], page), false);
    assert.equal(hasGap([{ id: "a", at: 1 }], page), true);
    assert.equal(hasGap([{ id: "a", at: 1 }, { id: "c", at: 3 }], page), false);
    assert.equal(hasGap([{ id: "local:1", at: 1 }], page), false);
  });
});

describe("the time of a message", () => {
  it("keeps messages of one second in the order they came, now and when told again", () => {
    const told = [{ id: "a", at: 5000 }, { id: "b", at: 5000 }, { id: "c", at: 5000 }, { id: "d", at: 6000 }];
    const placed = inOrder(told, []);
    assert.deepEqual(placed.map((row) => row.at), [5000, 5001, 5002, 6000]);
    assert.deepEqual(inOrder(told.slice(1), placed).map((row) => row.at), [5001, 5002, 6000]);
    assert.deepEqual(inOrder([{ id: "e", at: 6000 }], [], 6000), [{ id: "e", at: 6001 }]);
  });
});

describe("the store beside the engine", () => {
  /** @type {Awaited<ReturnType<typeof openApp>>} */
  let app;
  /** @type {ReturnType<typeof fakeEngine>} */
  let fake;

  beforeEach(async () => {
    app = await openApp(manifest);
    fake = fakeEngine();
  });
  afterEach(() => app.stop());

  const start = async () => {
    const connected = sync.connect(fake.engine);
    fake.state.start();
    await connected;
  };

  it("draws the chats it holds before the engine is ready, then brings them up to date", async () => {
    await chat.addMany([aChat({ id: "ana", name: "Ana", at: 5 }), aChat({ id: "gone" })]);
    fake.state.chats = [aChat({ id: "ana", name: "Ana Lima", at: 9 }), aChat({ id: "bia", at: 7 }), aChat({ id: "top", at: 1, pinned: true })];
    const connected = sync.connect(fake.engine);
    await chats.rows.refresh();
    assert.deepEqual(chats.rows.value.map((row) => row.name), ["Ana", "gone"]);
    fake.state.start();
    await connected;
    await chats.rows.refresh();
    assert.deepEqual(chats.rows.value.map((row) => row.name), ["top", "Ana Lima", "bia"]);
    assert.equal(sync.status.value, "ready");
  });

  it("keeps a last line the engine has not loaded yet, and finds the ones it lacks", async () => {
    await chat.add(aChat({ id: "ana", last: "see you" }));
    fake.state.chats = [aChat({ id: "ana", last: undefined, at: 4 }), aChat({ id: "bia", last: undefined })];
    fake.state.messages = [aMessage("bia", 1, { kind: "image", text: "" })];
    await start();
    assert.deepEqual([(await chat.get("ana"))?.last, (await chat.get("ana"))?.at, (await chat.get("bia"))?.lastKind], ["see you", 4, "image"]);
  });

  it("applies a new message, an edit, a reaction, an ack and a deletion to one row", async () => {
    fake.state.chats = [aChat({ id: "ana" })];
    await start();
    const { tell } = fake.state;
    tell({ kind: "message", message: aMessage("ana", 10, { mine: true, state: "sent" }) });
    tell({ kind: "message", message: aMessage("ana", 10, { mine: true, state: "sent" }) });
    tell({ kind: "ack", ids: ["ana-10"], ack: 3 });
    tell({ kind: "ack", ids: ["ana-10"], ack: 2 });
    tell({ kind: "edit", id: "ana-10", text: "fixed" });
    tell({ kind: "reaction", id: "ana-10", author: "bia", emoji: "👍" });
    tell({ kind: "edit", id: "unknown", text: "ignored" });
    await settled();
    const rows = await message.getAll({ where: { chat: "ana" } });
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0]?.text, rows[0]?.edited, rows[0]?.state, rows[0]?.reactions], ["fixed", true, "read", { bia: "👍" }]);
    assert.equal((await chat.get("ana"))?.last, "fixed");
    tell({ kind: "reaction", id: "ana-10", author: "bia", emoji: "" });
    tell({ kind: "revoke", id: "ana-10" });
    await settled();
    const gone = await message.get("ana-10");
    assert.deepEqual([gone?.text, gone?.revoked, gone?.reactions], ["", true, {}]);
    assert.deepEqual([(await chat.get("ana"))?.last, (await chat.get("ana"))?.lastKind], ["", "deleted"]);
  });

  it("draws the newest messages of the open chat, and a page more on asking", async () => {
    await message.addMany(Array.from({ length: 150 }, (_, i) => aMessage("ana", i + 1)));
    chats.open("ana");
    await chats.thread.refresh();
    assert.deepEqual([chats.thread.value.length, chats.thread.value[0]?.text], [60, "message 150"]);
    chats.more();
    await chats.thread.refresh();
    assert.deepEqual([chats.thread.value.length, chats.thread.value.at(-1)?.text], [120, "message 31"]);
  });

  it("catches an edit made while it was closed when the chat is opened", async () => {
    await message.add(aMessage("ana", 1));
    fake.state.messages = [aMessage("ana", 1, { text: "edited elsewhere", edited: true }), aMessage("ana", 2)];
    await start();
    await sync.open("ana");
    assert.deepEqual(await textsOf("ana"), ["edited elsewhere", "message 2"]);
  });

  it("leaves no hole after a long absence, and loads what came before on asking", async () => {
    await message.addMany([1, 2, 3].map((n) => aMessage("ana", n)));
    fake.state.messages = Array.from({ length: 120 }, (_, i) => aMessage("ana", i + 1));
    await start();
    await sync.open("ana");
    assert.equal((await textsOf("ana"))[0], "message 71");
    assert.equal(await sync.older("ana"), true);
    assert.equal(await sync.older("ana"), false);
    assert.deepEqual(await textsOf("ana"), Array.from({ length: 120 }, (_, i) => `message ${i + 1}`));
  });

  it("shows a message at once, sends it once the engine is ready, and keeps one row", async () => {
    const connected = sync.connect(fake.engine);
    const sending = sync.send("ana", "hello");
    await settled();
    assert.deepEqual((await message.getAll()).map((row) => row.state), ["sending"]);
    assert.equal(fake.state.sent.length, 0);
    fake.state.start();
    await Promise.all([connected, sending]);
    await settled();
    const rows = await message.getAll();
    assert.deepEqual(rows.map((row) => [row.id, row.text, row.state]), [["ana-new-1", "hello", "sent"]]);
  });

  it("marks what did not leave, and sends it again only when asked", async () => {
    await message.addMany([{ ...aMessage("ana", 1, { mine: true, state: "sending" }), own: true }, aMessage("bia", 1, { mine: true, state: "sending" })]);
    fake.state.fail = true;
    await start();
    assert.equal((await message.get("ana-1"))?.state, "failed");
    assert.equal((await message.get("bia-1"))?.state, "sending", "another device's message is left alone");
    await sync.retry("bia-1");
    await sync.send("ana", "second");
    assert.deepEqual((await message.getAll({ where: { chat: "ana" }, order: "at" })).map((row) => row.state), ["failed", "failed"]);
    assert.equal(fake.state.sent.length, 0);
    fake.state.fail = false;
    await sync.retry("ana-1");
    assert.deepEqual(fake.state.sent.map((one) => one.text), ["message 1"]);
  });

  it("keeps a photo's small copy, but not one of a photo deleted meanwhile", async () => {
    await message.addMany([aMessage("ana", 1, { kind: "image" }), aMessage("ana", 2, { kind: "image" })]);
    await start();
    await sync.preview("ana-1");
    const late = sync.preview("ana-2");
    fake.state.tell({ kind: "revoke", id: "ana-2" });
    await late;
    assert.deepEqual((await message.getAll({ order: "at" })).map((row) => row.preview), ["data:,ana-1", ""]);
  });

  it("marks a chat read once, and only while the person can see it", async () => {
    fake.state.chats = [aChat({ id: "ana", unread: 2 }), aChat({ id: "bia" })];
    await start();
    sync.visible.value = false;
    await sync.seen("ana");
    sync.visible.value = true;
    await sync.seen("bia");
    assert.deepEqual(fake.state.seen, []);
    await sync.seen("ana");
    await sync.seen("ana");
    assert.deepEqual(fake.state.seen, ["ana"]);
    assert.equal((await chat.get("ana"))?.unread, 0);
  });

  it("brings the chats up to date again when the account comes back, and keeps them meanwhile", async () => {
    fake.state.chats = [aChat({ id: "ana" })];
    await start();
    fake.state.tell({ kind: "state", state: "loading", code: "" });
    await settled();
    assert.deepEqual([sync.status.value, await chat.count()], ["loading", 1]);
    fake.state.chats = [aChat({ id: "ana" }), aChat({ id: "bia" })];
    fake.state.tell({ kind: "state", state: "ready", code: "" });
    for (let i = 0; i < 50 && sync.status.value !== "ready"; i += 1) await new Promise((next) => setTimeout(next, 5));
    assert.deepEqual([sync.status.value, await chat.count()], ["ready", 2]);
  });

  it("holds its chats when WhatsApp answers with none yet, and forgets them when it asks to be linked", async () => {
    await chat.add(aChat({ id: "ana" }));
    await start();
    assert.equal(await chat.count(), 1);
    fake.state.tell({ kind: "state", state: "link", code: "abc" });
    await settled();
    assert.deepEqual([sync.status.value, sync.code.value, await chat.count()], ["link", "abc", 0]);
  });

  it("forgets everything when the account is unlinked", async () => {
    fake.state.chats = [aChat({ id: "ana" })];
    fake.state.contacts = [{ id: "ana", name: "Ana" }];
    await start();
    fake.state.tell({ kind: "message", message: aMessage("ana", 1, { author: "ana" }) });
    await settled();
    assert.equal((await contact.get("ana"))?.name, "Ana");
    fake.state.tell({ kind: "logout" });
    await settled();
    assert.deepEqual([await chat.count(), await contact.count(), await message.count()], [0, 0, 0]);
  });

  it("keeps WhatsApp's page only while it is looked at until the account is linked", async () => {
    /** @type {Record<string, (value?: unknown) => void>} */
    const on = {};
    const calls = /** @type {string[]} */ ([]);
    sync.follow({
      request: async (method) => {
        calls.push(method);
        return true;
      },
      on: (name, fn) => {
        on[name] = fn;
        return () => {};
      },
    });
    on["app.paused"]();
    assert.equal(calls.includes("page.close"), false, "not known to be unlinked yet");
    on["page.message"]({ kind: "state", state: "link", code: "abc" });
    await settled();
    assert.equal(calls.filter((name) => name === "page.close").length, 1);
    on["app.resumed"]();
    assert.equal(calls.filter((name) => name === "page.open").length, 2);
    on["page.message"]({ kind: "state", state: "link", code: "def" });
    await settled();
    assert.equal(calls.filter((name) => name === "page.close").length, 1);
    on["app.paused"]();
    assert.equal(calls.filter((name) => name === "page.close").length, 2);
    await settled();
  });
});
