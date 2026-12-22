/**
 * @file The v2 conversation: a paired phone opens a KK session through `/v2/session`, and every
 * turn, result, cancel and close inside it carries a sealed message. The turns themselves are the
 * v1 ones from `sessions.ts`, with each event sealed and the session event left out, because the
 * v2 session id is the conversation.
 */
import { randomUUID } from "node:crypto";
import type { ServerResponse } from "node:http";
import { recordOf, str } from "@lightstart/lib/json.ts";
import {
  decodeBase64,
  encodeBase64,
  sessionResponder,
  type Bytes,
  type Channel,
  type KeyPair,
  type Session,
} from "@carlos/pair";
import { HttpChannel } from "./channel.ts";
import { answerLinkRequest, answerTaskRequest, type Hub } from "./lightcode-hub.ts";
import { answerSessionRequest } from "./session-ops.ts";
import { parseTools, parseTurn } from "./turn.ts";
import type { PhoneStore } from "./pairing.ts";
import type { HostSessions } from "./sessions.ts";

/** What `SecureSessions` takes. */
export interface SecureOptions {
  /** The host's static key. */
  hostKey: KeyPair;
  /** The paired phones, whose keys authenticate the session. */
  phones: PhoneStore;
  /** The v1 turn machinery the v2 turns reuse. */
  sessions: HostSessions;
  /** lightcode's hub, for the tasks and links routes. */
  hub: Hub;
  /** How long a v2 session may sit unused before it is forgotten (default ten minutes). */
  idleMs?: number;
  /** The host's name told in a snapshot answer. */
  hostName?: string;
  /** The host's internet address told through the sealed endpoints op, or "". */
  internet?: string;
}

/** A request's answer when it is a small JSON body rather than a stream. */
export interface SecureReply {
  status: number;
  body: unknown;
}

/** One direction of work run one at a time, so counters and nonces cannot interleave. */
class Serial {
  private tail: Promise<void> = Promise.resolve();

  run<T>(work: () => Promise<T>): Promise<T> {
    const result = this.tail.then(work, work);
    this.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}

interface ActiveSession {
  readonly id: string;
  readonly send: Channel;
  readonly receive: Channel;
  readonly sendLock: Serial;
  readonly receiveLock: Serial;
  idle: ReturnType<typeof setTimeout> | null;
}

const IDLE_MS = 600_000;

const sendJson = (res: ServerResponse, status: number, value: unknown): void => {
  if (res.headersSent) {
    res.end();
    return;
  }
  const body = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "content-length": Buffer.byteLength(body) });
  res.end(body);
};

/**
 * A `ServerResponse` the v1 turn writes to, which seals each event and sends it as one NDJSON
 * line `{ m }`; the opening `session` event is dropped, as the v2 session is the conversation.
 */
class SealedResponse {
  private readonly res: ServerResponse;
  private readonly seal: (plaintext: Bytes) => Promise<Bytes>;
  private tail: Promise<void> = Promise.resolve();
  private ended = false;

  constructor(res: ServerResponse, seal: (plaintext: Bytes) => Promise<Bytes>) {
    this.res = res;
    this.seal = seal;
  }

  writeHead(status: number, headers: Record<string, string | number>): void {
    this.res.writeHead(status, headers);
  }

  flushHeaders(): void {
    this.res.flushHeaders();
  }

  write(chunk: string): boolean {
    this.tail = this.tail.then(() => this.writeChunk(chunk)).catch(() => this.endNow());
    return true;
  }

  end(): void {
    if (this.ended) return;
    this.ended = true;
    this.tail = this.tail.then(() => this.endNow()).catch(() => this.endNow());
  }

  on(event: string, listener: (...args: never[]) => void): this {
    this.res.on(event, listener as (...args: unknown[]) => void);
    return this;
  }

  asResponse(): ServerResponse {
    return this as unknown as ServerResponse;
  }

  private async writeChunk(chunk: string): Promise<void> {
    for (const line of chunk.split("\n")) {
      if (line.length === 0) continue;
      const event = JSON.parse(line) as Record<string, unknown>;
      if (event["type"] === "session") continue;
      const sealed = await this.seal(new TextEncoder().encode(JSON.stringify(event)));
      if (!this.res.writableEnded) this.res.write(JSON.stringify({ m: encodeBase64(sealed) }) + "\n");
    }
  }

  private endNow(): void {
    if (!this.res.writableEnded) this.res.end();
  }
}

const failure = (error: unknown): SecureReply => {
  const message = error instanceof Error ? error.message : String(error);
  const status = message === "unknown phone" ? 403 : 400;
  return { status, body: { ok: false, message } };
};

