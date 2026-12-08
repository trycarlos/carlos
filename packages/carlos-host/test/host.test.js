import assert from "node:assert/strict";
import test from "node:test";
import { follow, isLines, isMusic, lightThemeOf, whenCarlos } from "../index.js";
import { installDevCarlos } from "../dev.js";

/**
 * @returns {{
 *   sent: Record<string, unknown>[],
 *   postMessage: (message: unknown) => void,
 *   addEventListener: (type: string, fn: (event: { data: unknown }) => void) => void,
 *   removeEventListener: (type: string, fn: (event: { data: unknown }) => void) => void,
 *   receive: (message: unknown) => void,
 * }}
 */
const fakePort = () => {
  /** @type {Set<(event: { data: unknown }) => void>} */
  const listeners = new Set();
  /** @type {Record<string, unknown>[]} */
  const sent = [];
  return {
    sent,
    postMessage: (message) => {
      sent.push(/** @type {Record<string, unknown>} */ (message));
    },
    addEventListener: (type, fn) => {
      if (type === "message") listeners.add(fn);
    },
    removeEventListener: (type, fn) => {
      if (type === "message") listeners.delete(fn);
    },
    receive: (message) => {
      for (const fn of [...listeners]) fn({ data: message });
    },
  };
};

/**
 * @param {unknown} initial
 * @returns {import("@lightstart/rpc").MirrorSignal<unknown>}
 */
const signalOf = (initial) => {
  let current = initial;
  /** @type {Set<(value: unknown) => void>} */
  const subscribers = new Set();
  return {
    get value() {
      return current;
    },
    set value(next) {
      current = next;
      for (const fn of [...subscribers]) fn(current);
    },
    peek: () => current,
    subscribe: (fn) => {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
  };
};

/** @param {() => boolean} done @param {number} [timeout] */
const until = async (done, timeout = 1000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};

test("checks the shapes carlOS sends", () => {
  assert.equal(isLines([{ kind: "next", label: "Next", text: "Flat", detail: "" }]), true);
  assert.equal(isLines([{ text: "no label" }]), false);
  assert.equal(isMusic({ title: "A", position: 3 }), true);
  assert.equal(isMusic({ title: "A" }), false);
});

test("waits for the client, and gives up after a while", async () => {
  assert.equal(await whenCarlos(30), null);
});

test("sends a request over the client's port and settles on its response", async () => {
  const port = fakePort();
  Reflect.set(globalThis, "carlos", { port });
  try {
    const carlos = await whenCarlos(30);
    assert.notEqual(carlos, null);
    const info = port.sent.find((frame) => frame["kind"] === "request" && frame["name"] === "app.info");
    assert.deepEqual(info, { kind: "request", id: "0", name: "app.info", payload: [] });
    port.receive({ kind: "response", id: info?.["id"], ok: true, value: { id: "notes", name: "Notes" } });
    assert.deepEqual(await carlos?.ready, { id: "notes", name: "Notes" });
    const pending = carlos?.request("system.network", []);
    const request = port.sent.find((frame) => frame["kind"] === "request" && frame["name"] === "system.network");
    assert.deepEqual(request, { kind: "request", id: "1", name: "system.network", payload: [] });
    port.receive({ kind: "response", id: request?.["id"], ok: true, value: { online: true } });
    assert.deepEqual(await pending, { online: true });
    assert.notEqual(carlos?.port, undefined);
  } finally {
    Reflect.deleteProperty(globalThis, "carlos");
  }
});

test("follows a mirrored value, dropping one of the wrong shape", async () => {
  const port = fakePort();
  Reflect.set(globalThis, "carlos", { port });
  try {
    const carlos = await whenCarlos(30);
    assert.notEqual(carlos, null);
    const info = port.sent.find((frame) => frame["kind"] === "request" && frame["name"] === "app.info");
    port.receive({ kind: "response", id: info?.["id"], ok: true, value: { capabilities: [] } });
    await carlos?.ready;
    const lines = signalOf(/** @type {unknown[]} */ ([]));
    const stop = follow("lock.lines", lines);
    assert.deepEqual(port.sent.find((frame) => frame["kind"] === "hello"), { kind: "hello", signal: "lock.lines" });
    port.receive({ kind: "mirror", signal: "lock.lines", value: [{ kind: "a", label: "A", text: "", detail: "" }] });
    assert.equal(/** @type {unknown[]} */ (lines.value).length, 1);
    port.receive({ kind: "mirror", signal: "lock.lines", value: [{ text: "no label" }] });
    assert.equal(/** @type {unknown[]} */ (lines.value).length, 1, "the bad value never reached the signal");
    port.receive({ kind: "mirror", signal: "lock.lines", value: [] });
    assert.deepEqual(lines.value, []);
    stop();
    port.receive({ kind: "mirror", signal: "lock.lines", value: [{ kind: "b", label: "B", text: "", detail: "" }] });
    assert.deepEqual(lines.value, [], "the stop stops the mirror");
  } finally {
    Reflect.deleteProperty(globalThis, "carlos");
  }
});

test("the dev stand-in serves the table and answers over rpc", async () => {
  const dev = installDevCarlos({ id: "lock-mustache", name: "Mustache" });
  assert.notEqual(dev, null);
  try {
    const carlos = await whenCarlos(30);
    assert.notEqual(carlos, null);
    const info = await carlos?.request("app.info");
    assert.equal(info?.name, "Mustache");
    assert.equal(info?.window, "dev-window");
    assert.equal(info?.resumed, false);
    assert.equal(await carlos?.request("lock.unlock"), "open");
    const lines = signalOf(/** @type {unknown[]} */ ([]));
    const stop = follow("lock.lines", lines);
    await until(() => /** @type {unknown[]} */ (lines.value).length > 0);
    const first = /** @type {Record<string, unknown>[]} */ (lines.value)[0];
    assert.equal(first["label"], "Messages");
    dev?.emit("lock.lines", [{ kind: "a", label: "A", text: "", detail: "" }]);
    await until(() => /** @type {unknown[]} */ (lines.value).length === 1 && /** @type {Record<string, unknown>[]} */ (lines.value)[0]?.["label"] === "A");
    stop();
    dev?.close();
  } finally {
    Reflect.deleteProperty(globalThis, "carlos");
  }
});

test("the dev stand-in answers the injected window and whether it is resumed", async () => {
  Reflect.set(globalThis, "__carlosDev", { window: "w1", resumed: true });
  const dev = installDevCarlos({ id: "notes", name: "Notes" });
  assert.notEqual(dev, null);
  try {
    const carlos = await whenCarlos(30);
    assert.notEqual(carlos, null);
    const info = await carlos?.request("app.info");
    assert.equal(info?.window, "w1");
    assert.equal(info?.resumed, true);
  } finally {
    dev?.close();
    Reflect.deleteProperty(globalThis, "__carlosDev");
  }
});

test("a look's theme becomes a Light theme object", () => {
  const theme = lightThemeOf({ id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8", inkDim: "#dad8d6", accent: "#f3ead8", font: "Selawik", fontUrl: "" });
  const colours = { canvas: { background: "#2457c5" }, text: { color: "#f3ead8", secondary: "#dad8d6" }, color: { primary: "#f3ead8" } };
  assert.deepEqual(theme, { name: "carlos-cobalt", ...colours, dark: colours });
});
