/**
 * @file Pairing by a QR link against a fake AI host on `node:http`: the whole IK exchange over one
 * request, the phone's name the host read, a wrong secret refused with its message, a malformed
 * link sent nowhere, and the session the result then opens.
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
  newPairSecret,
  pairLink,
  qrPairResponder,
  sessionResponder,
} from "../../carlos-pair/index.ts";
import type { Bytes, KeyPair, MessageChannel, Session } from "../../carlos-pair/index.ts";
import { pairWithLink } from "../pairing.ts";
import { PairedSession } from "../session.ts";
import { pairedHostModel } from "../models.ts";
import type { ModelEvent } from "../models.ts";

const encoder = new TextEncoder();

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const bytesEqual = (left: Bytes, right: Bytes): boolean =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const bodyOf = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
};

const sendJson = (response: ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

/** One side of a handshake spread over HTTP requests: sent messages queue for `take`. */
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

interface FakeHostOptions {
  phoneId: string;
  hostName: string;
  internet?: string;
}

interface FakeHost {
  url: string;
  secret: Bytes;
  phoneId: string;
  hostName: string;
  publicKey: string;
  readonly phoneName: string | undefined;
  readonly requests: number;
  link(): string;
  close(): Promise<void>;
}

/** A fake host that pairs by a link and then answers one sealed turn over a Noise KK session. */
const startFakeHost = async (options: FakeHostOptions): Promise<FakeHost> => {
  const staticKey: KeyPair = await generateKeyPair();
  const publicKey = encodeBase64(await exportPublicKey(staticKey.publicKey));
  const secret = newPairSecret();
  let knownPhone: Bytes | undefined;
  let phoneName: string | undefined;
  let requests = 0;
  const sessions = new Map<string, Session>();

  const server = createServer(async (request, response) => {
    try {
      requests += 1;
      const raw = await bodyOf(request);
      const body = recordOf(raw.length === 0 ? {} : JSON.parse(raw));

      if (request.url === "/v2/pair/qr") {
        const channel = new HostChannel();
        const accept = async (candidate: Bytes, name: string): Promise<{ phone: string; host: string; internet: string } | null> => {
          if (!bytesEqual(candidate, secret)) return null;
          phoneName = name;
          return { phone: options.phoneId, host: options.hostName, internet: options.internet ?? "" };
        };
        const run = qrPairResponder(staticKey, accept, channel);
        channel.push(decodeBase64(stringOf(body["m"])));
        let second: Bytes;
        try {
          second = await Promise.race([
            channel.take(),
            run.then(() => {
              throw new Error("the pairing ended without a reply");
            }),
          ]);
        } catch {
          sendJson(response, 403, { ok: false, message: "the secret is wrong" });
          return;
        }
        knownPhone = (await run).remoteStatic;
        sendJson(response, 200, { m: encodeBase64(second) });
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
        sendJson(response, 200, { session: id, m: encodeBase64(second) });
        return;
      }

      if (request.url === "/v2/turn") {
        const session = sessions.get(stringOf(body["session"]));
        if (session === undefined) {
          sendJson(response, 400, { ok: false, message: "unknown session" });
          return;
        }
        try {
          await session.receive.open(decodeBase64(stringOf(body["m"])));
        } catch {
          sendJson(response, 400, { ok: false, message: "the message did not open" });
          return;
        }
        response.writeHead(200, { "content-type": "application/x-ndjson" });
        const text = await session.send.seal(encoder.encode(JSON.stringify({ type: "text", text: "Hello" })));
        response.write(JSON.stringify({ m: encodeBase64(text) }) + "\n");
        const done = await session.send.seal(encoder.encode(JSON.stringify({ type: "done" })));
        response.write(JSON.stringify({ m: encodeBase64(done) }) + "\n");
        response.end();
        return;
      }

      if (request.url === "/v2/endpoints") {
        const session = sessions.get(stringOf(body["session"]));
        if (session === undefined) {
          sendJson(response, 404, { ok: false, message: "no such session" });
          return;
        }
        await session.receive.open(decodeBase64(stringOf(body["m"])));
        const sealed = await session.send.seal(encoder.encode(JSON.stringify({ internet: "http://pc.trycarlos.dev:8765" })));
        sendJson(response, 200, { m: encodeBase64(sealed) });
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
    secret,
    phoneId: options.phoneId,
    hostName: options.hostName,
    publicKey,
    get phoneName() {
      return phoneName;
    },
    get requests() {
      return requests;
    },
    link() {
      return pairLink({ address: host.url, hostKey: decodeBase64(publicKey), secret, hostName: options.hostName });
    },
    async close() {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };

  return host;
};

const collect = async (events: AsyncIterable<ModelEvent>): Promise<ModelEvent[]> => {
  const out: ModelEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
};

describe("pairWithLink", () => {
  it("pairs over one request and keeps the key, name, id and address", async () => {
    const host = await startFakeHost({ phoneId: "phone-1", hostName: "test-mac", internet: "http://pc.trycarlos.dev:8765" });
    try {
      const staticKey = await generateKeyPair();
      const result = await pairWithLink({ link: host.link(), name: "Pixel", staticKey, fetch: globalThis.fetch });
      assert.deepEqual(result, {
        hostKey: host.publicKey,
        hostName: "test-mac",
        phoneId: "phone-1",
        url: host.url,
        internet: "http://pc.trycarlos.dev:8765",
      });
      const sealed = new PairedSession({ url: result.url, phoneId: result.phoneId, staticKey, hostKey: result.hostKey, fetch: globalThis.fetch });
      assert.deepEqual(await sealed.endpoints(), { internet: "http://pc.trycarlos.dev:8765" });
      await sealed.close();
      assert.equal(host.phoneName, "Pixel", "the host read the phone's name");

      const model = pairedHostModel({
        url: result.url,
        phoneId: result.phoneId,
        staticKey,
        hostKey: result.hostKey,
        agent: "claude",
        hostName: result.hostName,
        fetch: globalThis.fetch,
      });
      const events = await collect(model.turn("hello", [], async () => ({ text: "" })));
      assert.deepEqual(events.map((event) => event.type), ["text", "done"]);
      assert.equal(events[0]?.type === "text" ? events[0].text : "", "Hello");
    } finally {
      await host.close();
    }
  });

  it("rejects with the host's message when the secret is wrong", async () => {
    const host = await startFakeHost({ phoneId: "phone-1", hostName: "test-mac" });
    try {
      const staticKey = await generateKeyPair();
      const link = pairLink({
        address: host.url,
        hostKey: decodeBase64(host.publicKey),
        secret: newPairSecret(),
        hostName: "test-mac",
      });
      await assert.rejects(
        pairWithLink({ link, name: "Pixel", staticKey, fetch: globalThis.fetch }),
        /the secret is wrong/,
      );
    } finally {
      await host.close();
    }
  });

  it("rejects a malformed link without sending a request", async () => {
    const host = await startFakeHost({ phoneId: "phone-1", hostName: "test-mac" });
    try {
      const staticKey = await generateKeyPair();
      let requests = 0;
      const countingFetch: typeof globalThis.fetch = (input, init) => {
        requests += 1;
        return globalThis.fetch(input, init);
      };
      await assert.rejects(
        pairWithLink({ link: "not a pairing link", name: "Pixel", staticKey, fetch: countingFetch }),
        /not a carlOS pairing code/i,
      );
      assert.equal(requests, 0);
      assert.equal(host.requests, 0);
    } finally {
      await host.close();
    }
  });
});
