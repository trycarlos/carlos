/**
 * @file The engine as the app reaches it on carlOS: WhatsApp Web runs in the app's companion page
 * (`page` in app.json), and each call goes to the script there and comes back as a message. When
 * the page starts over, the calls it had not answered fail and `ready` waits again. Where carlOS
 * cannot run the page at all (in a browser tab) the state is `unavailable` and nothing more is asked.
 */
import { CALLS } from "./engine.js";

/** @import { Engine, EngineEvent } from "./engine.js" */

/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void }} Host */

const ANSWERS_MS = 90_000;
const HELLO_MS = 1000;

/**
 * @param {Host} host carlOS
 * @param {{ answersMs?: number, helloMs?: number }} [options]
 * @returns {Engine & { close: () => Promise<void> }}
 */
export const pageEngine = (host, options = {}) => {
  /** @type {Set<(event: EngineEvent) => void>} */
  const listeners = new Set();
  /** @type {Map<number, { done: (value: any) => void, fail: (error: Error) => void, timer: ReturnType<typeof setTimeout> }>} */
  const asked = new Map();
  let made = 0;
  let heard = false;
  /** @type {string} */
  let state = "loading";
  let becameReady = () => {};
  /** @type {Promise<void>} */
  let ready = new Promise((resolve) => { becameReady = resolve; });

  /** @param {EngineEvent} event */
  const tell = (event) => listeners.forEach((listener) => listener(event));

  /** @param {{ state: import("./engine.js").EngineState, code: string }} told */
  const reached = (told) => {
    if (told.state === "ready") becameReady();
    else if (state === "ready") ready = new Promise((resolve) => { becameReady = resolve; });
    if (told.state === "loading")
      for (const [id, { fail, timer }] of asked) {
        clearTimeout(timer);
        asked.delete(id);
        fail(new Error("WhatsApp started again"));
      }
    state = told.state;
    tell({ kind: "state", state: told.state, code: told.code });
  };

  const off = host.on("page.message", (value) => {
    const message = /** @type {any} */ (value);
    if (message?.kind === "state") {
      heard = true;
      reached(message);
    } else if (message?.kind === "event") tell(message.event);
    else if (message?.kind === "answer") {
      const call = asked.get(message.id);
      if (call === undefined) return;
      clearTimeout(call.timer);
      asked.delete(message.id);
      if (typeof message.error === "string") call.fail(new Error(message.error));
      else call.done(message.value);
    }
  });

  const greet = async () => {
    if (await host.request("page.open") === false) {
      reached({ state: "unavailable", code: "" });
      return;
    }
    for (let wait = options.helloMs ?? HELLO_MS; !heard; wait = Math.min(10_000, wait * 2)) {
      await host.request("page.send", [{ kind: "hello" }]);
      await new Promise((next) => setTimeout(next, wait));
    }
  };
  greet().catch((error) => console.warn("[chats] WhatsApp's page was not opened", error));

  /** @param {string} name @param {unknown[]} args @returns {Promise<any>} */
  const call = (name, args) => new Promise((done, fail) => {
    const id = made += 1;
    const timer = setTimeout(() => {
      asked.delete(id);
      fail(new Error("WhatsApp did not answer"));
    }, options.answersMs ?? ANSWERS_MS);
    asked.set(id, { done, fail, timer });
    const refuse = (/** @type {unknown} */ error) => {
      clearTimeout(timer);
      if (asked.delete(id)) fail(error instanceof Error ? error : new Error(String(error)));
    };
    host.request("page.send", [{ kind: "call", id, name, args }]).then((taken) => {
      if (taken !== true) refuse(new Error("WhatsApp's page is not there"));
    }, refuse);
  });

  const calls = /** @type {Omit<Engine, "ready" | "listen">} */ (Object.fromEntries(CALLS.map((name) => [name, (/** @type {unknown[]} */ ...args) => call(name, args)])));

  return {
    ...calls,
    get ready() {
      return ready;
    },
    listen: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    close: async () => {
      off();
      heard = true;
      await host.request("page.close");
    },
  };
};