/** The v2 sessions, their sealed turns, and the idle time after which one is forgotten. */
export class SecureSessions {
  private readonly hostKey: KeyPair;
  private readonly phones: PhoneStore;
  private readonly sessions: HostSessions;
  private readonly hub: Hub;
  private readonly idleMs: number;
  private readonly hostName: string;
  private readonly internet: string;
  private readonly active = new Map<string, ActiveSession>();

  constructor(options: SecureOptions) {
    this.hostKey = options.hostKey;
    this.phones = options.phones;
    this.sessions = options.sessions;
    this.hub = options.hub;
    this.idleMs = options.idleMs ?? IDLE_MS;
    this.hostName = options.hostName ?? "";
    this.internet = options.internet ?? "";
  }

  /** Answer `/v2/session`: run KK with the known phones and return the new session id. */
  async open(body: Record<string, unknown>): Promise<SecureReply> {
    let message: Bytes;
    try {
      message = decodeBase64(str(body["m"]));
    } catch {
      return { status: 400, body: { ok: false, message: "the message is not base64" } };
    }
    const channel = new HttpChannel();
    const completion = sessionResponder(this.hostKey, this.phones.known(), channel);
    completion.catch((error: unknown) => channel.fail(error instanceof Error ? error : new Error(String(error))));
    channel.push(message);
    let reply: Bytes;
    try {
      reply = await channel.take();
    } catch (error: unknown) {
      return failure(error);
    }
    let session: Session;
    try {
      session = await completion;
    } catch (error: unknown) {
      return failure(error);
    }
    const id = randomUUID();
    const active: ActiveSession = {
      id,
      send: session.send,
      receive: session.receive,
      sendLock: new Serial(),
      receiveLock: new Serial(),
      idle: null,
    };
    this.active.set(id, active);
    this.touch(active);
    return { status: 200, body: { session: id, m: encodeBase64(reply) } };
  }

