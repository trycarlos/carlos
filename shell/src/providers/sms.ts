/**
 * @file SMS over ModemManager, as one messages provider: reading the messages the modem holds,
 * and sending one. It never deletes anything from the modem: Chatty may take the messages later
 * (`remove` exists for when carlOS is the only reader, and nothing calls it yet). A D-Bus monitor on
 * `org.freedesktop.ModemManager1.Modem.Messaging` (`Added` and `Deleted`) says when to look again,
 * so a message is pushed rather than found by polling; the 5-minute read is only a safety net.
 * Without a modem or mmcli a read answers empty and a send fails quickly; nothing throws. Message
 * text and numbers are never written to a log.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { parseJson, recordOf } from "../../host/check.ts";
import { RunResult, run as hostRun } from "../../host/run.ts";
import type { Runner as Run } from "../../host/run.ts";
import type { Incoming, MessageProvider } from "../messages.ts";

export { RunResult } from "../../host/run.ts";
export type { Runner as Run, RunOptions } from "../../host/run.ts";

/** An incoming SMS, and whether this device sent it (read from the modem's own rows). */
export interface ReadMessage extends Incoming {
  mine?: boolean;
}

export interface SmsOptions {
  run?: Run;
  clock?: () => number;
  /** Starts the D-Bus monitor; it calls `changed` when a Messaging signal arrives. */
  watch?: (changed: () => void) => void | (() => void);
  /** How often the safety net reads the modem, in milliseconds. */
  pollMs?: number;
}

/** Digits, an optional leading +, and 3 to 20 digits in all. */
const NUMBER = /^\+?\d{3,20}$/;

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

/** The modem's index from its D-Bus path: "/org/freedesktop/ModemManager1/Modem/0" -> "0". */
const indexOf = (path: string): string => {
  const at = path.lastIndexOf("/");
  const index = at >= 0 ? path.slice(at + 1) : path;
  return /^\d+$/.test(index) ? index : "";
};

const smsPathOf = (text: string): string => {
  const match = /\/org\/freedesktop\/ModemManager1\/SMS\/\d+/.exec(text);
  return match === null ? "" : match[0];
};

/** The modem prints an hours-only offset ("-03"); Date.parse needs "-03:00" (and "-0300"). */
const parseTimestamp = (timestamp: string): number => {
  if (timestamp.length === 0) return NaN;
  const fixed = timestamp.replace(/([+-]\d{2})(\d{2})$/, "$1:$2").replace(/([+-]\d{2})$/, "$1:00");
  return Date.parse(fixed);
};

/** FNV-1a over the text, as 8 hex digits: part of a received message's id. */
const hashOf = (text: string): string => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
};

/** The D-Bus monitor: a Messaging `Added` or `Deleted` says to look at the modem again; a lost monitor comes back. */
const defaultWatch = (changed: () => void): (() => void) => {
  let current: ChildProcess | null = null;
  let stopped = false;
  const start = (): void => {
    if (stopped) return;
    let child: ChildProcess;
    try {
      child = spawn("gdbus", ["monitor", "--system", "--dest", "org.freedesktop.ModemManager1"], {
        stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      setTimeout(start, 2000);
      return;
    }
    current = child;
    child.stdout?.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      if (text.includes("Messaging") && (text.includes("Added") || text.includes("Deleted"))) changed();
    });
    child.on("error", () => setTimeout(start, 2000));
    child.on("exit", () => setTimeout(start, 2000));
  };
  start();
  return () => {
    stopped = true;
    try {
      current?.kill("SIGTERM");
    } catch {
      // Already gone.
    }
  };
};

export class SmsProvider implements MessageProvider {
  id = "sms";
  run: Run;
  clock: () => number;
  watch: (changed: () => void) => void | (() => void);
  pollMs: number;
  private onMessage: ((message: Incoming) => void) | null;
  private seen: Set<string>;
  private paths: Map<string, string>;
  private timer: ReturnType<typeof setInterval> | null;
  private unwatch: (() => void) | null;

  constructor(options: SmsOptions = {}) {
    this.run = options.run ?? hostRun;
    this.clock = options.clock ?? (() => Date.now());
    this.watch = options.watch ?? defaultWatch;
    this.pollMs = options.pollMs ?? 5 * 60 * 1000;
    this.onMessage = null;
    this.seen = new Set();
    this.paths = new Map();
    this.timer = null;
    this.unwatch = null;
  }

  /** Subscribe to the modem's Messaging signals and start the safety net; the returned function stops both. */
  start(onMessage: (message: Incoming) => void): () => void {
    if (this.timer !== null) return () => this.stop();
    this.onMessage = onMessage;
    const stop = this.watch(() => void this.deliver());
    this.unwatch = typeof stop === "function" ? stop : null;
    void this.deliver();
    this.timer = setInterval(() => void this.deliver(), this.pollMs);
    return () => this.stop();
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    if (this.unwatch !== null) this.unwatch();
    this.unwatch = null;
    this.onMessage = null;
  }

  private async deliver(): Promise<void> {
    const messages = await this.sync();
    for (const message of messages) this.onMessage?.(message);
  }

