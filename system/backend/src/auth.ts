/**
 * @file The owner's secret: every unlock, lock, change, reading of the secret's kind and rules, and
 * question whether the session is unlocked is one request to the identity service on the connection
 * the launcher left open, which holds the secret and keeps the retry limit. A failed request never
 * opens the lock or reads as unlocked and, outside a safe start and the images' preparation, ends
 * the session so the next one starts with a new connection.
 */
import { readSync, writeSync } from "node:fs";
import { whileLocked } from "@carlos/models/while-locked.ts";
import type { Change, SecretKind, SecretRules, Unlock } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { defineService, method, type Service } from "../host/service.ts";

// Keep the protocol constants in sync with system/services/identity/wire.h.
const ASK_UNLOCK = "unlock";
const ASK_LOCK = "lock";
const ASK_KIND = "kind";
const ASK_RULES = "rules";
const ASK_CHANGE = "change";
const ASK_SESSION = "session";
const SAY_UNLOCKED = "unlocked";
const SAY_LOCKED = "locked";
const SAY_NONE = "none";
const SAY_WRONG = "wrong";
const SAY_WAIT = "wait";
const SAY_REFUSED = "refused";
const SAY_KIND = "kind";
const SAY_RULES = "rules";
const SAY_CHANGED = "changed";
const SAY_UNFIT = "unfit";
const SAY_FAILED = "failed";
const SAY_UNCONFIRMED = "unconfirmed";
const SAY_PIN = "pin";
const SAY_PASSWORD = "password";
const REQUEST_MAX = 274;
const REPLY_MAX = 32;
/** Match the launcher's socket timeout (IDENTITY_BOUND_MS in wire.h). */
const BOUND_MS = 1000;

/** Node reports Linux EINTR as a negative errno. */
const EINTR = -4;

/** EX_TEMPFAIL tells the session runner to restart with the device locked. */
export const EXIT_RESTART = 75;

const CANNOT_UNLOCK = "The device cannot be unlocked right now.";

/** Stands in a reply's form for a whole number: seconds, or a length in bytes. */
const NUMBER = "#";

const WRONG = SAY_WRONG + " " + NUMBER;
const WAIT = SAY_WAIT + " " + NUMBER;
const RULES = [SAY_RULES, SAY_PIN, NUMBER, NUMBER, SAY_PASSWORD, NUMBER, NUMBER].join(" ");

const KINDS = new Map<string, SecretKind["kind"]>([
  [SAY_KIND + " " + SAY_NONE, SAY_NONE],
  [[SAY_KIND, SAY_PIN, NUMBER, NUMBER].join(" "), SAY_PIN],
  [[SAY_KIND, SAY_PASSWORD, NUMBER, NUMBER].join(" "), SAY_PASSWORD],
]);

/** Report a refused change as a failure to Settings. */
const CHANGES = new Map<string, Change["result"]>([
  [SAY_CHANGED, SAY_CHANGED],
  [WRONG, SAY_WRONG],
  [WAIT, SAY_WAIT],
  [SAY_UNFIT, SAY_UNFIT],
  [SAY_FAILED, SAY_FAILED],
  [SAY_UNCONFIRMED, SAY_UNCONFIRMED],
  [SAY_REFUSED, SAY_FAILED],
]);

interface Reply {
  form: string;
  numbers: number[];
  line: string;
}

/** Retry interrupted reads within the original deadline. */
const exchange = (fd: number, message: Buffer): string | null => {
  const answer = Buffer.alloc(REPLY_MAX);
  try {
    writeSync(fd, message);
  } catch {
    return null;
  }
  const deadline = Date.now() + BOUND_MS;
  for (;;) {
    try {
      return answer.subarray(0, readSync(fd, answer, 0, answer.length, null)).toString("utf8");
    } catch (error) {
      if (recordOf(error)?.["errno"] !== EINTR || Date.now() > deadline) return null;
    }
  }
};

/** Reject incomplete replies and replies that do not match the request. */
const replyIn = (text: string | null, forms: readonly string[]): Reply | null => {
  if (text === null || !text.endsWith("\n")) return null;
  const line = text.slice(0, -1);
  const tokens = line.split(" ");
  for (const form of forms) {
    const places = form.split(" ");
    const fits =
      places.length === tokens.length &&
      places.every((place, index) => (place === NUMBER ? /^[0-9]+$/.test(tokens[index]) : place === tokens[index]));
    if (fits) return { form, numbers: tokens.filter((_token, index) => places[index] === NUMBER).map(Number), line };
  }
  return null;
};

