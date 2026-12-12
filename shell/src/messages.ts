/**
 * @file Messages, as a broker: providers (SMS first, pushed from ModemManager's signals) send for a
 * conversation and hand what arrives to the broker, which keeps carlOS's own copy of it (the
 * `message` model, with a `conversation` row per thread kept up to date beside it; the old
 * `messages.jsonl` is brought in once). A conversation belongs to one provider: SMS keeps the
 * number as its id, another provider's is `<provider>:<handle>`. Names come from People's lookup.
 * Message text and numbers are never written to a log.
 */
import { existsSync, readFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import conversationModel from "@carlos/models/conversation.ts";
import messageModel from "@carlos/models/message.ts";
import { telHandle } from "@carlos/models/phone-number.ts";
import type { Conversation, Message, SendResult } from "../contract.ts";
import { parseJson, recordOf } from "../host/check.ts";
import { run as hostRun } from "../host/run.ts";
import type { Runner as Run } from "../host/run.ts";
import { defineService, method, type Service } from "../host/service.ts";
import { SmsProvider } from "./providers/sms.ts";

export { RunResult } from "../host/run.ts";
export type { Runner as Run, RunOptions } from "../host/run.ts";
export { SmsProvider } from "./providers/sms.ts";
export type { SmsOptions } from "./providers/sms.ts";

/** What a provider hands the broker when a message arrives. */
export interface Incoming {
  provider: string;
  handle: string;
  text: string;
  at: number;
  id: string;
}

/** A way to send and hear messages, behind the broker: SMS first, an app later. */
export interface MessageProvider {
  id: string;
  send(handle: string, text: string): Promise<{ id: string; state: "sent" | "failed" }>;
  start(onMessage: (m: Incoming) => void): () => void;
}

/** A message an app delivers to the broker. */
export interface AppMessage {
  id: string;
  handle: string;
  text: string;
  at: number;
}

/** How a provider app is asked to send: the app's id and what the person wrote. */
export interface MessageRequest {
  action: "send";
  id: string;
  handle: string;
  text: string;
}

/** Sends a message request to the app that provides it, through the page. */
export type MessageForward = (app: string, request: MessageRequest) => void;

/** An app's conversation, as the broker's provider: the person writes, the app sends. */
class AppMessageProvider implements MessageProvider {
  id: string;
  private app: string;
  private forward: MessageForward;
  private onMessage: ((message: Incoming) => void) | null;
  private next: number;

  constructor(app: string, forward: MessageForward) {
    this.app = app;
    this.id = "app:" + app;
    this.forward = forward;
    this.onMessage = null;
    this.next = 0;
  }

  send(handle: string, text: string): Promise<{ id: string; state: "sent" | "failed" }> {
    this.next += 1;
    const id = this.id + ":" + String(this.next);
    this.forward(this.app, { action: "send", id, handle, text });
    return Promise.resolve({ id, state: "sent" });
  }

  start(onMessage: (message: Incoming) => void): () => void {
    this.onMessage = onMessage;
    return () => {
      this.onMessage = null;
    };
  }

  deliver(message: AppMessage): void {
    this.onMessage?.({ provider: this.id, handle: message.handle, text: message.text, at: message.at, id: message.id });
  }
}

/** A provider the broker can also read on demand (SMS reads the modem); its rows may carry `mine`. */
interface ReadableProvider extends MessageProvider {
  sync(): Promise<(Incoming & { mine?: boolean })[]>;
  remove?(id: string): Promise<void>;
}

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
  /** Starts the SMS provider's D-Bus monitor; it calls `changed` when a Messaging signal arrives. */
  watch?: (changed: () => void) => void | (() => void);
  /** How often SMS reads the modem as a safety net, in milliseconds. */
  pollMs?: number;
  emitMessage?: (message: Message) => void;
  emitConversation?: (conversation: Conversation) => void;
  /** How an app provider is asked to send; the page relays it to the app's frame. */
  forwardToApp?: MessageForward;
}

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

/** A row written before providers existed is SMS. */
const providerOf = (value: unknown): string => {
  const text = stringOf(value);
  return text.length === 0 ? "sms" : text;
};

/** The conversation's id for a provider and a handle: the number itself for SMS, `<provider>:<handle>` otherwise. */
const idOf = (provider: string, handle: string): string => (provider === "sms" ? handle : provider + ":" + handle);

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
    provider: providerOf(value["provider"]),
  };
};

/** A conversation row as the page reads it, with old rows filled in as SMS. */
const conversationOf = (row: Record<string, unknown>): Conversation => {
  const provider = providerOf(row["provider"]);
  const number = stringOf(row["number"]);
  const handle = stringOf(row["handle"]);
  return {
    number,
    last: stringOf(row["last"]),
    at: typeof row["at"] === "number" ? row["at"] : 0,
    unread: typeof row["unread"] === "number" ? row["unread"] : 0,
    provider,
    handle: handle.length > 0 ? handle : provider === "sms" ? telHandle(number, "") : number,
    person: stringOf(row["person"]),
    draft: stringOf(row["draft"]),
  };
};

