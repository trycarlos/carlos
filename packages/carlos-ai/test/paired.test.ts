/**
 * @file Pairing and the paired model against a fake AI host on `node:http`: the same codes, a
 * sealed turn with a call and its result, a session kept and one reopened after the host forgot it,
 * and a tampered line answered as an error.
 */
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import {
  decodeBase64,
  encodeBase64,
  exportPublicKey,
  generateKeyPair,
  pairResponder,
  sessionResponder,
} from "../../carlos-pair/index.ts";
import type { Bytes, KeyPair, MessageChannel, PairResult, Session } from "../../carlos-pair/index.ts";
import { pairWithHost } from "../pairing.ts";
import { pairedHostModel } from "../models.ts";
import type { ModelEvent } from "../models.ts";
import { runTurn } from "../loop.ts";
import type { TurnEvent } from "../loop.ts";
import { toolNamed } from "../tools.ts";
import type { Environment, Tool } from "../tools.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const bodyOf = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
};

const sendJson = (response: ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

/** One side of a handshake spread over several HTTP requests: sent messages queue for `take`. */
class HostChannel implements MessageChannel {
  #incoming: Bytes[] = [];
  #incomingWaiters: ((message: Bytes) => void)[] = [];
  #outgoing: Bytes[] = [];
  #outgoingWaiters: ((message: Bytes) => void)[] = [];

  async send(bytes: Bytes): Promise<void> {
    const waiter = this.#outgoingWaiters.shift();
    if (waiter === undefined) this.#outgoing.push(bytes.slice());
    else waiter(bytes.slice());
  }

  receive(): Promise<Bytes> {
    const ready = this.#incoming.shift();
    if (ready !== undefined) return Promise.resolve(ready);
    return new Promise((resolve) => this.#incomingWaiters.push(resolve));
  }

  push(bytes: Bytes): void {
    const waiter = this.#incomingWaiters.shift();
    if (waiter === undefined) this.#incoming.push(bytes);
    else waiter(bytes);
  }

  take(): Promise<Bytes> {
    const ready = this.#outgoing.shift();
    if (ready !== undefined) return Promise.resolve(ready);
    return new Promise((resolve) => this.#outgoingWaiters.push(resolve));
  }
}

interface TurnIO {
  /** Seal and stream one v1 event. */
  send(event: Record<string, unknown>): Promise<void>;
  /** Wait for the phone's sealed result of a call. */
  result(id: string): Promise<Record<string, unknown>>;
  /** Write a line whose message cannot be opened. */
  tamper(): void;
}

interface FakeHostOptions {
  phoneId: string;
  hostName: string;
  onTurn(body: Record<string, unknown>, io: TurnIO): Promise<void>;
  /** The phone's public key, so sessions work without a pairing first. */
  phoneKey?: Bytes;
}

interface FakeHost {
  url: string;
  phoneId: string;
  staticKey: KeyPair;
  publicKey: string;
  verdict: "waiting" | "paired" | "refused";
  forgetNextTurn: boolean;
  sessionsOpened: number;
  sessionIds: string[];
  turnBodies: Record<string, unknown>[];
  results: Record<string, unknown>[];
  toolBodies: Record<string, unknown>[];
  order: string[];
  closed: boolean;
  code(): Promise<string>;
  close(): Promise<void>;
}

interface HostPairing {
  id: string;
  channel: HostChannel;
  run: Promise<PairResult>;
}

/** A fake v2 host: pairing, sessions, sealed turns and the result relay, over real HTTP. */
const startFakeHost = async (options: FakeHostOptions): Promise<FakeHost> => {
  const staticKey = await generateKeyPair();
  const publicKey = encodeBase64(await exportPublicKey(staticKey.publicKey));
  let knownPhone = options.phoneKey;
  let currentPairing: HostPairing | undefined;
  let forgetNextTurn = false;
  let sessionsOpened = 0;
  const sessions = new Map<string, Session>();
  const resultWaiters = new Map<string, (result: Record<string, unknown>) => void>();
  const sessionIds: string[] = [];
  const turnBodies: Record<string, unknown>[] = [];
  const results: Record<string, unknown>[] = [];
  const toolBodies: Record<string, unknown>[] = [];
  const order: string[] = [];

  const server = createServer(async (request, response) => {
    try {
      const raw = await bodyOf(request);
      const body = recordOf(raw.length === 0 ? {} : JSON.parse(raw));

      if (request.url === "/v2/pair/1") {
        const channel = new HostChannel();
        const run = pairResponder(staticKey, channel);
        run.then(
          (result) => {
            knownPhone = result.remoteStatic;
          },
          () => undefined,
        );
        currentPairing = { id: randomUUID(), channel, run };
        channel.push(decodeBase64(stringOf(body["m"])));
        const second = await channel.take();
        sendJson(response, 200, { pairing: currentPairing.id, m: encodeBase64(second) });
        return;
      }

      if (request.url === "/v2/pair/2" || request.url === "/v2/pair/3") {
        const pairing = currentPairing;
        if (pairing === undefined || pairing.id !== stringOf(body["pairing"])) {
          sendJson(response, 404, { ok: false, message: "no such pairing" });
          return;
        }
        pairing.channel.push(decodeBase64(stringOf(body["m"])));
        const next = await pairing.channel.take();
        sendJson(response, 200, { m: encodeBase64(next) });
        return;
      }

      if (request.url === "/v2/pair/status") {
        const pairing = currentPairing;
        if (pairing === undefined || pairing.id !== stringOf(body["pairing"])) {
          sendJson(response, 404, { ok: false, message: "no such pairing" });
          return;
        }
        if (host.verdict === "paired") {
          sendJson(response, 200, { state: "paired", phone: options.phoneId, host: options.hostName });
        } else {
          sendJson(response, 200, { state: host.verdict });
        }
        return;
      }

      if (request.url === "/v2/session") {
        if (knownPhone === undefined) {
          sendJson(response, 403, { ok: false, message: "unknown phone" });
          return;
        }
        const channel = new HostChannel();
        const run = sessionResponder(staticKey, new Map([[options.phoneId, knownPhone]]), channel);
        channel.push(decodeBase64(stringOf(body["m"])));
        const second = await channel.take();
        let session: Session;
        try {
          session = await run;
        } catch {
          sendJson(response, 403, { ok: false, message: "unknown phone" });
          return;
        }
        const id = randomUUID();
        sessions.set(id, session);
        sessionsOpened += 1;
        sendJson(response, 200, { session: id, m: encodeBase64(second) });
        return;
      }

      if (request.url === "/v2/turn") {
        const id = stringOf(body["session"]);
        const session = sessions.get(id);
        if (session === undefined) {
          sendJson(response, 400, { ok: false, message: "unknown session" });
          return;
        }
        let plain: Bytes;
        try {
          plain = await session.receive.open(decodeBase64(stringOf(body["m"])));
        } catch {
          sendJson(response, 400, { ok: false, message: "the message did not open" });
          return;
        }
        const turnBody = recordOf(JSON.parse(decoder.decode(plain)));
        if (forgetNextTurn) {
          forgetNextTurn = false;
          sessions.delete(id);
          sendJson(response, 400, { ok: false, message: "unknown session" });
          return;
        }
        sessionIds.push(id);
        turnBodies.push(turnBody);
        response.writeHead(200, { "content-type": "application/x-ndjson" });
        const io: TurnIO = {
          async send(event) {
            const sealed = await session.send.seal(encoder.encode(JSON.stringify(event)));
            response.write(JSON.stringify({ m: encodeBase64(sealed) }) + "\n");
          },
          result(resultId) {
            return new Promise((resolve) => resultWaiters.set(`${id}:${resultId}`, resolve));
          },
          tamper() {
            const random = globalThis.crypto.getRandomValues(new Uint8Array(48));
            response.write(JSON.stringify({ m: encodeBase64(random) }) + "\n");
          },
        };
        await options.onTurn(turnBody, io);
        response.end();
        return;
      }

      if (request.url === "/v2/tools") {
        const id = stringOf(body["session"]);
        const session = sessions.get(id);
        if (session === undefined) {
          sendJson(response, 400, { ok: false, message: "unknown session" });
          return;
        }
        let plain: Bytes;
        try {
          plain = await session.receive.open(decodeBase64(stringOf(body["m"])));
        } catch {
          sendJson(response, 400, { ok: false, message: "the message did not open" });
          return;
        }
        order.push("tools");
        toolBodies.push(recordOf(JSON.parse(decoder.decode(plain))));
        const ack = await session.send.seal(encoder.encode(JSON.stringify({ ok: true })));
        sendJson(response, 200, { m: encodeBase64(ack) });
        return;
      }

      if (request.url === "/v2/result") {
        const id = stringOf(body["session"]);
        const session = sessions.get(id);
        if (session === undefined) {
          sendJson(response, 400, { ok: false, message: "unknown session" });
          return;
        }
        let plain: Bytes;
        try {
          plain = await session.receive.open(decodeBase64(stringOf(body["m"])));
        } catch {
          sendJson(response, 400, { ok: false, message: "the message did not open" });
          return;
        }
        const result = recordOf(JSON.parse(decoder.decode(plain)));
        order.push("result");
        results.push(result);
        const waiter = resultWaiters.get(`${id}:${stringOf(result["id"])}`);
        if (waiter !== undefined) {
          resultWaiters.delete(`${id}:${stringOf(result["id"])}`);
          waiter(result);
        }
        const ack = await session.send.seal(encoder.encode(JSON.stringify({ ok: true })));
        sendJson(response, 200, { m: encodeBase64(ack) });
        return;
      }

      if (request.url === "/v2/close") {
        const id = stringOf(body["session"]);
        const session = sessions.get(id);
        if (session === undefined) {
          sendJson(response, 400, { ok: false, message: "unknown session" });
          return;
        }
        await session.receive.open(decodeBase64(stringOf(body["m"])));
        sessions.delete(id);
        host.closed = true;
        const ack = await session.send.seal(encoder.encode(JSON.stringify({ ok: true })));
        sendJson(response, 200, { m: encodeBase64(ack) });
        return;
      }

      sendJson(response, 404, { ok: false, message: "not found" });
    } catch (error) {
      if (!response.headersSent) {
        sendJson(response, 500, { ok: false, message: error instanceof Error ? error.message : String(error) });
      } else {
        response.end();
      }
    }
  });

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address !== null && typeof address !== "string");

  const host: FakeHost = {
    url: `http://127.0.0.1:${address.port}`,
    phoneId: options.phoneId,
    staticKey,
    publicKey,
    verdict: "waiting",
    get forgetNextTurn() {
      return forgetNextTurn;
    },
    set forgetNextTurn(value: boolean) {
      forgetNextTurn = value;
    },
    get sessionsOpened() {
      return sessionsOpened;
    },
    sessionIds,
    turnBodies,
    results,
    toolBodies,
    order,
    closed: false,
    async code() {
      if (currentPairing === undefined) throw new Error("no pairing started");
      return (await currentPairing.run).code;
    },
    async close() {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };

  return host;
};

const tool = (name: string): Tool => {
  const found = toolNamed(name);
  assert.ok(found);
  return found;
};

const fakeEnv = (readings: Record<string, unknown> = {}): Environment & { recorded: { action: string; payload: unknown }[] } => {
  const recorded: { action: string; payload: unknown }[] = [];
  return {
    recorded,
    async act(action, payload) {
      recorded.push({ action, payload });
      return null;
    },
    async contacts() {
      return [];
    },
    async apps() {
      return [];
    },
    async openApp() {
      return;
    },
    async readings() {
      return readings;
    },
  };
};

const collect = async (events: AsyncIterable<TurnEvent>): Promise<TurnEvent[]> => {
  const out: TurnEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
};

describe("pairWithHost", () => {
  it("shows the same code as the host and keeps the key, name, id and address", async () => {
    const host = await startFakeHost({ phoneId: "phone-1", hostName: "test-mac", onTurn: async () => undefined });
    try {
      const staticKey = await generateKeyPair();
      const pairing = await pairWithHost({ url: host.url, name: "Pixel", staticKey, fetch: globalThis.fetch });
      assert.match(pairing.code, /^\d{6}$/);
      assert.equal(pairing.code, await host.code());
      host.verdict = "paired";
      const kept = await pairing.waitUntilPaired();
      assert.equal(kept.hostKey, host.publicKey);
      assert.equal(kept.hostName, "test-mac");
      assert.equal(kept.phoneId, "phone-1");
      assert.equal(kept.url, host.url);
      assert.equal(kept.internet, "");
    } finally {
      await host.close();
    }
  });

  it("rejects with a plain message when the host refuses", async () => {
    const host = await startFakeHost({ phoneId: "phone-1", hostName: "test-mac", onTurn: async () => undefined });
    try {
      const staticKey = await generateKeyPair();
      const pairing = await pairWithHost({ url: host.url, name: "Pixel", staticKey, fetch: globalThis.fetch });
      host.verdict = "refused";
      await assert.rejects(pairing.waitUntilPaired(), /refused/i);
    } finally {
      await host.close();
    }
  });
});

describe("pairedHostModel", () => {
  it("seals a turn, relays a call and its result, and keeps the session", async () => {
    const staticKey = await generateKeyPair();
    const phoneKey = await exportPublicKey(staticKey.publicKey);
    const host = await startFakeHost({
      phoneId: "phone-1",
      hostName: "test-mac",
      phoneKey,
      onTurn: async (body, io) => {
        if (body["text"] === "brighter") {
          await io.send({ type: "text", text: "Hello " });
          await io.send({ type: "call", id: "c1", name: "set_brightness", input: { level: 50 } });
          await io.result("c1");
          await io.send({ type: "text", text: "Done" });
          await io.send({ type: "done" });
        } else {
          await io.send({ type: "text", text: "Again." });
          await io.send({ type: "done" });
        }
      },
    });
    try {
      const hostKey = encodeBase64(await exportPublicKey(host.staticKey.publicKey));
      const model = pairedHostModel({ url: host.url, phoneId: host.phoneId, staticKey, hostKey, agent: "claude", fetch: globalThis.fetch });
      const env = fakeEnv({ brightness: { level: 40 } });

      const first = await collect(runTurn({ text: "brighter", model, tools: [tool("set_brightness")], env, locked: false, confirm: async () => true }));
      assert.deepEqual(first.map((event) => event.type), ["heard", "text", "step", "step", "text", "done"]);
      const steps = first.filter((event): event is Extract<TurnEvent, { type: "step" }> => event.type === "step");
      assert.deepEqual(steps.map((step) => step.status), ["running", "done"]);
      assert.deepEqual(steps[0]?.input, { level: 50 });
      assert.equal(steps[1]?.text, "Brightness set to 50%.");
      assert.deepEqual(env.recorded, [{ action: "device.setBrightness", payload: { level: 50 } }]);
      assert.deepEqual(host.turnBodies[0]?.["text"], "brighter");
      assert.deepEqual(host.results, [{ id: "c1", text: "Brightness set to 50%.", isError: false }]);

      await collect(runTurn({ text: "again", model, tools: [tool("set_brightness")], env, locked: false, confirm: async () => true }));
      assert.equal(host.sessionsOpened, 1, "the second turn reused the session");
      assert.equal(host.sessionIds.length, 2);
      assert.equal(host.sessionIds[0], host.sessionIds[1]);

      host.forgetNextTurn = true;
      const third = await collect(runTurn({ text: "again", model, tools: [tool("set_brightness")], env, locked: false, confirm: async () => true }));
      assert.equal(third[third.length - 1]?.type, "done");
      assert.equal(host.sessionsOpened, 2, "the forgotten session was reopened once");
      assert.notEqual(host.sessionIds[1], host.sessionIds[2]);

      await model.close?.();
      assert.equal(host.closed, true);
    } finally {
      await host.close();
    }
  });

  it("posts the changed tools over the sealed wire before the call's result", async () => {
    const staticKey = await generateKeyPair();
    const phoneKey = await exportPublicKey(staticKey.publicKey);
    const host = await startFakeHost({
      phoneId: "phone-1",
      hostName: "test-mac",
      phoneKey,
      onTurn: async (_body, io) => {
        await io.send({ type: "call", id: "c1", name: "set_brightness", input: { level: 50 } });
        await io.result("c1");
        await io.send({ type: "done" });
      },
    });
    try {
      const hostKey = encodeBase64(await exportPublicKey(host.staticKey.publicKey));
      const model = pairedHostModel({ url: host.url, phoneId: host.phoneId, staticKey, hostKey, agent: "claude", fetch: globalThis.fetch });
      const current = [tool("set_brightness")];
      const runTool = async (): Promise<{ text: string }> => {
        current.push(tool("set_volume"));
        return { text: "Brightness set to 50%." };
      };
      for await (const _event of model.turn("brighter", () => current, runTool)) {
        // drain
      }
      assert.deepEqual(host.order, ["tools", "result"], "the new list went before the result");
      const sent = Array.isArray(host.toolBodies[0]?.["tools"]) ? host.toolBodies[0]["tools"] : [];
      assert.deepEqual(sent.map((entry) => recordOf(entry)["name"]), ["set_brightness", "set_volume"]);
    } finally {
      await host.close();
    }
  });

  it("answers a tampered line as an error event, not a crash", async () => {
    const staticKey = await generateKeyPair();
    const phoneKey = await exportPublicKey(staticKey.publicKey);
    const host = await startFakeHost({
      phoneId: "phone-1",
      hostName: "test-mac",
      phoneKey,
      onTurn: async (_body, io) => {
        await io.send({ type: "text", text: "before" });
        io.tamper();
        await io.send({ type: "text", text: "after" });
        await io.send({ type: "done" });
      },
    });
    try {
      const hostKey = encodeBase64(await exportPublicKey(host.staticKey.publicKey));
      const model = pairedHostModel({ url: host.url, phoneId: host.phoneId, staticKey, hostKey, agent: "claude", fetch: globalThis.fetch });
      const events: ModelEvent[] = [];
      for await (const event of model.turn("tamper", [], async () => ({ text: "" }))) events.push(event);
      assert.ok(events.some((event) => event.type === "error"), "the tampered line became an error event");
      assert.equal(events[events.length - 1]?.type, "error");
      assert.equal(events.some((event) => event.type === "done"), false);
    } finally {
      await host.close();
    }
  });
});
