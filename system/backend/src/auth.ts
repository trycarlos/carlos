/**
 * @file The lock screen's PIN: every unlock, lock and PIN check is one request to the identity
 * service on the connection the launcher left open, which checks the PIN and keeps the retry limit.
 * A failed request never opens the lock and, outside a safe start, ends the session so the next
 * one starts with a new connection.
 */
import { mkdirSync, readSync, renameSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import type { PinState, Unlock } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { readJson } from "../host/json-file.ts";
import { defineService, method, type Service } from "../host/service.ts";

// Keep the protocol constants in sync with system/services/identity/wire.h.
const ASK_SECRET = "secret";
const ASK_UNLOCK = "unlock";
const ASK_CHECK = "check";
const ASK_LOCK = "lock";
const SAY_UNLOCKED = "unlocked";
const SAY_LOCKED = "locked";
const SAY_RIGHT = "right";
const SAY_WRONG = "wrong";
const SAY_WAIT = "wait";
const SAY_REFUSED = "refused";
const SAY_SECRET_SET = "secret set";
const SAY_SECRET_NONE = "secret none";
const REQUEST_MAX = 136;
const REPLY_MAX = 32;
/** Match the launcher's socket timeout (IDENTITY_BOUND_MS in wire.h). */
const BOUND_MS = 1000;

/** Node reports Linux EINTR as a negative errno. */
const EINTR = -4;

/** The replies whose word is followed by a space and whole seconds. */
const TIMED = [SAY_WRONG, SAY_WAIT];

/** EX_TEMPFAIL tells the session runner to restart with the device locked. */
const EXIT_RESTART = 75;

/** One reply from identity: its word, and the seconds `wrong` and `wait` carry (0 for every other word). */
interface Reply {
  word: string;
  seconds: number;
}

/** The account's PIN is empty (none, the lock is a swipe) or 4 to 12 digits. */
export const validAccountPin = (pin: string): boolean => pin === "" || /^[0-9]{4,12}$/.test(pin);

/** The message a wrong current PIN carries, or the wait identity asks for. */
const wrongCurrent = (wait: number): string =>
  wait > 0 ? "Too many attempts. Try again in " + String(Math.ceil(wait)) + " seconds." : "The current PIN is wrong.";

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

/** The reply in `text` when it is one of `words` and ends with its line feed; null for anything else, end of file included. */
const replyIn = (text: string | null, words: readonly string[]): Reply | null => {
  if (text === null || !text.endsWith("\n")) return null;
  const line = text.slice(0, -1);
  for (const word of words) {
    if (!TIMED.includes(word)) {
      if (line === word) return { word, seconds: 0 };
    } else if (line.startsWith(word + " ") && /^[0-9]+$/.test(line.slice(word.length + 1))) {
      return { word, seconds: Number(line.slice(word.length + 1)) };
    }
  }
  return null;
};

export interface AuthOptions {
  /** The launcher supplies this descriptor with --identity-fd. */
  identityFd: number | null;
  /** Where set-pin requests are left for the root helper. */
  requestsDir?: string;
  /** What the root helper last reported about a set-pin. */
  pinStateFile?: string;
}

export class Auth {
  requestsDir: string;
  pinStateFile: string;
  /** Discard a failed connection so a late reply cannot answer the next request. */
  private fd: number | null;
  /** A safe start (`CARLOS_SAFE=1`) never ends the session over a failed request. */
  private readonly safe = process.env["CARLOS_SAFE"] === "1";
  private answered = false;

  constructor(options: AuthOptions) {
    this.fd = options.identityFd;
    this.requestsDir = options.requestsDir ?? "/run/carlos-root/requests";
    this.pinStateFile = options.pinStateFile ?? "/run/carlos-root/pin.json";
  }

  /** Whether the lock asks for a PIN: identity says the account has a secret, or cannot say. */
  pinRequired(): boolean {
    const reply = this.ask(ASK_SECRET, [SAY_SECRET_SET, SAY_SECRET_NONE, SAY_REFUSED]);
    if (reply === null) {
      this.endIfAnswered();
      return true;
    }
    return reply.word !== SAY_SECRET_NONE;
  }

  unlock(pin: string): Unlock {
    const reply = this.ask(ASK_UNLOCK + " " + pin, [SAY_UNLOCKED, SAY_WRONG, SAY_WAIT, SAY_REFUSED]);
    if (reply === null) return this.cannotOpen();
    return { ok: reply.word === SAY_UNLOCKED, wait: reply.seconds };
  }

  lock(): void {
    if (this.ask(ASK_LOCK, [SAY_LOCKED, SAY_REFUSED]) === null) this.endIfAnswered();
  }

  /** What the root helper last reported about a PIN change; nothing until it has reported. */
  pinState(): PinState {
    const record = recordOf(readJson(this.pinStateFile));
    if (record === null) return { state: "idle", message: "", at: 0 };
    const state = record["state"];
    const at = record["at"];
    return {
      state: state === "working" || state === "done" || state === "error" ? state : "idle",
      message: typeof record["message"] === "string" ? record["message"] : "",
      at: typeof at === "number" && Number.isFinite(at) ? at : 0,
    };
  }

  /**
   * Change the account's password, the lock's PIN: `next` "" removes it (the lock is a swipe). Identity
   * checks the current PIN first, counted in the same retry limit as an unlock; then two lines, current
   * and next, are left for the root helper, which verifies them again against shadow.
   */
  setAccountPin(current: string, next: string): PinState {
    if (!validAccountPin(current) || !validAccountPin(next)) throw new Error("a PIN is 4 to 12 digits");
    const reply = this.ask(ASK_CHECK + " " + current, [SAY_RIGHT, SAY_WRONG, SAY_WAIT, SAY_REFUSED]);
    if (reply === null) return this.cannotOpen();
    if (reply.word !== SAY_RIGHT) throw new Error(wrongCurrent(reply.seconds));
    this.writePinRequest(current, next);
    return { ...this.pinState(), state: "working", message: "", at: Date.now() };
  }

  /** Identity's reply to one request when it is one of `words`; null for a failed request. */
  private ask(request: string, words: readonly string[]): Reply | null {
    const message = Buffer.from(request + "\n");
    if (message.length > REQUEST_MAX) return { word: SAY_REFUSED, seconds: 0 };
    const reply = this.fd === null ? null : replyIn(exchange(this.fd, message), words);
    if (reply === null) this.fd = null;
    else this.answered = true;
    return reply;
  }

  private cannotOpen(): never {
    if (this.safe) throw new Error("The device cannot be unlocked right now.");
    process.exit(EXIT_RESTART);
  }

  /** Avoid a restart loop if Identity never answered during startup. */
  private endIfAnswered(): void {
    if (!this.safe && this.answered) process.exit(EXIT_RESTART);
  }

  /** Write beside requests/ and rename in, so the helper never sees one half written; 0600. */
  private writePinRequest(current: string, next: string): void {
    try {
      mkdirSync(this.requestsDir, { recursive: true });
      const temporary = join(this.requestsDir, ".set-pin.tmp");
      writeFileSync(temporary, current + "\n" + next + "\n", { mode: 0o600 });
      renameSync(temporary, join(this.requestsDir, "set-pin"));
    } catch (error) {
      throw new Error("could not ask the system to change the PIN: " + (error instanceof Error ? error.message : String(error)));
    }
  }
}

export const authService = (auth: Auth): Service =>
  defineService({
    name: "auth",
    methods: [
      method("pinRequired", [], () => auth.pinRequired()),
      method("unlock", ["string"], (args) => auth.unlock(args.str(0))),
      method("lock", [], () => auth.lock()),
      method("pinState", [], () => auth.pinState()),
      method("setAccountPin", ["string", "string"], (args) => auth.setAccountPin(args.str(0), args.str(1))),
    ],
    events: [],
  });
