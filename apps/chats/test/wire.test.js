import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { door } from "../src/engine/door.js";
import { pageEngine } from "../src/lib/page-engine.js";
import { aChat, fakeEngine } from "./fake-engine.js";

const pause = (ms = 0) => new Promise((next) => setTimeout(next, ms));

/** @param {() => boolean} check */
const until = async (check) => {
  for (let i = 0; i < 200 && !check(); i += 1) await pause(2);
  assert.equal(check(), true);
};

let over = false;

const joined = () => {
  const { engine, state } = fakeEngine();
  const calls = /** @type {string[]} */ ([]);
  /** @type {Set<(value: unknown) => void>} */
  const heard = new Set();
  /** @type {((value: any) => void) | null} */
  let page = null;
  const wpp = { isReady: false, isFullReady: false, authenticated: false, code: "", refreshed: 0, idle: () => {} };
  /** @param {unknown} value */
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const load = () => {
    void door(
      { send: (value) => heard.forEach((fn) => fn(copy(value))), onMessage: (fn) => { page = fn; } },
      {
        get isReady() { return wpp.isReady; },
        get isFullReady() { return wpp.isFullReady; },
        on: (/** @type {string} */ name, /** @type {() => void} */ fn) => { if (name === "conn.qrcode_idle") wpp.idle = fn; },
        conn: { isAuthenticated: () => wpp.authenticated, isMainReady: () => true, getAuthCode: async () => wpp.code === "" ? null : { fullCode: wpp.code }, refreshQR: async () => { wpp.refreshed += 1; } },
      },
      engine,
      { sleep: () => over ? new Promise(() => {}) : pause(2) },
    );
  };
  const host = {
    request: async (/** @type {string} */ method, /** @type {unknown[]} */ args = []) => {
      calls.push(method);
      if (method !== "page.send") return null;
      if (page === null) return false;
      page(copy(args[0]));
      return true;
    },
    on: (/** @type {string} */ _name, /** @type {(value: unknown) => void} */ fn) => {
      heard.add(fn);
      return () => heard.delete(fn);
    },
  };
  return { host, wpp, state, load, calls, lose: () => { page = null; } };
};

describe("the wire between the app and WhatsApp's page", () => {
  afterEach(async () => {
    over = true;
    await pause(10);
    over = false;
  });

  it("shows the code to scan, then the syncing, then answers calls", async () => {
    const { host, wpp, state, load } = joined();
    state.chats = [aChat({ id: "ana" })];
    const engine = pageEngine(host, { helloMs: 2 });
    /** @type {string[]} */
    const states = [];
    engine.listen((event) => { if (event.kind === "state") states.push(event.state + event.code); });
    await assert.rejects(engine.chats(), /not there/);
    load();
    await until(() => states.includes("loading"));
    await assert.rejects(engine.chats(), /not ready/);
    wpp.isReady = true;
    await pause(20);
    assert.equal(states.some((one) => one.startsWith("link")), false, "no code yet, so the account is not known to be unlinked");
    wpp.code = "one";
    await until(() => states.includes("linkone"));
    wpp.code = "two";
    await until(() => states.includes("linktwo"));
    wpp.authenticated = true;
    await until(() => states.includes("syncing"));
    wpp.isFullReady = true;
    await engine.ready;
    assert.deepEqual((await engine.chats()).map((row) => row.id), ["ana"]);
    /** @type {string[]} */
    const events = [];
    engine.listen((event) => events.push(event.kind));
    state.tell({ kind: "unread", chat: "ana", unread: 1 });
    assert.deepEqual(events, ["unread"]);
  });

  it("says it is unavailable, and asks nothing more, where carlOS cannot run the page", async () => {
    /** @type {string[]} */
    const asked = [];
    const engine = pageEngine({ request: async (method) => { asked.push(method); return method === "page.open" ? false : null; }, on: () => () => {} }, { helloMs: 2 });
    /** @type {string[]} */
    const states = [];
    engine.listen((event) => { if (event.kind === "state") states.push(event.state); });
    await pause(20);
    assert.deepEqual(states, ["unavailable"]);
    assert.deepEqual(asked, ["page.open"]);
  });

  it("keeps waiting while the page is only not there yet, as on a phone that is slow or offline", async () => {
    /** @type {string[]} */
    const asked = [];
    const engine = pageEngine({ request: async (method) => { asked.push(method); return method === "page.send" ? false : null; }, on: () => () => {} }, { helloMs: 2 });
    /** @type {string[]} */
    const states = [];
    engine.listen((event) => { if (event.kind === "state") states.push(event.state); });
    await until(() => asked.filter((method) => method === "page.send").length > 2);
    assert.deepEqual(states, []);
    await engine.close();
  });

  it("answers only the calls it lists, and carries an error's words", async () => {
    const { host, wpp, state, load } = joined();
    Object.assign(wpp, { isReady: true, isFullReady: true, authenticated: true });
    load();
    const engine = pageEngine(host, { helloMs: 2 });
    await engine.ready;
    state.fail = true;
    await assert.rejects(engine.send("ana", "1", "hi"), /no connection/);
    /** @type {any[]} */
    const answers = [];
    host.on("page.message", (value) => answers.push(value));
    for (const name of ["listen", "constructor", "logout"]) await host.request("page.send", [{ kind: "call", id: name, name, args: [] }]);
    await pause(5);
    assert.deepEqual(answers.map((one) => one.error), Array.from({ length: 3 }, () => "the engine has no such call"));
  });

  it("fails what was asked when the page starts over, and waits for it again", async () => {
    const { host, wpp, load, state } = joined();
    Object.assign(wpp, { isReady: true, isFullReady: true, authenticated: true });
    load();
    const engine = pageEngine(host, { helloMs: 2, answersMs: 60 });
    await engine.ready;
    /** @type {(value: any) => void} */
    let answer = () => {};
    const real = state.chats;
    Object.defineProperty(state, "chats", { get: () => new Promise((resolve) => { answer = resolve; }) });
    const waiting = engine.chats();
    wpp.isFullReady = false;
    load();
    await assert.rejects(waiting, /started again/);
    answer(real);
    const again = engine.ready;
    let ready = false;
    void again.then(() => { ready = true; });
    await pause(10);
    assert.equal(ready, false);
    wpp.isFullReady = true;
    await again;
    await assert.rejects(engine.chats(), /did not answer/);
  });

  it("asks for a fresh code when WhatsApp stopped giving them, and closes its page", async () => {
    const { host, wpp, load, calls } = joined();
    Object.assign(wpp, { isReady: true, code: "one" });
    load();
    const engine = pageEngine(host, { helloMs: 2 });
    let code = "";
    engine.listen((event) => { if (event.kind === "state") code = event.code; });
    await until(() => code === "one");
    wpp.idle();
    assert.equal(wpp.refreshed, 1, "the last code is dead though it is still told");
    for (let i = 0; i < 9; i += 1) wpp.idle();
    assert.equal(wpp.refreshed, 4, "with nobody there it stops asking");
    await until(() => code === "");
    await host.request("page.send", [{ kind: "hello" }]);
    assert.equal(wpp.refreshed, 5);
    await until(() => code === "one");
    await engine.close();
    assert.equal(calls.at(-1), "page.close");
  });
});
