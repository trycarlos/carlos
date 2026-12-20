/**
 * @file The lock client, `carlos-lock`: the backend's first child, which holds the compositor's
 * session lock while identity's word is not `unlocked`. A line from it is `locked`, `released` or
 * `submit <secret>`; the secret goes to identity as an unlock on the gateway's connection and
 * identity's word goes back as `said <word>`. A client that ends is started again at once; one the
 * compositor refused, or a third end within a minute, ends the session, which starts again locked.
 * A safe start never ends the session and starts the client again once a second. What the client
 * last said is the page's `session` reading, for display; nothing in the backend decides by it.
 * At each start and each change the client is told, as `set` lines, the setting row's background
 * id and hour format, and nothing else of the row; the system's time zone at each start and when
 * a read of it finds a zone that client has not heard.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { onChange } from "@lightstart/light/model";
import settingModel from "@carlos/models/setting.ts";
import { splitLines } from "./ai-relay.ts";
import { EXIT_RESTART, type Auth } from "./auth.ts";
import { SETTINGS_ID } from "./settings.ts";
import { ZONE_NAME } from "./timezone.ts";

/** Where the installed lock client lives. */
export const LOCK_CLIENT = "/usr/lib/carlos/bin/carlos-lock";

/** The client's exit status when the compositor refuses the lock: another program holds it. */
const EXIT_REFUSED = 3;

// A program that keeps ending the client shows the windows only while it starts again, and only this often before the session ends.
const ENDS_MAX = 3;
const ENDS_WINDOW_MS = 60000;

/** A safe start, which never ends the session, starts the client again after this many milliseconds. */
const SAFE_RESTART_MS = 1000;

const LOCKED = "locked";
const RELEASED = "released";
const SUBMIT = "submit ";
const SAID = "said ";
const SET = "set ";

// Reject path separators because the lock client uses this ID in a file name.
const BACKGROUND_ID = /^[a-z0-9-]{1,64}$/;
const backgroundField = settingModel.schema["background"];
const DEFAULT_BACKGROUND: unknown = typeof backgroundField === "object" && "defaultValue" in backgroundField ? backgroundField.defaultValue : undefined;

const wallpaperOf = (background: unknown): string | null => {
  for (const id of [background, DEFAULT_BACKGROUND]) if (typeof id === "string" && BACKGROUND_ID.test(id)) return id;
  return null;
};

const valuesOf = (row: Record<string, unknown> | null): string[] => {
  const wallpaper = wallpaperOf(row?.["background"]);
  const hours = row?.["hourCycle"] === "h12" ? "12" : "24";
  return [...(wallpaper === null ? [] : [SET + "wallpaper " + wallpaper]), SET + "hours " + hours];
};

// Keep the payload limit in sync with IDENTITY_SECRET_MAX in wire.h.
const LINE_MAX = SUBMIT.length + 128;

const log = (text: string): void => {
  process.stderr.write("carlos-shell: lock: " + text + "\n");
};

export class LockClient {
  private readonly auth: Auth;
  private readonly changed: () => void;
  private readonly zone: () => string;
  private zoneTold = "";
  /** Display state alone cannot authorize an operation. */
  private shown = true;
  /** A safe start (`CARLOS_SAFE=1`) never ends the session over the client. */
  private readonly safe = process.env["CARLOS_SAFE"] === "1";
  /** The running client; null between an end and the next start, and once stopped. */
  private child: ChildProcess | null = null;
  /** Called at the client's first `locked`, then dropped. */
  private held: (() => void) | null = null;
  private stopped = false;
  /** When the client ended within the last minute, oldest first. */
  private ends: number[] = [];
  /** Replay the latest settings when the lock client restarts. */
  private values: string[] = [];

  constructor(auth: Auth, zone: () => string, changed: () => void) {
    this.auth = auth;
    this.zone = zone;
    this.changed = changed;
  }

  async open(): Promise<void> {
    await this.reload();
    onChange("setting", undefined, () => {
      this.reload().catch((error: Error) => log("could not read the setting row: " + error.message));
    });
  }

  private async reload(): Promise<void> {
    const row: Record<string, unknown> | null = await settingModel.get(SETTINGS_ID);
    const next = valuesOf(row);
    if (next.join("\n") === this.values.join("\n")) return;
    this.values = next;
    if (this.child !== null) this.tell(this.child, next);
  }