export class Messages {
  run: Run;
  dir: string;
  clock: () => number;
  lookup: MessageLookup | null;
  private emitMessage: (message: Message) => void;
  private emitConversation: (conversation: Conversation) => void;
  private providers: Map<string, MessageProvider>;
  private appProviders: Map<string, AppMessageProvider>;
  private forwardToApp: MessageForward;
  private stops: Map<string, () => void>;
  private sms: SmsProvider;
  private smsStarted: boolean;

  constructor(options: MessagesOptions) {
    this.run = options.run ?? hostRun;
    this.dir = options.dir;
    this.clock = options.clock ?? (() => Date.now());
    this.lookup = options.lookup ?? null;
    this.emitMessage = options.emitMessage ?? (() => {});
    this.emitConversation = options.emitConversation ?? (() => {});
    this.forwardToApp = options.forwardToApp ?? (() => {});
    this.providers = new Map();
    this.appProviders = new Map();
    this.stops = new Map();
    this.smsStarted = false;
    this.sms = new SmsProvider({
      run: this.run,
      clock: this.clock,
      watch: options.watch,
      pollMs: options.pollMs,
    });
    this.providers.set(this.sms.id, this.sms);
  }

  private file(): string {
    return join(this.dir, "messages.jsonl");
  }

  /** Register a provider; it starts hearing messages at once. */
  addProvider(provider: MessageProvider): void {
    this.removeProvider(provider.id);
    this.providers.set(provider.id, provider);
    this.stops.set(provider.id, provider.start((message) => this.receive(message)));
  }

  /**
   * An app's message: the first delivers it as a provider (`app:<id>`), and the broker keeps it as
   * any other conversation and pushes it to the page.
   */
  async deliver(app: string, message: AppMessage): Promise<void> {
    if (!this.appProviders.has(app)) {
      const provider = new AppMessageProvider(app, this.forwardToApp);
      this.appProviders.set(app, provider);
      this.addProvider(provider);
    }
    await this.receive({ provider: "app:" + app, handle: message.handle, text: message.text, at: message.at, id: message.id });
  }

  /** Unregister a provider and stop its subscription. */
  removeProvider(id: string): void {
    const stop = this.stops.get(id);
    if (stop !== undefined) stop();
    this.stops.delete(id);
    this.providers.delete(id);
  }

  /** Start every provider (SMS subscribes to the modem's signals here). */
  start(): void {
    if (!this.smsStarted) {
      this.smsStarted = true;
      this.stops.set(this.sms.id, this.sms.start((message) => this.receive(message)));
    }
    for (const [id, provider] of this.providers) {
      if (id !== this.sms.id && !this.stops.has(id)) {
        this.stops.set(id, provider.start((message) => this.receive(message)));
      }
    }
  }

  stop(): void {
    for (const stop of this.stops.values()) stop();
    this.stops.clear();
    this.smsStarted = false;
  }