  /** The first modem's index, or "" without one. */
  private async modemIndex(): Promise<string> {
    const listed = await this.run("mmcli", ["-L", "-J"]);
    if (listed.code !== 0) return "";
    const list = recordOf(parseJson(listed.stdout));
    const paths: unknown[] = list !== null && Array.isArray(list["modem-list"]) ? list["modem-list"] : [];
    const path = paths.find((item): item is string => typeof item === "string");
    if (path === undefined) return "";
    return indexOf(path);
  }

  /** A modem whose messaging answers: the one carlOS can read and send through. */
  async available(): Promise<boolean> {
    const index = await this.modemIndex();
    if (index.length === 0) return false;
    const listed = await this.run("mmcli", ["-m", index, "--messaging-list-sms", "-J"]);
    return listed.code === 0;
  }

  /** Read the modem's messages not read before, once each (by number, timestamp and text). */
  async sync(): Promise<ReadMessage[]> {
    const index = await this.modemIndex();
    if (index.length === 0) return [];
    const listed = await this.run("mmcli", ["-m", index, "--messaging-list-sms", "-J"]);
    if (listed.code !== 0) return [];
    const document = recordOf(parseJson(listed.stdout));
    if (document === null) return [];
    // mmcli prints the list under one flat key, {"modem.messaging.sms": [paths]}; a nested
    // modem.messaging.sms is read too.
    const flat = document["modem.messaging.sms"];
    const modem = recordOf(document["modem"]);
    const messaging = modem === null ? null : recordOf(modem["messaging"]);
    const nested = messaging === null ? undefined : messaging["sms"];
    const paths: unknown[] = Array.isArray(flat) ? flat : Array.isArray(nested) ? nested : [];
    const pending = new Set<string>();
    const fresh: string[] = [];
    for (const item of paths) {
      if (typeof item !== "string") continue;
      if (this.seen.has(item) || pending.has(item)) continue;
      pending.add(item);
      fresh.push(item);
    }
    const details = await Promise.all(fresh.map((path) => this.run("mmcli", ["-s", path, "-J"])));
    const messages: ReadMessage[] = [];
    for (let i = 0; i < fresh.length; i += 1) {
      const path = fresh[i] ?? "";
      if (this.seen.has(path)) continue;
      const shown = details[i] ?? new RunResult(-1, "", "", false);
      if (shown.code !== 0) continue;
      const detailDocument = recordOf(parseJson(shown.stdout));
      if (detailDocument === null) continue;
      const sms = recordOf(detailDocument["sms"]);
      if (sms === null) continue;
      const content = recordOf(sms["content"]);
      const properties = recordOf(sms["properties"]);
      const state = properties === null ? "" : stringOf(properties["state"]);
      // A multipart SMS in "receiving" has no complete text yet; a later sync retries it.
      if (state === "receiving") continue;
      const number = content === null ? "" : stringOf(content["number"]);
      if (number.length === 0) continue;
      const text = content === null ? "" : stringOf(content["text"]);
      const timestamp = properties === null ? "" : stringOf(properties["timestamp"]);
      const parsed = parseTimestamp(timestamp);
      if (!Number.isFinite(parsed) && timestamp.length === 0) continue;
      const at = Number.isFinite(parsed) ? parsed : this.clock();
      const pdu = properties === null ? "" : stringOf(properties["pdu-type"]);
      const mine = pdu === "submit" || state === "sent" || state === "sending" || state === "failed";
      // Keyed on what the message is, not its D-Bus path: ModemManager numbers the paths afresh
      // when it restarts, and the messages stay on the modem.
      const id = number + "@" + (Number.isFinite(parsed) ? String(at) : timestamp) + "#" + hashOf(text);
      this.seen.add(path);
      this.paths.set(id, path);
      messages.push({ provider: this.id, handle: number, text, at, id, mine });
    }
    return messages;
  }

  /** Delete a stored message from the modem; unused while another app may read the modem's copy. */
  async remove(id: string): Promise<void> {
    const path = this.paths.get(id);
    if (path === undefined) return;
    this.paths.delete(id);
    await this.run("mmcli", ["-m", "any", "--messaging-delete-sms=" + path]);
  }

  async send(handle: string, text: string): Promise<{ id: string; state: "sent" | "failed"; error?: string }> {
    const number = handle.replace(/^tel:/, "");
    if (!NUMBER.test(number)) return { id: "", state: "failed", error: "Enter a number with 3 to 20 digits" };
    if (text.length < 1 || text.length > 1000) {
      return { id: "", state: "failed", error: "A message can be between 1 and 1000 characters" };
    }
    const index = await this.modemIndex();
    if (index.length === 0) return { id: "", state: "failed", error: "No modem" };
    const safe = text.replace(/'/g, "\u2019");
    const created = await this.run("mmcli", ["-m", index, "--messaging-create-sms=number='" + number + "',text='" + safe + "'"]);
    const path = created.code === 0 ? smsPathOf(created.stdout) : "";
    let state: "sent" | "failed" = "failed";
    if (path.length > 0) {
      const sent = await this.run("mmcli", ["-s", path, "--send"]);
      state = sent.code === 0 ? "sent" : "failed";
      this.seen.add(path);
    }
    const at = this.clock();
    const id = (path.length > 0 ? path : "local") + "@" + String(at);
    return state === "sent" ? { id, state } : { id, state, error: "Could not send" };
  }
}
