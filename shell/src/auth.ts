/**
 * @file The lock screen's PIN: the session user's password checked the way PAM does, through the
 * setuid helper unix_chkpwd (no root), with a rate limit in the backend so the page cannot bypass
 * it. The checker, the spawn, the user and the clock are fields, so tests run it against fakes.
 */
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";
import type { PinState, Unlock } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { readJson } from "../host/json-file.ts";
import { runSync, type RunResult } from "../host/run.ts";
import { defineService, method, type Service } from "../host/service.ts";

export type Spawn = (command: string, args: string[], input: string) => RunResult;

/** Whether a PIN is the user's password; true means correct. */
export type Check = (pin: string) => boolean;

/** No unix_chkpwd is installed: there is no PIN, and the lock stays a swipe. */
export class NoHelper extends Error {}

export const HELPER_PATHS = ["/usr/sbin/unix_chkpwd", "/sbin/unix_chkpwd"];

const MAX_TRIES = 5;
const WAIT_MS = 30000;

const defaultSpawn: Spawn = (command, args, input) => runSync(command, args, { stdin: input });

/** The account's PIN is empty (none, the lock is a swipe) or 4 to 12 digits. */
export const validAccountPin = (pin: string): boolean => pin === "" || /^[0-9]{4,12}$/.test(pin);

/** The message a wrong current PIN carries, or the wait the rate limit asks for. */
const wrongCurrent = (wait: number): string =>
  wait > 0 ? "Too many attempts. Try again in " + String(Math.ceil(wait)) + " seconds." : "The current PIN is wrong.";

export interface AuthOptions {
  /** The check itself; tests inject one instead of running unix_chkpwd. */
  check?: Check;
  /** How a helper is run; tests inject one instead of spawning. */
  spawn?: Spawn;
  /** Where unix_chkpwd may live, in order. */
  paths?: string[];
  /** The user whose password is checked. */
  user?: string;
  /** Where set-pin requests are left for the root helper. */
  requestsDir?: string;
  /** What the root helper last reported about a set-pin. */
  pinStateFile?: string;
  now?: () => number;
}

export class Auth {
  check: Check;
  now: () => number;
  requestsDir: string;
  pinStateFile: string;
  /** null until the first pinRequired(): whether the user has a password and the helper exists. */
  required: boolean | null = null;
  /** Whether unix_chkpwd said it could not read the account's hash; said in the journal once. */
  unreadable = false;
  /** Wrong tries since the last right one. */
  failures = 0;
  /** When the wait is over, ms since the epoch; 0 when there is none. */
  blockedUntil = 0;
  /** Waits served since the last right PIN: each one doubles the next (30 s, 60 s, 2 min, ...). */
  lockouts = 0;

  constructor(options: AuthOptions = {}) {
    this.now = options.now ?? Date.now;
    this.requestsDir = options.requestsDir ?? "/run/carlos-root/requests";
    this.pinStateFile = options.pinStateFile ?? "/run/carlos-root/pin.json";
    const spawn = options.spawn ?? defaultSpawn;
    const user = options.user ?? userInfo().username;
    const paths = options.paths ?? HELPER_PATHS;
    this.check =
      options.check ??
      ((pin) => {
        for (const command of paths) {
          const result = spawn(command, [user, "nullok"], pin + "\0");
          if (result.timedOut) return false;
          if (result.code === -1) continue;
          // 9 (PAM_AUTHINFO_UNAVAIL): the helper could not read the account's hash, /etc/shadow not
          // readable by its group; every PIN fails then, no PIN too. Said once, as it is no wrong PIN.
          if (result.code === 9 && !this.unreadable) {
            this.unreadable = true;
            process.stderr.write("carlos-shell: the PIN cannot be checked: unix_chkpwd cannot read /etc/shadow (it must be root:shadow 0640; carlos-root sets it so at boot)\n");
          }
          return result.code === 0;
        }
        throw new NoHelper("unix_chkpwd not found");
      });
  }

  /**
   * Whether the lock asks for a PIN: no when the helper is missing (the VM, the laptop) or when the
   * user has no password (unix_chkpwd accepts an empty one). Cached after the first answer.
   */
  pinRequired(): boolean {
    if (this.required === null) {
      try {
        this.required = !this.check("");
      } catch {
        this.required = false;
      }
    }
    return this.required;
  }

  /**
   * Check a PIN, with the rate limit: five wrong tries in a row refuse every try for 30 s, and each
   * further five double the wait (a four-digit PIN would otherwise fall to guessing in hours).
   */
  unlock(pin: string): Unlock {
    const now = this.now();
    if (this.blockedUntil > now) return { ok: false, wait: Math.ceil((this.blockedUntil - now) / 1000) };
    let ok = false;
    try {
      ok = this.check(pin);
    } catch {
      ok = false;
    }
    if (ok) {
      this.failures = 0;
      this.blockedUntil = 0;
      this.lockouts = 0;
      return { ok: true, wait: 0 };
    }
    this.failures += 1;
    if (this.failures >= MAX_TRIES) {
      const wait = WAIT_MS * 2 ** Math.min(this.lockouts, 10);
      this.failures = 0;
      this.lockouts += 1;
      this.blockedUntil = now + wait;
      return { ok: false, wait: wait / 1000 };
    }
    return { ok: false, wait: 0 };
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
   * Change the account's password, the lock's PIN: `next` "" removes it (the lock is a swipe). The
   * current PIN is checked here first, counted in the same rate limit as an unlock; then two lines,
   * current and next, are left for the root helper, which verifies them again against shadow.
   */
  setAccountPin(current: string, next: string): PinState {
    if (!validAccountPin(current) || !validAccountPin(next)) throw new Error("a PIN is 4 to 12 digits");
    const checked = this.unlock(current);
    if (!checked.ok) throw new Error(wrongCurrent(checked.wait));
    this.writePinRequest(current, next);
    this.required = null;
    return { ...this.pinState(), state: "working", message: "", at: this.now() };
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
      method("pinState", [], () => auth.pinState()),
      method("setAccountPin", ["string", "string"], (args) => auth.setAccountPin(args.str(0), args.str(1))),
    ],
    events: [],
  });
