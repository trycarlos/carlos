/**
 * @file SMS over ModemManager: read the messages the modem holds, keep carlOS's own copy of
 * them (the `message` model, with a `conversation` row per number kept up to date beside it; the
 * old `messages.jsonl` is brought in once), and send one. The command runner, the store directory and
 * the clock are fields, so tests run it against fakes; without a modem or mmcli a call answers
 * empty (or "No modem") quickly and never throws. It never deletes anything from the modem: Chatty
 * may take the messages later. Message text and numbers are never written to a log.
 */
import { existsSync, readFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import conversationModel from "@carlos/models/conversation.ts";
import messageModel from "@carlos/models/message.ts";
import type { Conversation, Message, SendResult } from "../contract.ts";
import { parseJson, recordOf } from "../host/check.ts";
import { RunResult, run as hostRun } from "../host/run.ts";
import type { Runner as Run } from "../host/run.ts";
import { defineService, method, type Service } from "../host/service.ts";

export { RunResult } from "../host/run.ts";
export type { Runner as Run, RunOptions } from "../host/run.ts";

/** Who a handle belongs to, looked up when a conversation is summarized. */
export interface MessageLookup {
  lookup(handle: string): Promise<{ person: string; name: string; picture: string } | null>;
}

export interface MessagesOptions {
  /** The directory the old store (`messages.jsonl`) lives in. */
  dir: string;
  run?: Run;
  clock?: () => number;
  /** People, which names the other side from its records. */
  lookup?: MessageLookup;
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

/** A stored line back into a Message, or null for a line that is not one. */
const messageOf = (line: string): Message | null => {
  const value = recordOf(parseJson(line));
  if (value === null) return null;
  const id = stringOf(value["id"]);
  const number = stringOf(value["number"]);
  if (id.length === 0 || number.length === 0) return null;
  return {
    id,
    number,
    text: stringOf(value["text"]),
    at: typeof value["at"] === "number" ? value["at"] : 0,
    mine: value["mine"] === true,
    state: stringOf(value["state"]),
    read: value["read"] === true,
  };
};

export class Messages {
  run: Run;
  dir: string;
  clock: () => number;
  lookup: MessageLookup | null;
  private seen: Set<string>;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(options: MessagesOptions) {
    this.run = options.run ?? hostRun;
    this.dir = options.dir;
    this.clock = options.clock ?? (() => Date.now());
    this.lookup = options.lookup ?? null;
    this.seen = new Set();
  }

  private file(): string {
    return join(this.dir, "messages.jsonl");
  }

  /** Bring the old `messages.jsonl` into the `message` model once (when it holds none), kept as `messages.jsonl.bak`. */
  async open(): Promise<void> {
    if (!existsSync(this.file())) return;
    if ((await messageModel.count()) === 0) {
      let text = "";
      try {
        text = readFileSync(this.file(), "utf8");
      } catch {
        text = "";
      }
      const numbers = new Set<string>();
      for (const line of text.split("\n")) {
        if (line.length === 0) continue;
        const message = messageOf(line);
        if (message === null || (await messageModel.exists({ id: message.id }))) continue;
        await this.store(message);
        numbers.add(message.number);
      }
      for (const number of numbers) await this.summarize(number);
    }
    try {
      renameSync(this.file(), this.file() + ".bak");
    } catch {
      // Left where it is: the model holds its rows, so the next start only tries again.
    }
  }

  /** Read the modem's new messages into the rows now, then every 30 seconds. */
  start(): void {
    if (this.timer !== null) return;
    void this.conversations().catch(() => undefined);
    this.timer = setInterval(() => void this.conversations().catch(() => undefined), 30000);
  }

  stop(): void {
    if (this.timer === null) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  private async store(message: Message): Promise<void> {
    await messageModel.add({ id: message.id, number: message.number, text: message.text, at: message.at, mine: message.mine, state: message.state, read: message.read });
  }

  /** Every message of a number, oldest first. */
  private async thread(number: string): Promise<Message[]> {
    const thread: Message[] = [];
    for (const row of await messageModel.getAll({ where: { number }, order: [{ field: "at", direction: "asc" }] })) {
      const message = messageOf(JSON.stringify(row));
      if (message !== null) thread.push(message);
    }
    return thread;
  }

  /** A number's `conversation` row (its id the number): the last message's first line, its time and the unread count. */
  private async summarize(number: string): Promise<void> {
    const thread = await this.thread(number);
    const last = thread[thread.length - 1];
    const exists = await conversationModel.exists({ id: number });
    if (last === undefined) {
      if (exists) await conversationModel.remove(number);
      return;
    }
    const found = this.lookup === null ? null : await this.lookup.lookup(number);
    const row = { number, name: found === null ? "" : found.name, last: last.text.split("\n")[0] ?? "", at: last.at, unread: thread.filter((message) => !message.read).length };
    if (exists) await conversationModel.edit(number, row);
    else await conversationModel.add({ id: number, number: row.number, name: row.name, last: row.last, at: row.at, unread: row.unread });
  }

  private async unique(base: string): Promise<string> {
    let id = base;
    let suffix = 2;
    while (await messageModel.exists({ id })) {
      id = base + "#" + String(suffix);
      suffix += 1;
    }
    return id;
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

  /** Read the modem's messages into the store, once each (by number, timestamp and text). */
  private async sync(): Promise<void> {
    const index = await this.modemIndex();
    if (index.length === 0) return;
    const listed = await this.run("mmcli", ["-m", index, "--messaging-list-sms", "-J"]);
    if (listed.code !== 0) return;
    const document = recordOf(parseJson(listed.stdout));
    if (document === null) return;
    // mmcli prints the list under one flat key, {"modem.messaging.sms": [paths]}; a nested
    // modem.messaging.sms is read too.
    const flat = document["modem.messaging.sms"];
    const modem = recordOf(document["modem"]);
    const messaging = modem === null ? null : recordOf(modem["messaging"]);
    const nested = messaging === null ? undefined : messaging["sms"];
    const paths: unknown[] = Array.isArray(flat) ? flat : Array.isArray(nested) ? nested : [];
    const pending = new Set<string>();
    const fresh: string[] = [];
    const touched = new Set<string>();
    for (const item of paths) {
      if (typeof item !== "string") continue;
      if (this.seen.has(item) || pending.has(item)) continue;
      pending.add(item);
      fresh.push(item);
    }
    const details = await Promise.all(fresh.map((path) => this.run("mmcli", ["-s", path, "-J"])));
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
      if (await messageModel.exists({ id })) {
        this.seen.add(path);
        continue;
      }
      await this.store({ id, number, text, at, mine, state, read: mine });
      touched.add(number);
      this.seen.add(path);
    }
    for (const number of touched) await this.summarize(number);
  }

  /** One row per number, the last message's first line, most recent conversation first. */
  async conversations(): Promise<Conversation[]> {
    await this.sync();
    const list: Conversation[] = [];
    for (const row of await conversationModel.getAll({ order: [{ field: "at", direction: "desc" }] })) {
      list.push({
        number: typeof row["number"] === "string" ? row["number"] : "",
        last: typeof row["last"] === "string" ? row["last"] : "",
        at: typeof row["at"] === "number" ? row["at"] : 0,
        unread: typeof row["unread"] === "number" ? row["unread"] : 0,
      });
    }
    return list;
  }

  /** A number's messages, oldest first; reading one marks its received messages read. */
  async conversation(number: string): Promise<Message[]> {
    await this.sync();
    const thread = await this.thread(number);
    let changed = false;
    for (const message of thread) {
      if (message.read) continue;
      message.read = true;
      await messageModel.edit(message.id, { read: true });
      changed = true;
    }
    if (changed) await this.summarize(number);
    return thread;
  }

  async send(number: string, text: string): Promise<SendResult> {
    if (!NUMBER.test(number)) return { ok: false, error: "Enter a number with 3 to 20 digits" };
    if (text.length < 1 || text.length > 1000) {
      return { ok: false, error: "A message can be between 1 and 1000 characters" };
    }
    const index = await this.modemIndex();
    if (index.length === 0) return { ok: false, error: "No modem" };
    const safe = text.replace(/'/g, "\u2019");
    const created = await this.run("mmcli", ["-m", index, "--messaging-create-sms=number='" + number + "',text='" + safe + "'"]);
    const path = created.code === 0 ? smsPathOf(created.stdout) : "";
    let ok = false;
    let state = "failed";
    if (path.length > 0) {
      const sent = await this.run("mmcli", ["-s", path, "--send"]);
      if (sent.code === 0) {
        ok = true;
        state = "sent";
      }
      this.seen.add(path);
    }
    const at = this.clock();
    const id = await this.unique((path.length > 0 ? path : "local") + "@" + String(at));
    await this.store({ id, number, text, at, mine: true, state, read: true });
    await this.summarize(number);
    return ok ? { ok: true, error: "" } : { ok: false, error: "Could not send" };
  }
}

export const messagesService = (messages: Messages): Service =>
  defineService({
    name: "messages",
    methods: [
      method("messagesAvailable", [], () => messages.available()),
    ],
    events: [],
  });