  /** Whether a modem with messaging is there to read and send through. */
  async available(): Promise<boolean> {
    return await this.sms.available();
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
      for (const number of numbers) await this.summarize(number, "sms", telHandle(number, ""));
    }
    try {
      renameSync(this.file(), this.file() + ".bak");
    } catch {
      // Left where it is: the model holds its rows, so the next start only tries again.
    }
  }

  private async store(message: Message): Promise<void> {
    await messageModel.add({
      id: message.id,
      number: message.number,
      text: message.text,
      at: message.at,
      mine: message.mine,
      state: message.state,
      read: message.read,
      provider: providerOf(message.provider),
    });
  }

  /** Every message of a conversation, oldest first. */
  private async thread(id: string): Promise<Message[]> {
    const thread: Message[] = [];
    for (const row of await messageModel.getAll({ where: { number: id }, order: [{ field: "at", direction: "asc" }] })) {
      const message = messageOf(JSON.stringify(row));
      if (message !== null) thread.push(message);
    }
    return thread;
  }

  /** A conversation's row: the last message's first line, its time, the unread count and the person. */
  private async summarize(id: string, provider: string, handle: string): Promise<Conversation | null> {
    const thread = await this.thread(id);
    const last = thread[thread.length - 1];
    const current = await conversationModel.get(id);
    const exists = current !== null;
    if (last === undefined) {
      if (exists) await conversationModel.remove(id);
      return null;
    }
    const stored = handle.length > 0 ? handle : provider === "sms" ? telHandle(id, "") : id;
    // A People that cannot answer leaves the sender unnamed; the message is kept all the same.
    let found: { person: string; name: string; picture: string } | null = null;
    if (this.lookup !== null) {
      try {
        found = await this.lookup.lookup(stored);
      } catch {
        found = null;
      }
    }
    const row = {
      number: id,
      name: found === null ? "" : found.name,
      last: last.text.split("\n")[0] ?? "",
      at: last.at,
      unread: thread.filter((message) => !message.read).length,
      provider,
      handle: stored,
      person: found === null ? "" : found.person,
    };
    if (exists) {
      const draft = current !== null && typeof current["draft"] === "string" ? current["draft"] : "";
      await conversationModel.edit(id, { ...row, draft });
      return conversationOf({ ...row, draft } as unknown as Record<string, unknown>);
    }
    const added = { id, number: row.number, name: row.name, last: row.last, at: row.at, unread: row.unread, provider: row.provider, handle: row.handle, person: row.person, draft: "" };
    await conversationModel.add(added);
    return conversationOf(added as unknown as Record<string, unknown>);
  }

  /** Store what a provider handed over, keep its conversation in step, and push both to the page. */
  private async receive(incoming: Incoming & { mine?: boolean }): Promise<void> {
    const provider = providerOf(incoming.provider);
    const handle = incoming.handle;
    const id = idOf(provider, handle);
    const message: Message = {
      id: provider === "sms" ? incoming.id : provider + ":" + incoming.id,
      number: id,
      text: incoming.text,
      at: incoming.at,
      mine: incoming.mine === true,
      state: incoming.mine === true ? "sent" : "received",
      read: incoming.mine === true,
      provider,
    };
    if (await messageModel.exists({ id: message.id })) {
      const owner = this.providers.get(provider);
      const remove = owner === undefined ? undefined : (owner as ReadableProvider).remove;
      if (owner !== undefined && typeof remove === "function") await remove.call(owner, message.id);
      return;
    }
    await this.store(message);
    const summary = await this.summarize(id, provider, provider === "sms" ? telHandle(handle, "") : handle);
    this.emitMessage(message);
    if (summary !== null) this.emitConversation(summary);
    const owner = this.providers.get(provider);
    if (owner !== undefined) {
      const remove = (owner as ReadableProvider).remove;
      if (typeof remove === "function") await remove.call(owner, message.id);
    }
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

  /** Read every provider that can be read on demand (the modem), storing what is new. */
  private async sync(): Promise<void> {
    for (const provider of this.providers.values()) {
      const readable = provider as ReadableProvider;
      if (typeof readable.sync !== "function") continue;
      for (const message of await readable.sync()) await this.receive(message);
    }
  }

  /** One row per conversation, the last message's first line, most recent first. */
  async conversations(): Promise<Conversation[]> {
    await this.sync();
    const list: Conversation[] = [];
    for (const row of await conversationModel.getAll({ order: [{ field: "at", direction: "desc" }] })) {
      list.push(conversationOf(row));
    }
    return list;
  }

  /** A conversation's messages, oldest first; reading one marks its received messages read. */
  async conversation(id: string): Promise<Message[]> {
    await this.sync();
    const current = await conversationModel.get(id);
    const provider = current === null ? "sms" : providerOf(current["provider"]);
    const handle = current === null ? (provider === "sms" ? telHandle(id, "") : id) : stringOf(current["handle"]);
    const thread = await this.thread(id);
    let changed = false;
    for (const message of thread) {
      if (message.read) continue;
      message.read = true;
      await messageModel.edit(message.id, { read: true });
      changed = true;
    }
    if (changed) {
      const summary = await this.summarize(id, provider, handle);
      if (summary !== null) this.emitConversation(summary);
    }
    return thread;
  }

  async send(conversation: string, text: string): Promise<SendResult> {
    const current = await conversationModel.get(conversation);
    const providerId = current === null ? "sms" : providerOf(current["provider"]);
    const provider = this.providers.get(providerId);
    if (provider === undefined) return { ok: false, error: "No provider for this conversation" };
    const handle = current === null ? conversation : stringOf(current["handle"]).length > 0 ? stringOf(current["handle"]) : conversation;
    const result = await provider.send(handle, text);
    const error = (result as { error?: string }).error ?? "Could not send";
    const at = this.clock();
    const id = await this.unique(result.id.length > 0 ? result.id : "local@" + String(at));
    const message: Message = {
      id,
      number: conversation,
      text,
      at,
      mine: true,
      state: result.state,
      read: true,
      provider: providerId,
    };
    await this.store(message);
    const summary = await this.summarize(conversation, providerId, providerId === "sms" ? telHandle(handle.replace(/^tel:/, ""), "") : handle);
    this.emitMessage(message);
    if (summary !== null) this.emitConversation(summary);
    return result.state === "sent" ? { ok: true, error: "" } : { ok: false, error };
  }

  /** Forget a conversation: its messages and its row. */
  async remove(conversation: string): Promise<void> {
    for (const row of await messageModel.getAll({ where: { number: conversation } })) {
      await messageModel.remove(String(row["id"]));
    }
    if (await conversationModel.get(conversation) !== null) await conversationModel.remove(conversation);
  }

  /** Keep the text the person typed and did not send yet. */
  async setDraft(conversation: string, text: string): Promise<void> {
    const current = await conversationModel.get(conversation);
    if (current === null) return;
    await conversationModel.edit(conversation, { draft: text });
    this.emitConversation(conversationOf({ ...current, draft: text } as unknown as Record<string, unknown>));
  }
}

export const messagesService = (messages: Messages): Service =>
  defineService({
    name: "messages",
    methods: [
      method("messagesAvailable", [], () => messages.available()),
    ],
    events: ["message", "conversation", "messageProvider"],
  });
