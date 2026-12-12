/**
 * @file CardDAV accounts for People: an account added in People's settings discovers its address
 * books, keeps its password in carlOS's password store under `carddav:<id>` and registers a source
 * whose pull brings every book's cards into People. The accounts live in `carddav-accounts.json`
 * under the state folder, one entry per account, with no password; a sync keeps only what changed.
 * Pull only for now: writing a card back to the server is a later step.
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readJson, writeJson } from "../host/json-file.ts";
import { discover, pull } from "./carddav.ts";
import type { AddressBook, Card, PullResult } from "./carddav.ts";
import type { Passwords } from "./passwords.ts";
import type { People, RecordInput } from "./people.ts";
import { parseVCards } from "./vcard.ts";

/** One address book as the account file keeps it: where it is and how far it was read. */
export interface CardDavBookState {
  /** The book's absolute URL. */
  href: string;
  /** The book's display name, when the server gives one. */
  name: string;
  /** The server's sync-token, or "" when it has none. */
  syncToken: string;
  /** The server's ctag, or "" when it has none. */
  ctag: string;
}

/** One CardDAV account as the account file keeps it; the password is in the password store. */
export interface CardDavAccount {
  id: string;
  name: string;
  url: string;
  username: string;
  principal: string;
  home: string;
  books: CardDavBookState[];
  lastSync: number;
  lastError: string;
}

/** What adding an account is given. */
export interface CardDavAddInput {
  name: string;
  url: string;
  username: string;
  password: string;
}

/** What a sync answered. */
export interface CardDavSync {
  added: number;
  removed: number;
}

export interface CardDavAccountsOptions {
  /** The state folder holding `carddav-accounts.json`. */
  dir: string;
  /** People, which the accounts register their sources with. */
  people: People;
  /** carlOS's password store, keyed by `carddav:<id>`. */
  passwords: Passwords;
  /** The clock, for the last sync's time and a record's. */
  clock?: () => number;
  /** Reserved: the CardDAV client uses the global fetch. */
  fetch?: typeof fetch;
}

/** What one book's cache holds: its cards by href, and the state the next pull compares against. */
interface BookCache {
  cards: Map<string, Card>;
  state: PullResult;
}

const recordOfObject = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const numberOf = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);

const hostOf = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

/** The server's words in plainer ones: a refused login, an unreachable host, a wrong server. */
const plainError = (error: unknown): string => {
  const text = error instanceof Error ? error.message : String(error);
  if (text.includes("refused the password")) return "wrong password";
  if (text.includes("not a CardDAV server")) return "not a CardDAV server";
  if (text.includes("could not reach the server") || text.includes("did not answer in time")) return "server not found";
  return text;
};

const bookOf = (value: unknown): CardDavBookState | null => {
  const record = recordOfObject(value);
  if (record === null) return null;
  const href = stringOf(record["href"]);
  if (href.length === 0) return null;
  return {
    href,
    name: stringOf(record["name"]),
    syncToken: stringOf(record["syncToken"]),
    ctag: stringOf(record["ctag"]),
  };
};

const accountOf = (value: unknown): CardDavAccount | null => {
  const record = recordOfObject(value);
  if (record === null) return null;
  const id = stringOf(record["id"]);
  const url = stringOf(record["url"]);
  if (id.length === 0 || url.length === 0) return null;
  const books: CardDavBookState[] = [];
  for (const item of Array.isArray(record["books"]) ? (record["books"] as unknown[]) : []) {
    const book = bookOf(item);
    if (book !== null) books.push(book);
  }
  return {
    id,
    name: stringOf(record["name"]),
    url,
    username: stringOf(record["username"]),
    principal: stringOf(record["principal"]),
    home: stringOf(record["home"]),
    books,
    lastSync: numberOf(record["lastSync"]),
    lastError: stringOf(record["lastError"]),
  };
};

const copyOf = (account: CardDavAccount): CardDavAccount => {
  const books: CardDavBookState[] = [];
  for (const book of account.books) {
    books.push({ href: book.href, name: book.name, syncToken: book.syncToken, ctag: book.ctag });
  }
  return {
    id: account.id,
    name: account.name,
    url: account.url,
    username: account.username,
    principal: account.principal,
    home: account.home,
    books,
    lastSync: account.lastSync,
    lastError: account.lastError,
  };
};

export class CardDavAccounts {
  dir: string;
  people: People;
  passwords: Passwords;
  clock: () => number;
  private opened: boolean;
  private accounts: CardDavAccount[];
  private cache: Map<string, Map<string, BookCache>>;

  constructor(options: CardDavAccountsOptions) {
    this.dir = options.dir;
    this.people = options.people;
    this.passwords = options.passwords;
    this.clock = options.clock ?? (() => Date.now());
    this.opened = false;
    this.accounts = [];
    this.cache = new Map();
  }

  private file(): string {
    return join(this.dir, "carddav-accounts.json");
  }

  private sourceId(id: string): string {
    return "carddav:" + id;
  }

  private load(): void {
    this.accounts = [];
    const path = this.file();
    if (!existsSync(path)) return;
    const parsed = readJson(path);
    if (!Array.isArray(parsed)) return;
    for (const value of parsed as unknown[]) {
      const account = accountOf(value);
      if (account !== null) this.accounts.push(account);
    }
  }

  private save(): void {
    writeJson(this.file(), this.accounts, 0o600);
  }

  private find(id: string): CardDavAccount | null {
    for (const account of this.accounts) if (account.id === id) return account;
    return null;
  }