  tellZone(name: string): void {
    if (this.child === null || !ZONE_NAME.test(name) || name === this.zoneTold) return;
    this.zoneTold = name;
    this.tell(this.child, [SET + "zone " + name]);
  }

  private tell(child: ChildProcess, lines: string[]): void {
    if (lines.length > 0) child.stdin?.write(lines.join("\n") + "\n");
  }

  /** Whether the lock is on the screen as the client last said; nothing decides by it. */
  get locked(): boolean {
    return this.shown;
  }

  /** Start the client; `held` is called once, when it first holds the lock. */
  start(held: () => void): void {
    this.held = held;
    this.spawnClient();
  }

  /** Stop the client with the backend, and start it no more. */
  stop(): void {
    this.stopped = true;
    const child = this.child;
    this.child = null;
    child?.kill("SIGTERM");
  }

  private spawnClient(): void {
    let child: ChildProcess;
    try {
      child = spawn(LOCK_CLIENT, [], { stdio: ["pipe", "pipe", "inherit"] });
    } catch (error) {
      log("the lock client did not start: " + (error instanceof Error ? error.message : String(error)));
      this.ended(null, null);
      return;
    }
    this.child = child;
    this.zoneTold = "";
    this.tell(child, this.values);
    this.tellZone(this.zone());
    const decoder = new TextDecoder();
    let buffered = "";
    let overlong = false;
    child.stdout?.on("data", (chunk: Uint8Array) => {
      if (overlong) return;
      const taken = splitLines(buffered, decoder.decode(chunk, { stream: true }));
      buffered = taken.rest;
      if ([...taken.lines, taken.rest].some((line) => Buffer.byteLength(line, "utf8") > LINE_MAX)) {
        overlong = true;
        buffered = "";
        log("a line longer than the lock client sends; ending the client");
        // No handler of a client that broke its lines runs, so nothing of it gives up the lock on the way out; its exit is an end like any other.
        child.kill("SIGKILL");
        return;
      }
      for (const line of taken.lines) this.heard(child, line);
    });
    child.stdin?.on("error", (error: Error) => {
      log("could not write to the lock client: " + error.message);
    });
    child.on("error", (error: Error) => {
      log("the lock client failed: " + error.message);
      this.ended(child, null);
    });
    child.on("exit", (code: number | null) => {
      this.ended(child, code);
    });
  }

  private heard(child: ChildProcess, line: string): void {
    if (this.child !== child) return;
    if (line === LOCKED) {
      log(LOCKED);
      this.show(true);
      const held = this.held;
      this.held = null;
      held?.();
    } else if (line === RELEASED) {
      log(RELEASED);
      this.show(false);
    } else if (line.startsWith(SUBMIT)) {
      this.relay(child, line.slice(SUBMIT.length));
    } else {
      log("a line the lock client does not send");
    }
  }

  /** Ask identity to unlock with the client's secret and tell the client identity's word. */
  private relay(child: ChildProcess, secret: string): void {
    let word: string;
    try {
      word = this.auth.said(secret);
    } catch (error) {
      // Only a safe start throws here, when identity did not answer; the client's own watch already reads that as locked.
      log("identity did not answer the unlock: " + (error instanceof Error ? error.message : String(error)));
      return;
    }
    child.stdin?.write(SAID + word + "\n");
  }

  /** The client ended (null: it never started): start it again, or end the session. */
  private ended(child: ChildProcess | null, code: number | null): void {
    if (this.child !== child || this.stopped) return;
    this.child = null;
    this.show(true);
    if (this.safe) {
      log("the lock client ended; it starts again in a second");
      setTimeout(() => this.spawnClient(), SAFE_RESTART_MS);
      return;
    }
    if (code === EXIT_REFUSED) this.endSession("the compositor refused the lock: another program holds it");
    const now = Date.now();
    this.ends = [...this.ends.filter((at) => now - at < ENDS_WINDOW_MS), now];
    if (this.ends.length >= ENDS_MAX) this.endSession("the lock client ended " + String(ENDS_MAX) + " times within a minute");
    log("the lock client ended; starting it again");
    this.spawnClient();
  }

  private show(locked: boolean): void {
    if (this.shown === locked) return;
    this.shown = locked;
    this.changed();
  }

  private endSession(why: string): never {
    log(why + "; ending the session");
    process.exit(EXIT_RESTART);
  }
}