export interface AuthOptions {
  /** The launcher supplies this descriptor with --identity-fd. */
  identityFd: number | null;
  preparing?: boolean;
}

export class Auth {
  /** Discard a failed connection so a late reply cannot answer the next request. */
  private fd: number | null;
  private readonly safe: boolean;
  private readonly preparing: boolean;
  private answered = false;

  constructor(options: AuthOptions) {
    this.fd = options.identityFd;
    this.preparing = options.preparing === true;
    this.safe = process.env["CARLOS_SAFE"] === "1" || this.preparing;
  }

  /** Only a fresh reply from Identity can grant access. */
  unlocked(): boolean {
    if (this.preparing) return false;
    const reply = this.ask(ASK_SESSION + " " + String(process.pid), [SAY_UNLOCKED, SAY_LOCKED, SAY_NONE, SAY_REFUSED]);
    if (reply === null) this.endIfAnswered();
    return reply?.form === SAY_UNLOCKED;
  }

  /** An unreadable record is an error even on a device that previously had no PIN. */
  secretKind(): SecretKind {
    const reply = this.ask(ASK_KIND, [...KINDS.keys(), SAY_REFUSED]);
    if (reply === null) return this.cannotRead();
    const kind = KINDS.get(reply.form);
    if (kind === undefined) throw new Error(CANNOT_UNLOCK);
    const [min = 0, max = 0] = reply.numbers;
    return { kind, min, max };
  }

  secretRules(): SecretRules {
    const reply = this.ask(ASK_RULES, [RULES]);
    if (reply === null) return this.cannotRead();
    const [pinMin, pinMax, passwordMin, passwordMax] = reply.numbers;
    return { pin: [pinMin, pinMax], password: [passwordMin, passwordMax] };
  }

  unlock(pin: string): Unlock {
    const reply = this.unlockReply(pin);
    return { ok: reply.form === SAY_UNLOCKED, wait: reply.numbers[0] ?? 0 };
  }

  /** Forward Identity's reply to the native lock client unchanged. */
  said(secret: string): string {
    return this.unlockReply(secret).line;
  }

  lock(): void {
    if (this.ask(ASK_LOCK, [SAY_LOCKED, SAY_REFUSED]) === null) this.endIfAnswered();
  }

  /** Secret changes and unlocks share the same retry limit. */
  changeSecret(kind: string, current: string, next: string): Change {
    const reply = this.ask([ASK_CHANGE + " " + kind, current, next].join("\n"), [...CHANGES.keys()]);
    const result = reply === null ? undefined : CHANGES.get(reply.form);
    if (reply === null || result === undefined) return this.cannotOpen();
    return { result, wait: reply.numbers[0] ?? 0 };
  }

  private unlockReply(secret: string): Reply {
    const reply = this.ask(ASK_UNLOCK + " " + secret, [SAY_UNLOCKED, WRONG, WAIT, SAY_REFUSED]);
    return reply === null ? this.cannotOpen() : reply;
  }

  private ask(request: string, forms: readonly string[]): Reply | null {
    const message = Buffer.from(request + "\n");
    if (message.length > REQUEST_MAX) return { form: SAY_REFUSED, numbers: [], line: SAY_REFUSED };
    const reply = this.fd === null ? null : replyIn(exchange(this.fd, message), forms);
    if (reply === null) this.fd = null;
    else this.answered = true;
    return reply;
  }

  private cannotOpen(): never {
    if (this.safe) throw new Error(CANNOT_UNLOCK);
    process.exit(EXIT_RESTART);
  }

  private cannotRead(): never {
    this.endIfAnswered();
    throw new Error(CANNOT_UNLOCK);
  }

  /** Avoid a restart loop if Identity never answered during startup. */
  private endIfAnswered(): void {
    if (!this.safe && this.answered) process.exit(EXIT_RESTART);
  }
}

export const authService = (auth: Auth): Service =>
  defineService({
    name: "auth",
    methods: [
      method("secretKind", [], () => auth.secretKind()),
      method("secretRules", [], () => auth.secretRules()),
      whileLocked(method("unlock", ["string"], (args) => auth.unlock(args.str(0)))),
      method("lock", [], () => auth.lock()),
      method("changeSecret", ["string", "string", "string"], (args) => auth.changeSecret(args.str(0), args.str(1), args.str(2))),
    ],
    events: [],
  });
