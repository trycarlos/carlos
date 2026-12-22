import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { relayFetch, useRelayBackend } from "../src/lib/carlos-relay.js";

/** @import { AiEvent } from "../../backend/contract.ts" */

/**
 * A fake backend with the relay's calls and its `ai` event.
 * @param {{ request?: (url: string, path: string, body: string) => Promise<{ status: number, body: string }>, open?: (url: string, path: string, body: string) => Promise<string> }} [options]
 */
const fake = (options = {}) => {
  /** @type {{ name: string, args: unknown[] }[]} */
  const calls = [];
  /** @type {Set<(value: AiEvent) => void>} */
  const listeners = new Set();
  const backend = {
    call: {
      /** @param {string} body */
      async aiSessionNotices(body) {
        calls.push({ name: "aiSessionNotices", args: [body] });
        return { status: 200, body: "" };
      },
      /** @param {string} url @param {string} path @param {string} body */
      async aiRequest(url, path, body) {
        calls.push({ name: "aiRequest", args: [url, path, body] });
        return options.request !== undefined ? options.request(url, path, body) : { status: 200, body: "" };
      },
      /** @param {string} url @param {string} path @param {string} body */
      async aiOpen(url, path, body) {
        calls.push({ name: "aiOpen", args: [url, path, body] });
        return options.open !== undefined ? options.open(url, path, body) : "a1";
      },
      /** @param {string} id */
      async aiCancel(id) {
        calls.push({ name: "aiCancel", args: [id] });
      },
    },
    /** @param {string} name @param {(value: AiEvent) => void} fn */
    on(name, fn) {
      assert.equal(name, "ai");
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  /** @param {AiEvent} value */
  const emit = (value) => {
    for (const fn of [...listeners]) fn(value);
  };
  return { backend, calls, emit, listeners };
};

/**
 * @param {Response} response
 * @returns {ReadableStream<Uint8Array>}
 */
const bodyOf = (response) => {
  if (response.body === null) throw new Error("the response has no body");
  return response.body;
};

/**
 * @param {ReadableStream<Uint8Array>} body
 * @returns {Promise<string>}
 */
const readAll = async (body) => {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    text += decoder.decode(chunk.value, { stream: true });
  }
  return text + decoder.decode();
};

describe("relayFetch", () => {
  it("streams a turn's lines through the Response's reader", async () => {
    const { backend, calls, emit } = fake();
    useRelayBackend(backend);
    const response = await relayFetch("http://192.168.1.5:8765/v2/turn", { method: "POST", body: '{"m":"x"}' });
    assert.equal(response.status, 200);
    const body = bodyOf(response);
    emit({ id: "a1", line: '{"m":"a"}' });
    emit({ id: "a1", line: '{"m":"b"}' });
    emit({ id: "a1", end: true, status: 200 });
    assert.equal(await readAll(body), '{"m":"a"}\n{"m":"b"}\n');
    assert.deepEqual(calls[0], { name: "aiOpen", args: ["http://192.168.1.5:8765", "/v2/turn", '{"m":"x"}'] });
  });

  it("answers another path with the request's status and body", async () => {
    const { backend, calls } = fake({ request: async () => ({ status: 201, body: '{"ok":true}' }) });
    useRelayBackend(backend);
    const response = await relayFetch("http://192.168.1.5:8765/v2/pair/1", { method: "POST", body: '{"m":"x"}' });
    assert.equal(response.status, 201);
    assert.equal(await response.text(), '{"ok":true}');
    assert.deepEqual(calls[0], { name: "aiRequest", args: ["http://192.168.1.5:8765", "/v2/pair/1", '{"m":"x"}'] });
  });

  it("rejects as fetch does when the backend cannot reach the host", async () => {
    const { backend } = fake({ request: async () => { throw new Error("connect ECONNREFUSED 192.168.1.5:8765"); } });
    useRelayBackend(backend);
    await assert.rejects(relayFetch("http://192.168.1.5:8765/v2/tasks", { method: "POST", body: "{}" }), (error) => error instanceof TypeError && /ECONNREFUSED/.test(error.message));
  });

  it("cancels the backend's stream when the reader cancels", async () => {
    const { backend, calls, emit } = fake();
    useRelayBackend(backend);
    const response = await relayFetch("http://192.168.1.5:8765/v2/turn", { method: "POST", body: "{}" });
    const body = bodyOf(response);
    emit({ id: "a1", line: '{"m":"a"}' });
    const reader = body.getReader();
    const first = await reader.read();
    assert.equal(new TextDecoder().decode(first.value ?? new Uint8Array()), '{"m":"a"}\n');
    await reader.cancel();
    assert.deepEqual(calls.find((call) => call.name === "aiCancel"), { name: "aiCancel", args: ["a1"] });
  });

  it("errors the reader on the stream's error", async () => {
    const { backend, emit } = fake();
    useRelayBackend(backend);
    const response = await relayFetch("http://192.168.1.5:8765/v2/turn", { method: "POST", body: "{}" });
    const reader = bodyOf(response).getReader();
    emit({ id: "a1", end: true, status: 500, error: "the AI host answered 500" });
    await assert.rejects(reader.read(), /answered 500/);
  });
});
