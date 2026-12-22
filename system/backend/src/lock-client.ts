// Relay settings and unlock requests between the native lock client and Identity.
import { readSync, writeSync } from "node:fs";
import { onChange } from "@lightstart/light/model";
import settingModel from "@carlos/models/setting.ts";
import { EXIT_RESTART, type Auth } from "./auth.ts";
import { SETTINGS_ID } from "./settings.ts";
import { ZONE_NAME } from "./timezone.ts";

declare function lockChannelInit(): number;
declare function lockChannelNext(): number;
declare function lockChannelCurrent(): number;

const EMPTY = -1;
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
  private socket = EMPTY;
  private held: (() => void) | null = null;
  private stopped = false;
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
    this.tell(next);
  }

  tellZone(name: string): void {
    if (this.socket === EMPTY || !ZONE_NAME.test(name) || name === this.zoneTold) return;
    this.zoneTold = name;
    this.tell([SET + "zone " + name]);
  }

  private tell(lines: string[]): void {
    for (const line of lines) {
      if (this.socket === EMPTY || lockChannelCurrent() !== this.socket) return;
      const data = Buffer.from(line + "\n");
      try {
        if (writeSync(this.socket, data) !== data.length) process.exit(EXIT_RESTART);
      } catch (error) {
        if (lockChannelCurrent() !== this.socket) return;
        log("cannot send to the lock: " + (error instanceof Error ? error.message : String(error)));
        process.exit(EXIT_RESTART);
      }
    }
  }

  get locked(): boolean {
    return this.shown;
  }

  start(held: () => void): void {
    if (lockChannelInit() !== 0) process.exit(EXIT_RESTART);
    this.held = held;
    process.stdin.on("data", (events: Uint8Array) => {
      // A wakeup can signal either a packet or the loss of a lock client.
      for (let count = events.length; !this.stopped && count > 0; count--) {
        const socket = lockChannelNext();
        if (socket === EMPTY) {
          if (lockChannelCurrent() !== this.socket || this.socket === EMPTY) {
            this.socket = EMPTY;
            this.show(true);
          }
          return;
        }
        if (socket < 0) process.exit(EXIT_RESTART);
        this.receive(socket);
      }
    });
    process.stdin.on("end", () => {
      if (!this.stopped) process.exit(EXIT_RESTART);
    });
  }

  stop(): void {
    this.stopped = true;
    this.socket = EMPTY;
  }

  private receive(socket: number): void {
    // Read one extra byte to detect truncated packets.
    const data = Buffer.alloc(LINE_MAX + 2);
    const count = readSync(socket, data, 0, data.length, null);
    if (lockChannelCurrent() !== socket) return;
    const packet = data.subarray(0, count).toString("utf8");
    if (count > LINE_MAX + 1 || !packet.endsWith("\n") || packet.indexOf("\n") !== packet.length - 1) {
      log("invalid lock packet");
      process.exit(EXIT_RESTART);
    }
    const line = packet.slice(0, -1);
    if (line === LOCKED) {
      this.socket = socket;
      this.zoneTold = "";
      this.tell(this.values);
      this.tellZone(this.zone());
      this.show(true);
      const held = this.held;
      this.held = null;
      held?.();
    } else if (socket !== this.socket) {
      process.exit(EXIT_RESTART);
    } else if (line === RELEASED) {
      this.show(false);
    } else if (line.startsWith(SUBMIT)) {
      this.relay(line.slice(SUBMIT.length));
    } else {
      log("unknown lock message");
      process.exit(EXIT_RESTART);
    }
  }

  private relay(secret: string): void {
    if (lockChannelCurrent() !== this.socket) return;
    try {
      this.tell([SAID + this.auth.said(secret)]);
    } catch (error) {
      log("identity did not answer: " + (error instanceof Error ? error.message : String(error)));
    }
  }

  private show(locked: boolean): void {
    if (this.shown === locked) return;
    this.shown = locked;
    this.changed();
  }
}