  /** Answer `/v2/turn`: open the turn body, run the v1 turn, and seal each of its events. */
  async turn(body: Record<string, unknown>, res: ServerResponse): Promise<void> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) {
      sendJson(res, 404, { ok: false, message: "no such session" });
      return;
    }
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") {
      sendJson(res, 400, { ok: false, message: plaintext });
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      sendJson(res, 400, { ok: false, message: "the turn is not JSON" });
      return;
    }
    const record = recordOf(parsed);
    if (record === null) {
      sendJson(res, 400, { ok: false, message: "the turn is not a JSON object" });
      return;
    }
    const turn = parseTurn(record);
    if (typeof turn === "string") {
      sendJson(res, 400, { ok: false, message: turn });
      return;
    }
    const claimed = this.sessions.claimAs(active.id, turn.spec);
    if (claimed.busy) {
      sendJson(res, 409, { ok: false, message: "a turn is already running in this session" });
      return;
    }
    this.touch(active);
    const sealed = new SealedResponse(res, (bytes) => active.sendLock.run(() => active.send.seal(bytes)));
    this.sessions.beginTurn(claimed.session, sealed.asResponse(), turn.text);
  }

  /** Answer `/v2/result`: open the phone's answer and release the waiting call. */
  async result(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      return { status: 400, body: { ok: false, message: "the answer is not JSON" } };
    }
    const record = recordOf(parsed);
    if (record === null) return { status: 400, body: { ok: false, message: "the answer is not an object" } };
    const text = typeof record["text"] === "string" ? record["text"] : "";
    const isError = record["isError"] === true;
    if (!this.sessions.answer(active.id, str(record["id"]), text, isError)) {
      return { status: 404, body: { ok: false, message: "no such call is waiting" } };
    }
    this.touch(active);
    return this.sealedReply(active, { ok: true });
  }

  /** Answer `/v2/tools`: open `{ tools }` and replace the session's tool list. */
  async tools(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      return { status: 400, body: { ok: false, message: "the tools are not JSON" } };
    }
    const record = recordOf(parsed);
    if (record === null) return { status: 400, body: { ok: false, message: "the tools are not an object" } };
    const tools = parseTools(record["tools"]);
    if (typeof tools === "string") return { status: 400, body: { ok: false, message: tools } };
    if (!(await this.sessions.updateTools(active.id, tools))) {
      return { status: 404, body: { ok: false, message: "no such session" } };
    }
    this.touch(active);
    return this.sealedReply(active, { ok: true });
  }

  /** Answer `/v2/tasks`: open a tasks request and forward it to lightcode's hub. */
  async tasks(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      return { status: 400, body: { ok: false, message: "the tasks request is not JSON" } };
    }
    const record = recordOf(parsed);
    if (record === null) return { status: 400, body: { ok: false, message: "the tasks request is not an object" } };
    const answer = await answerTaskRequest(this.hub, record);
    this.touch(active);
    if (answer.status !== 200) return { status: answer.status, body: answer.body };
    return this.sealedReply(active, answer.body);
  }

  /** Answer `/v2/links`: open a links request and forward it to lightcode's hub. */
  async links(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      return { status: 400, body: { ok: false, message: "the links request is not JSON" } };
    }
    const record = recordOf(parsed);
    if (record === null) return { status: 400, body: { ok: false, message: "the links request is not an object" } };
    const answer = await answerLinkRequest(this.hub, record);
    this.touch(active);
    if (answer.status !== 200) return { status: answer.status, body: answer.body };
    return this.sealedReply(active, answer.body);
  }

  /** Answer `/v2/sessions`: open a sessions request and forward it to lightcode's hub. */
  async sessionsRequest(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      return { status: 400, body: { ok: false, message: "the sessions request is not JSON" } };
    }
    const record = recordOf(parsed);
    if (record === null) return { status: 400, body: { ok: false, message: "the sessions request is not an object" } };
    const answer = await answerSessionRequest(this.hub, record, this.hostName);
    this.touch(active);
    if (answer.status !== 200) return { status: answer.status, body: answer.body };
    if (record["op"] === "snapshot") return this.sealedReply(active, { ...recordOf(answer.body), notices: true });
    return this.sealedReply(active, answer.body);
  }

  /** The locked phone can check for new notices without reading messages or sending commands. */
  async sessionNotices(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false } };
    const message = await this.openMessage(active, body);
    if (typeof message === "string" || new TextDecoder().decode(message) !== "notices")
      return { status: 400, body: { ok: false } };
    this.touch(active);
    const notices = await this.hub.sessionNotices();
    if (notices === null) return { status: 503, body: { ok: false } };
    return this.sealedReply(active, { ok: true, ...notices });
  }

  /** Answer `/v2/endpoints`: open `{}` and answer the host's internet address sealed. */
  async endpoints(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(plaintext));
    } catch {
      return { status: 400, body: { ok: false, message: "the endpoints request is not JSON" } };
    }
    if (recordOf(parsed) === null) return { status: 400, body: { ok: false, message: "the endpoints request is not an object" } };
    this.touch(active);
    return this.sealedReply(active, { internet: this.internet });
  }

  /** Answer `/v2/cancel`: open "cancel" and cancel the session's running turn. */
  async cancel(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    this.sessions.cancel(active.id);
    this.touch(active);
    return this.sealedReply(active, { ok: true });
  }

  /** Answer `/v2/close`: open "close", end the agent and forget the session. */
  async closeSession(body: Record<string, unknown>): Promise<SecureReply> {
    const active = this.active.get(str(body["session"]));
    if (active === undefined) return { status: 404, body: { ok: false, message: "no such session" } };
    const plaintext = await this.openMessage(active, body);
    if (typeof plaintext === "string") return { status: 400, body: { ok: false, message: plaintext } };
    const reply = await this.sealedReply(active, { ok: true });
    this.forget(active);
    await this.sessions.closeSession(active.id);
    return reply;
  }

  /** Forget every session, closing their agents. */
  async close(): Promise<void> {
    for (const active of [...this.active.values()]) {
      this.forget(active);
      await this.sessions.closeSession(active.id);
    }
  }

  private async openMessage(active: ActiveSession, body: Record<string, unknown>): Promise<Bytes | string> {
    let message: Bytes;
    try {
      message = decodeBase64(str(body["m"]));
    } catch {
      return "the message is not base64";
    }
    try {
      return await active.receiveLock.run(() => active.receive.open(message));
    } catch (error: unknown) {
      return error instanceof Error ? error.message : "the message could not be opened";
    }
  }

  private async sealedReply(active: ActiveSession, value: unknown): Promise<SecureReply> {
    try {
      const sealed = await active.sendLock.run(() =>
        active.send.seal(new TextEncoder().encode(JSON.stringify(value))),
      );
      return { status: 200, body: { m: encodeBase64(sealed) } };
    } catch (error: unknown) {
      return { status: 400, body: { ok: false, message: error instanceof Error ? error.message : "the answer failed" } };
    }
  }

  private touch(active: ActiveSession): void {
    if (active.idle !== null) clearTimeout(active.idle);
    active.idle = setTimeout(() => {
      active.idle = null;
      this.forget(active);
      void this.sessions.closeSession(active.id);
    }, this.idleMs);
    active.idle.unref();
  }

  private forget(active: ActiveSession): void {
    if (active.idle !== null) {
      clearTimeout(active.idle);
      active.idle = null;
    }
    this.active.delete(active.id);
  }
}
