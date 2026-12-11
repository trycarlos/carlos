/**
 * @file A phone client for the tests, written on `@carlos/pair`: it carries the pairing and session
 * handshakes over real HTTP to the host, and opens and seals a session's messages. The test itself
 * plays the person and the phone; nothing here is shipped.
 */
import {
  decodeBase64,
  encodeBase64,
  type Bytes,
  type MessageChannel,
  type Session,
} from "@carlos/pair";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const jsonOf = (text: string): Record<string, unknown> => JSON.parse(text) as Record<string, unknown>;

/** A phone's pairing channel: each `send` is one of the three pairing requests. */
export class PairPhone implements MessageChannel {
  private readonly base: string;
  private readonly name: string;
  private readonly incoming: Bytes[] = [];
  private step = 0;
  pairingId = "";

  constructor(base: string, name: string) {
    this.base = base;
    this.name = name;
  }

  async send(bytes: Bytes): Promise<void> {
    const body: Record<string, unknown> = { m: encodeBase64(bytes) };
    if (this.step >= 1) body["pairing"] = this.pairingId;
    if (this.step === 2) body["name"] = this.name;
    const path = this.step === 0 ? "/v2/pair/1" : this.step === 1 ? "/v2/pair/2" : "/v2/pair/3";
    const response = await fetch(this.base + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const answer = jsonOf(await response.text());
    if (response.status !== 200 || typeof answer["m"] !== "string") {
      throw new Error("the pairing request failed: " + response.status + " " + String(answer["message"]));
    }
    if (this.step === 0) this.pairingId = String(answer["pairing"]);
    this.incoming.push(decodeBase64(answer["m"]));
    this.step += 1;
  }

  async receive(): Promise<Bytes> {
    const next = this.incoming.shift();
    if (next === undefined) throw new Error("the phone has no message");
    return next;
  }
}

/** A phone's QR pairing channel: one IK message in, one reply out, over `/v2/pair/qr`. */
export class QrPairPhone implements MessageChannel {
  private readonly base: string;
  private readonly incoming: Bytes[] = [];

  constructor(base: string) {
    this.base = base;
  }

  async send(bytes: Bytes): Promise<void> {
    const response = await fetch(this.base + "/v2/pair/qr", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ m: encodeBase64(bytes) }),
    });
    const answer = jsonOf(await response.text());
    if (response.status !== 200 || typeof answer["m"] !== "string") {
      throw new Error("the pairing request failed: " + response.status + " " + String(answer["message"]));
    }
    this.incoming.push(decodeBase64(answer["m"]));
  }

  async receive(): Promise<Bytes> {
    const next = this.incoming.shift();
    if (next === undefined) throw new Error("the phone has no message");
    return next;
  }
}

/** A phone's session channel: the KK handshake is one `/v2/session` request. */
export class SessionPhone implements MessageChannel {
  private readonly base: string;
  private readonly incoming: Bytes[] = [];
  sessionId = "";

  constructor(base: string) {
    this.base = base;
  }

  async send(bytes: Bytes): Promise<void> {
    const response = await fetch(this.base + "/v2/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ m: encodeBase64(bytes) }),
    });
    const answer = jsonOf(await response.text());
    if (response.status !== 200 || typeof answer["m"] !== "string") {
      throw new Error("the session request failed: " + response.status + " " + String(answer["message"]));
    }
    this.sessionId = String(answer["session"]);
    this.incoming.push(decodeBase64(answer["m"]));
  }

  async receive(): Promise<Bytes> {
    const next = this.incoming.shift();
    if (next === undefined) throw new Error("the phone has no message");
    return next;
  }
}

/** Seal a JSON value with the phone's send direction. */
export const sealJson = async (session: Session, value: unknown): Promise<string> =>
  encodeBase64(await session.send.seal(encoder.encode(JSON.stringify(value))));

/** Open a `{ m }` response body with the phone's receive direction. */
export const openJson = async (session: Session, message: string): Promise<Record<string, unknown>> =>
  jsonOf(decoder.decode(await session.receive.open(decodeBase64(message))));
