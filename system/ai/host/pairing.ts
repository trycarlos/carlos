/**
 * @file The pairing window: the code pairing's three HTTP requests drive `pairResponder` over a
 * `MessageChannel`, the six-digit code the person types on the host is checked in constant time,
 * and a match stores the phone in `phones.json` (written atomically, mode 0600). One request also
 * drives `qrPairResponder`: the one-time secret printed in the QR code is compared in constant
 * time and spent on the one pairing it allows. The window closes after one success or five
 * minutes, and a code pairing that has not finished in three is refused.
 */
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  decodeBase64,
  encodeBase64,
  newPairSecret,
  pairResponder,
  qrPairResponder,
  type Bytes,
  type KeyPair,
  type PairResult,
} from "@carlos/pair";
import { HttpChannel } from "./channel.ts";

/** One phone the host knows: its id, the name it gave, its static public key and when it paired. */
export interface PhoneRecord {
  id: string;
  name: string;
  publicKey: string;
  pairedAt: string;
}

/** The result every pairing request answers with. */
export interface PairingReply {
  status: number;
  body: unknown;
}

/** What `PairingWindow` takes. */
export interface PairingOptions {
  /** The host's static key. */
  hostKey: KeyPair;
  /** The phones already paired, and the file new ones are written to. */
  phones: PhoneStore;
  /** The host's name, told to the phone when the pairing succeeds. */
  hostName: string;
  /** The host's internet address, told to the phone inside the pairing completion, or "". */
  internet?: string;
  /** Asks the person for the code the phone shows; stdin in `main.ts`. */
  askCode: (phoneName: string) => Promise<string>;
  /** How long a pairing may wait for its code before it is refused (default three minutes). */
  pairingTtlMs?: number;
  /** How long the pairing window stays open (default five minutes). */
  windowMs?: number;
  /** The one-time secret to show, instead of a fresh one (tests). */
  qrSecret?: Bytes;
  /** Where messages for the person go (default standard output). */
  say?: (message: string) => void;
}

interface ActivePairing {
  readonly id: string;
  readonly channel: HttpChannel;
  readonly completion: Promise<PairResult>;
  state: "waiting" | "paired" | "refused";
  name: string;
  code: string;
  remoteStatic: Bytes | null;
  phoneId: string | null;
  expiry: ReturnType<typeof setTimeout> | null;
}

const PAIRING_TTL_MS = 180_000;
const WINDOW_MS = 300_000;
const MAX_NAME = 60;

/** Compare two secrets without letting their contents or lengths steer the time taken. */
const sameSecret = (a: string, b: string): boolean => {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
};

/** Compare two byte secrets in constant time, whatever their contents or lengths. */
const sameBytes = (a: Bytes, b: Bytes): boolean => {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
};

const field = (body: Record<string, unknown>, name: string): string =>
  typeof body[name] === "string" ? body[name] : "";

const isRecord = (value: unknown): value is PhoneRecord => {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    typeof record["publicKey"] === "string" &&
    typeof record["pairedAt"] === "string"
  );
};

/** The paired phones, read from and written to `phones.json`. */
export class PhoneStore {
  readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  /** The phones in the order they paired. */
  list(): PhoneRecord[] {
    if (!existsSync(this.path)) return [];
    const parsed: unknown = JSON.parse(readFileSync(this.path, "utf8"));
    if (!Array.isArray(parsed)) throw new Error("phones.json is not a list");
    return parsed.filter(isRecord);
  }

  /** Keep one phone, replacing any record with the same id. */
  add(record: PhoneRecord): void {
    const phones = this.list().filter((phone) => phone.id !== record.id);
    phones.push(record);
    this.write(phones);
  }

  /** Forget the phone with `id`; false when it was not there. */
  forget(id: string): boolean {
    const phones = this.list();
    const kept = phones.filter((phone) => phone.id !== id);
    if (kept.length === phones.length) return false;
    this.write(kept);
    return true;
  }

  /** The phones' static keys, by id, as `sessionResponder` wants them. */
  known(): Map<string, Bytes> {
    return new Map(this.list().map((phone) => [phone.id, decodeBase64(phone.publicKey)]));
  }

  private write(phones: PhoneRecord[]): void {
    const directory = dirname(this.path);
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    chmodSync(directory, 0o700);
    const temporary = this.path + "." + randomUUID() + ".tmp";
    writeFileSync(temporary, JSON.stringify(phones, null, 2) + "\n", { mode: 0o600 });
    chmodSync(temporary, 0o600);
    renameSync(temporary, this.path);
    chmodSync(this.path, 0o600);
  }
}

