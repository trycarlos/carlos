import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { beforeEach, describe, it } from "node:test";
import { guard } from "../src/engine/guard.js";
import { ENGINE_SOURCE } from "../src/engine/page.js";
import { fakeEngine } from "./fake-engine.js";

let clock = 0;
/** @type {{ kind: string, at: number }[]} */
let calls = [];
/** @type {Map<string, string>} */
let kept = new Map();

const options = () => ({
  now: () => clock,
  sleep: async (/** @type {number} */ ms) => {
    await new Promise((next) => setImmediate(next));
    clock += ms;
  },
  memory: { getItem: (/** @type {string} */ key) => kept.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => { kept.set(key, value); } },
});

/** @returns {Omit<import("../src/lib/engine.js").Engine, "ready">} */
const guarded = () => {
  const { engine } = fakeEngine();
  /** @template V @param {string} kind @param {V} value @returns {Promise<V>} */
  const seen = (kind, value) => {
    calls.push({ kind, at: clock });
    return Promise.resolve(value);
  };
  return guard({
    ...engine,
    chats: () => seen("chats", []),
    messages: () => seen("messages", { messages: [], more: false }),
    preview: () => seen("preview", ""),
    send: () => seen("send", { ack: 1 }),
  }, options());
};

/** @param {number} ms the most calls any window this long held */
const most = (ms) => Math.max(...calls.map((one) => calls.filter((other) => other.at >= one.at && other.at < one.at + ms).length));

/** @param {Promise<unknown>[]} all */
const refused = async (all) => (await Promise.allSettled(all)).filter((one) => one.status === "rejected").length;

describe("the guard", () => {
  beforeEach(() => {
    clock = 1_000_000;
    calls = [];
    kept = new Map();
  });

  it("spreads a burst of reads over time and refuses a runaway one", async () => {
    const engine = guarded();
    const lost = await refused(Array.from({ length: 200 }, (_, i) => engine.messages(`c${i}`, { count: 50 })));
    assert.equal(lost, 140);
    assert.equal(calls.length, 60);
    assert.ok(most(5000) <= 8 && most(60_000) <= 40, `${most(5000)} in 5 s, ${most(60_000)} a minute`);
  });

  it("asks once for the same thing asked many times at once", async () => {
    const engine = guarded();
    await Promise.all(Array.from({ length: 50 }, () => engine.chats()));
    assert.equal(calls.length, 1);
  });

  it("does not let background work hold back a chat being opened", async () => {
    const engine = guarded();
    const quiet = Promise.all(Array.from({ length: 20 }, (_, i) => engine.messages(`q${i}`, { count: 5, quiet: true })));
    const before = clock;
    let openedAt = Infinity;
    await Promise.all([quiet, engine.messages("ana", { count: 50 }).then(() => { openedAt = clock; })]);
    assert.ok(openedAt - before <= 2000, `opened after ${openedAt - before} ms`);
  });

  it("refuses a burst of sends and sends none of them later", async () => {
    const engine = guarded();
    assert.equal(await refused(Array.from({ length: 50 }, (_, i) => engine.send("ana", `m${i}`, "hi"))), 47);
    clock += 10_000;
    assert.equal(calls.length, 3);
    await engine.send("ana", "later", "hi");
    assert.equal(calls.length, 4);
  });

  it("holds a loop to its hourly budget, whatever restarts", async () => {
    for (let i = 0; i < 2000; i += 1) {
      await guarded().send("ana", `m${i}`, "hi").catch(() => {});
      clock += 1000;
    }
    assert.ok(most(60_000) <= 15 && most(3_600_000) <= 120, `${most(60_000)} a minute, ${most(3_600_000)} an hour`);
  });

  it("refuses the same message twice, and a message to many chats", async () => {
    const engine = guarded();
    await engine.send("ana", "m1", "hi");
    clock += 5000;
    await assert.rejects(engine.send("ana", "m1", "hi"), /already sent/);
    for (const chat of ["b", "c", "d", "e"]) {
      await engine.send(chat, `to-${chat}`, "hi");
      clock += 5000;
    }
    await assert.rejects(engine.send("f", "to-f", "hi"), /too many chats/);
    await engine.send("ana", "m2", "hi");
  });

  it("keeps counting the sends when the page's storage is damaged", async () => {
    kept.set("carlos-chats-sends", "not json");
    const engine = guarded();
    await engine.send("ana", "m1", "hi");
    await assert.rejects(engine.send("ana", "m1", "hi"), /already sent/);
  });

  it("is on the engine the page runs, and only the engine and its door name wa-js", async () => {
    let sent = 0;
    const make = /** @type {(wpp: unknown, options: unknown) => import("../src/lib/engine.js").Engine} */ ((0, eval)(ENGINE_SOURCE));
    const engine = make({ chat: { sendTextMessage: async () => { sent += 1; return { ack: 1 }; } } }, options());
    await refused(Array.from({ length: 20 }, (_, i) => engine.send("ana", `m${i}`, "hi")));
    assert.equal(sent, 3);
    const src = new URL("../src/", import.meta.url);
    const naming = readdirSync(src, { recursive: true }).map(String).filter((path) => path.endsWith(".js") && /\bWPP\b/.test(readFileSync(new URL(path, src), "utf8")));
    assert.deepEqual(naming.sort(), ["engine/door.js", "engine/page.js"]);
  });
});
