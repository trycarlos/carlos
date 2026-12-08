import assert from "node:assert/strict";
import test from "node:test";
import { connectHost, hostPort } from "../stores.js";

/** @param {() => boolean} done @param {number} [timeout] */
const until = async (done, timeout = 1000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};

/**
 * @param {(method: string, args?: unknown[]) => Promise<unknown>} answer
 * @returns {{ carlos: { request: (method: string, args?: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void }, changes: (value: unknown) => void, calls: Array<[string, unknown[] | undefined]> }}
 */
const fakeCarlos = (answer) => {
  /** @type {Array<[string, unknown[] | undefined]>} */
  const calls = [];
  /** @type {(value: unknown) => void} */
  let changes = () => {};
  return {
    carlos: {
      request: (method, args) => {
        calls.push([method, args]);
        return answer(method, args);
      },
      on: (name, fn) => {
        assert.equal(name, "stores.event");
        changes = fn;
        return () => {};
      },
    },
    changes: (value) => changes(value),
    calls,
  };
};

test("sends a store frame as stores.request and answers it", async () => {
  const frame = { kind: "request", id: "1", name: "model", payload: { action: "MODEL:QUERY", model: "photo", payload: {} } };
  const fake = fakeCarlos(async (_method, args) => ({ kind: "response", id: /** @type {Record<string, unknown>} */ (args?.[0]).id, ok: true, value: [] }));
  Reflect.set(globalThis, "carlos", fake.carlos);
  try {
    const port = hostPort();
    /** @type {unknown[]} */
    const incoming = [];
    port.addEventListener("message", (event) => incoming.push(event.data));
    port.postMessage(frame);
    await until(() => incoming.length === 1);
    assert.deepEqual(fake.calls[0], ["stores.request", [frame]]);
    assert.deepEqual(incoming[0], { kind: "response", id: "1", ok: true, value: [] });

    fake.changes({ model: "photo", action: "add", row: { id: "a.jpg" } });
    await until(() => incoming.length === 2);
    assert.deepEqual(incoming[1], { kind: "event", event: "modelChanged", value: { model: "photo", action: "add", row: { id: "a.jpg" } } });
  } finally {
    Reflect.deleteProperty(globalThis, "carlos");
  }
});

test("waits for carlos to be injected before it sends", async () => {
  Reflect.deleteProperty(globalThis, "carlos");
  const fake = fakeCarlos(async (_method, args) => ({ kind: "response", id: /** @type {Record<string, unknown>} */ (args?.[0]).id, ok: true, value: { rows: [] } }));
  const port = hostPort();
  /** @type {unknown[]} */
  const incoming = [];
  port.addEventListener("message", (event) => incoming.push(event.data));
  port.postMessage({ kind: "request", id: "7", name: "open", payload: {} });
  assert.equal(fake.calls.length, 0, "nothing is sent yet");
  Reflect.set(globalThis, "carlos", fake.carlos);
  try {
    await until(() => incoming.length === 1);
    assert.deepEqual(fake.calls[0], ["stores.request", [{ kind: "request", id: "7", name: "open", payload: {} }]]);
  } finally {
    Reflect.deleteProperty(globalThis, "carlos");
  }
});

test("connectHost answers the host port a generated src/connect.js expects", () => {
  const port = connectHost();
  assert.equal(typeof port.postMessage, "function");
  assert.equal(typeof port.addEventListener, "function");
});