  private cacheFor(id: string): Map<string, BookCache> {
    let books = this.cache.get(id);
    if (books === undefined) {
      books = new Map();
      this.cache.set(id, books);
    }
    return books;
  }

  private register(id: string): void {
    this.people.addSource({
      id: this.sourceId(id),
      pull: () => this.pullAccount(id),
    });
  }

  private startTimer(): void {
    const timer = setInterval(() => {
      void this.syncAll();
    }, 15 * 60 * 1000);
    timer.unref();
  }

  /** Read the accounts, register their sources, pull once now and every 15 minutes after. */
  async open(): Promise<void> {
    if (this.opened) return;
    this.opened = true;
    this.load();
    for (const account of this.accounts) this.register(account.id);
    this.startTimer();
    await this.syncAll();
  }

  /** Every account, as the settings list shows them; no password is kept here. */
  list(): CardDavAccount[] {
    const list: CardDavAccount[] = [];
    for (const account of this.accounts) list.push(copyOf(account));
    return list;
  }

  /** Discover the server, keep the account and its password, and pull its books into People. */
  async add(input: CardDavAddInput): Promise<{ id: string }> {
    await this.open();
    const url = input.url.trim();
    const username = input.username;
    const password = input.password;
    let discovery;
    try {
      discovery = await discover({ url, username, password });
    } catch (error) {
      throw new Error(plainError(error));
    }
    const id = randomUUID();
    const name = input.name.trim();
    const books: CardDavBookState[] = [];
    for (const book of discovery.books) {
      books.push({ href: book.url, name: book.name, syncToken: book.syncToken, ctag: book.ctag });
    }
    const account: CardDavAccount = {
      id,
      name: name.length > 0 ? name : hostOf(url),
      url,
      username,
      principal: discovery.principal,
      home: discovery.home,
      books,
      lastSync: 0,
      lastError: "",
    };
    this.accounts.push(account);
    this.passwords.saveSecret(this.sourceId(id), password);
    this.save();
    this.register(id);
    try {
      await this.people.syncSource(this.sourceId(id));
    } catch (error) {
      account.lastError = plainError(error);
      this.save();
      throw new Error(account.lastError);
    }
    account.lastSync = this.clock();
    account.lastError = "";
    this.save();
    return { id };
  }

  /** Forget an account: its password, its source and every record it brought. */
  async remove(id: string): Promise<void> {
    await this.open();
    const account = this.find(id);
    if (account === null) return;
    const source = this.sourceId(id);
    await this.people.removeSource(source);
    this.passwords.removeSecret(source);
    this.cache.delete(id);
    const kept: CardDavAccount[] = [];
    for (const entry of this.accounts) if (entry.id !== id) kept.push(entry);
    this.accounts = kept;
    this.save();
  }

  /** Pull one account now; answers what People gained and lost, or says why it could not. */
  async sync(id: string): Promise<CardDavSync> {
    await this.open();
    const account = this.find(id);
    if (account === null) throw new Error("no such account");
    try {
      const answer = await this.people.syncSource(this.sourceId(id));
      account.lastSync = this.clock();
      account.lastError = "";
      this.save();
      return { added: answer.added, removed: answer.removed };
    } catch (error) {
      account.lastError = plainError(error);
      this.save();
      throw new Error(account.lastError);
    }
  }

  /** Pull every account; a failure is kept in that account's `lastError` and does not stop the rest. */
  async syncAll(): Promise<void> {
    const ids: string[] = [];
    for (const account of this.accounts) ids.push(account.id);
    for (const id of ids) {
      try {
        await this.sync(id);
      } catch {
        // The account's lastError already says what went wrong.
      }
    }
  }

  /** One account's source: every book merged into its cached cards, as People's records. */
  private async pullAccount(id: string): Promise<RecordInput[]> {
    const account = this.find(id);
    if (account === null) return [];
    const source = this.sourceId(id);
    const password = this.passwords.secret(source);
    if (password === null) throw new Error("wrong password");
    const auth = { username: account.username, password };
    const books = this.cacheFor(id);
    const records: RecordInput[] = [];
    for (const book of account.books) {
      const addressBook: AddressBook = {
        url: book.href,
        name: book.name,
        ctag: book.ctag,
        syncToken: book.syncToken,
        auth,
      };
      const prior = books.get(book.href) ?? null;
      const result = await pull(addressBook, prior === null ? null : prior.state);
      let cards: Map<string, Card>;
      if (prior === null) cards = new Map();
      else cards = prior.cards;
      for (const card of result.cards) cards.set(card.href, card);
      for (const href of result.removed) cards.delete(href);
      const kept: Card[] = [];
      for (const card of cards.values()) kept.push(card);
      books.set(book.href, {
        cards,
        state: { cards: kept, removed: [], syncToken: result.syncToken, ctag: result.ctag },
      });
      if (result.syncToken.length > 0) book.syncToken = result.syncToken;
      if (result.ctag.length > 0) book.ctag = result.ctag;
      for (const card of kept) {
        const parsed = parseVCards(card.vcard)[0];
        if (parsed === undefined) continue;
        records.push({
          sourceId: card.href,
          name: parsed.name,
          handles: parsed.tels.map((tel) => ({ kind: "tel", value: tel.value, label: tel.label })),
          emails: parsed.emails.map((email) => ({ value: email.value, label: email.label })),
          picture: parsed.photo,
          birthday: parsed.birthday,
          notes: parsed.notes,
          etag: card.etag,
          updatedAt: this.clock(),
        });
      }
    }
    this.save();
    return records;
  }
}