/** The pairing window and the pairings running inside it. */
export class PairingWindow {
  private readonly hostKey: KeyPair;
  private readonly phones: PhoneStore;
  private readonly hostName: string;
  private readonly internet: string;
  private readonly askCode: (phoneName: string) => Promise<string>;
  private readonly pairingTtlMs: number;
  private readonly windowMs: number;
  private readonly injectedSecret: Bytes | undefined;
  private readonly say: (message: string) => void;
  private readonly pairings = new Map<string, ActivePairing>();
  private secretBytes: Bytes | null = null;
  private opened = false;
  private windowTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: PairingOptions) {
    this.hostKey = options.hostKey;
    this.phones = options.phones;
    this.hostName = options.hostName;
    this.internet = options.internet ?? "";
    this.askCode = options.askCode;
    this.pairingTtlMs = options.pairingTtlMs ?? PAIRING_TTL_MS;
    this.windowMs = options.windowMs ?? WINDOW_MS;
    this.injectedSecret = options.qrSecret;
    this.say =
      options.say ??
      ((message: string): void => {
        process.stdout.write(message + "\n");
      });
  }

  /** Whether the window is open to a first pairing request. */
  get isOpen(): boolean {
    return this.opened;
  }

  /** The QR pairing secret while it is unspent and the window is open, else null. */
  get qrSecret(): Bytes | null {
    return this.opened ? this.secretBytes : null;
  }

  /** Open the window now, closing the pairings already waiting and starting the five minutes. */
  open(): void {
    this.closeWaiting();
    this.opened = true;
    this.secretBytes = this.injectedSecret ?? newPairSecret();
    if (this.windowTimer !== null) clearTimeout(this.windowTimer);
    this.windowTimer = setTimeout(() => this.closeWindow(), this.windowMs);
    this.windowTimer.unref();
  }

  /** Answer one of the pairing requests. */
  async handle(path: string, body: Record<string, unknown>): Promise<PairingReply> {
    if (path === "/v2/pair/1") return this.first(body);
    if (path === "/v2/pair/2") return this.second(body);
    if (path === "/v2/pair/3") return this.third(body);
    if (path === "/v2/pair/qr") return this.qr(body);
    if (path === "/v2/pair/status") return this.status(body);
    return { status: 404, body: { ok: false, message: "not found" } };
  }

  private async first(body: Record<string, unknown>): Promise<PairingReply> {
    if (!this.opened) return { status: 403, body: { ok: false, message: "not pairing" } };
    let message: Bytes;
    try {
      message = decodeBase64(field(body, "m"));
    } catch {
      return { status: 400, body: { ok: false, message: "the message is not base64" } };
    }
    const id = randomUUID();
    const channel = new HttpChannel();
    const completion = pairResponder(this.hostKey, channel);
    completion.catch((error: unknown) => channel.fail(error instanceof Error ? error : new Error(String(error))));
    const pairing: ActivePairing = {
      id,
      channel,
      completion,
      state: "waiting",
      name: "",
      code: "",
      remoteStatic: null,
      phoneId: null,
      expiry: null,
    };
    channel.push(message);
    let reply: Bytes;
    try {
      reply = await channel.take();
    } catch (error: unknown) {
      return { status: 400, body: { ok: false, message: error instanceof Error ? error.message : "the pairing failed" } };
    }
    this.pairings.set(id, pairing);
    return { status: 200, body: { pairing: id, m: encodeBase64(reply) } };
  }

  private async second(body: Record<string, unknown>): Promise<PairingReply> {
    const pairing = this.pairings.get(field(body, "pairing"));
    if (pairing === undefined) return { status: 404, body: { ok: false, message: "no such pairing" } };
    if (pairing.state !== "waiting") return { status: 400, body: { ok: false, message: "the pairing is over" } };
    let message: Bytes;
    try {
      message = decodeBase64(field(body, "m"));
    } catch {
      return { status: 400, body: { ok: false, message: "the message is not base64" } };
    }
    pairing.channel.push(message);
    try {
      const reply = await pairing.channel.take();
      return { status: 200, body: { m: encodeBase64(reply) } };
    } catch (error: unknown) {
      return { status: 400, body: { ok: false, message: error instanceof Error ? error.message : "the pairing failed" } };
    }
  }

  private async third(body: Record<string, unknown>): Promise<PairingReply> {
    const pairing = this.pairings.get(field(body, "pairing"));
    if (pairing === undefined) return { status: 404, body: { ok: false, message: "no such pairing" } };
    if (pairing.state !== "waiting") return { status: 400, body: { ok: false, message: "the pairing is over" } };
    const name = field(body, "name");
    if (name.length === 0 || name.length > MAX_NAME) {
      return { status: 400, body: { ok: false, message: "the name must be between 1 and 60 characters" } };
    }
    let message: Bytes;
    try {
      message = decodeBase64(field(body, "m"));
    } catch {
      return { status: 400, body: { ok: false, message: "the message is not base64" } };
    }
    pairing.name = name;
    pairing.channel.push(message);
    try {
      const reply = await pairing.channel.take();
      pairing.expiry = setTimeout(() => this.expire(pairing), this.pairingTtlMs);
      pairing.expiry.unref();
      void this.checkCode(pairing);
      return { status: 200, body: { m: encodeBase64(reply) } };
    } catch (error: unknown) {
      return { status: 400, body: { ok: false, message: error instanceof Error ? error.message : "the pairing failed" } };
    }
  }

  private async qr(body: Record<string, unknown>): Promise<PairingReply> {
    if (!this.opened || this.secretBytes === null) {
      return { status: 403, body: { ok: false, message: "not pairing" } };
    }
    let message: Bytes;
    try {
      message = decodeBase64(field(body, "m"));
    } catch {
      return { status: 400, body: { ok: false, message: "the message is not base64" } };
    }

    const accepted: { pending: { id: string; name: string } | null } = { pending: null };
    const channel = new HttpChannel();
    const completion = qrPairResponder(
      this.hostKey,
      async (secret, phoneName) => {
        const shown = this.secretBytes;
        if (!this.opened || shown === null) return null;
        if (!sameBytes(secret, shown)) return null;
        if (phoneName.length === 0 || phoneName.length > MAX_NAME) return null;
        const id = randomUUID();
        accepted.pending = { id, name: phoneName };
        this.secretBytes = null;
        return { phone: id, host: this.hostName, internet: this.internet };
      },
      channel,
    );
    completion.catch((error: unknown) => channel.fail(error instanceof Error ? error : new Error(String(error))));
    channel.push(message);

    let reply: Bytes;
    try {
      reply = await channel.take();
    } catch (error: unknown) {
      return { status: 403, body: { ok: false, message: error instanceof Error ? error.message : "the pairing was refused" } };
    }
    let finished;
    try {
      finished = await completion;
    } catch (error: unknown) {
      return { status: 403, body: { ok: false, message: error instanceof Error ? error.message : "the pairing was refused" } };
    }
    const pending = accepted.pending;
    if (pending === null) {
      return { status: 403, body: { ok: false, message: "the pairing was refused" } };
    }
    this.phones.add({
      id: pending.id,
      name: pending.name,
      publicKey: encodeBase64(finished.remoteStatic),
      pairedAt: new Date().toISOString(),
    });
    this.say("Paired with " + pending.name + ".");
    this.closeWindow();
    return { status: 200, body: { m: encodeBase64(reply) } };
  }

  private status(body: Record<string, unknown>): PairingReply {
    const pairing = this.pairings.get(field(body, "pairing"));
    if (pairing === undefined) return { status: 404, body: { ok: false, message: "no such pairing" } };
    if (pairing.state === "paired") {
      return { status: 200, body: { state: "paired", phone: pairing.phoneId, host: this.hostName, internet: this.internet } };
    }
    if (pairing.state === "refused") return { status: 200, body: { state: "refused" } };
    return { status: 200, body: { state: "waiting" } };
  }

  private async checkCode(pairing: ActivePairing): Promise<void> {
    let typed: string;
    try {
      typed = await this.askCode(pairing.name);
    } catch {
      this.refuse(pairing);
      return;
    }
    if (pairing.state !== "waiting") return;
    try {
      const finished = await pairing.completion;
      pairing.code = finished.code;
      pairing.remoteStatic = finished.remoteStatic;
    } catch {
      this.refuse(pairing);
      return;
    }
    if (!sameSecret(typed.trim(), pairing.code)) {
      this.refuse(pairing);
      this.say("The code did not match; " + pairing.name + " was not paired.");
      return;
    }
    if (pairing.remoteStatic === null) {
      this.refuse(pairing);
      return;
    }
    const id = randomUUID();
    this.phones.add({
      id,
      name: pairing.name,
      publicKey: encodeBase64(pairing.remoteStatic),
      pairedAt: new Date().toISOString(),
    });
    pairing.state = "paired";
    pairing.phoneId = id;
    this.clearExpiry(pairing);
    this.say("Paired with " + pairing.name + ".");
    this.closeWindow();
  }

  private expire(pairing: ActivePairing): void {
    if (pairing.state !== "waiting") return;
    this.refuse(pairing);
  }

  private refuse(pairing: ActivePairing): void {
    if (pairing.state !== "waiting") return;
    pairing.state = "refused";
    this.clearExpiry(pairing);
    pairing.channel.fail(new Error("the pairing is over"));
  }

  private closeWaiting(): void {
    for (const pairing of this.pairings.values()) this.refuse(pairing);
  }

  private closeWindow(): void {
    this.opened = false;
    this.secretBytes = null;
    if (this.windowTimer !== null) {
      clearTimeout(this.windowTimer);
      this.windowTimer = null;
    }
    this.closeWaiting();
  }

  private clearExpiry(pairing: ActivePairing): void {
    if (pairing.expiry !== null) {
      clearTimeout(pairing.expiry);
      pairing.expiry = null;
    }
  }
}
