import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { discover, pull, put, remove } from "../src/carddav.ts";
import type { AddressBook } from "../src/carddav.ts";

const ROOT = "/remote.php/dav/";
const PRINCIPAL = "/remote.php/dav/principals/users/alice/";
const HOME = "/remote.php/dav/addressbooks/users/alice/";
const PASSWORD = "s3cret";
const user = "alice";

export const VCARD_ONE = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "UID:one",
  "FN:Ana Silva",
  "TEL;TYPE=CELL:+55 21 5550-0101",
  "END:VCARD",
  "",
].join("\r\n");

export const VCARD_TWO = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "UID:two",
  "FN:Bruno Souza",
  "EMAIL:bruno@example.com",
  "END:VCARD",
  "",
].join("\r\n");

interface FakeCard {
  href: string;
  etag: string;
  vcard: string;
}

interface Change {
  version: number;
  href: string;
  removed: boolean;
}

interface FakeBook {
  path: string;
  name: string;
  ctag: string;
  ctagCounter: number;
  version: number;
  etagCounter: number;
  cards: Map<string, FakeCard>;
  changes: Change[];
}

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const unescape = (value: string): string =>
  value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

const slug = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * A local CardDAV server that answers like Nextcloud (a sync-token and `d:`/`card:` prefixes) or
 * Radicale (no sync-token, `D:`/`C:` prefixes and compact whitespace), over one user and two books.
 */
export class FakeDav {
  readonly sync: boolean;
  readonly d: string;
  readonly c: string;
  readonly cs: string;
  readonly books = new Map<string, FakeBook>();

  constructor(style: "nextcloud" | "radicale") {
    this.sync = style === "nextcloud";
    this.d = style === "nextcloud" ? "d" : "D";
    this.c = style === "nextcloud" ? "card" : "C";
    this.cs = style === "nextcloud" ? "cs" : "S";
  }

  addBook(name: string, cards: Array<{ name: string; vcard: string }>): void {
    const path = HOME + slug(name) + "/";
    const book: FakeBook = {
      path,
      name,
      ctag: '"ctag-0"',
      ctagCounter: 0,
      version: 0,
      etagCounter: 0,
      cards: new Map(),
      changes: [],
    };
    for (const card of cards) this.write(book, path + card.name, card.vcard);
    book.changes = [];
    this.books.set(path, book);
  }

  private write(book: FakeBook, href: string, vcard: string): FakeCard {
    book.etagCounter += 1;
    const card = { href, etag: '"etag-' + String(book.etagCounter) + '"', vcard };
    book.cards.set(href, card);
    return card;
  }

  private bump(book: FakeBook, href: string, removed: boolean): void {
    book.ctagCounter += 1;
    book.ctag = '"ctag-' + String(book.ctagCounter) + '"';
    book.version += 1;
    book.changes.push({ version: book.version, href, removed });
  }

  changeCard(bookName: string, cardName: string, vcard: string): void {
    const book = this.byName(bookName);
    const href = book.path + cardName;
    this.write(book, href, vcard);
    this.bump(book, href, false);
  }

  deleteCard(bookName: string, cardName: string): void {
    const book = this.byName(bookName);
    const href = book.path + cardName;
    book.cards.delete(href);
    this.bump(book, href, true);
  }

  private byName(name: string): FakeBook {
    for (const book of this.books.values()) if (book.name === name) return book;
    throw new Error("no fake book named " + name);
  }

  private byPath(path: string): FakeBook | undefined {
    for (const book of this.books.values()) if (book.path === path) return book;
    return undefined;
  }

  private token(book: FakeBook): string {
    return "http://fake.test/sync/" + String(book.version);
  }

  private multistatus(inner: string): string {
    const { d, c, cs } = this;
    return (
      '<?xml version="1.0" encoding="utf-8"?>\n' +
      "<" + d + ':multistatus xmlns:' + d + '="DAV:" xmlns:' + c + '="urn:ietf:params:xml:ns:carddav" xmlns:' + cs + '="http://calendarserver.org/ns/">' +
      inner +
      "</" + d + ":multistatus>"
    );
  }

  private response(href: string, props: string): string {
    const { d } = this;
    return (
      "<" + d + ":response><" + d + ":href>" + escape(href) + "</" + d + ":href>" +
      "<" + d + ":propstat><" + d + ":prop>" + props + "</" + d + ":prop>" +
      "<" + d + ":status>HTTP/1.1 200 OK</" + d + ":status></" + d + ":propstat></" + d + ":response>"
    );
  }

  private removed(href: string): string {
    const { d } = this;
    return (
      "<" + d + ":response><" + d + ":href>" + escape(href) + "</" + d + ":href>" +
      "<" + d + ":status>HTTP/1.1 404 Not Found</" + d + ":status></" + d + ":response>"
    );
  }

  private meta(book: FakeBook): string {
    const { d, cs } = this;
    const token = this.sync ? "<" + d + ":sync-token>" + escape(this.token(book)) + "</" + d + ":sync-token>" : "";
    return this.multistatus(
      this.response(book.path, "<" + cs + ":getctag>" + escape(book.ctag) + "</" + cs + ":getctag>" + token),
    );
  }

  private listing(book: FakeBook): string {
    const { d } = this;
    let inner = "";
    for (const card of book.cards.values()) {
      inner += this.response(card.href, "<" + d + ":getetag>" + escape(card.etag) + "</" + d + ":getetag>");
    }
    return this.multistatus(inner);
  }

  private multiget(book: FakeBook, hrefs: string[]): string {
    const { d, c } = this;
    let inner = "";
    for (const href of hrefs) {
      const card = book.cards.get(href);
      if (card === undefined) continue;
      inner += this.response(
        card.href,
        "<" + d + ":getetag>" + escape(card.etag) + "</" + d + ":getetag>" +
          "<" + c + ":address-data><![CDATA[" + card.vcard + "]]></" + c + ":address-data>",
      );
    }
    return this.multistatus(inner);
  }

  private syncReport(book: FakeBook, since: number): string {
    const { d } = this;
    const latest = new Map<string, Change>();
    for (const change of book.changes) {
      if (change.version > since) latest.set(change.href, change);
    }
    let inner = "";
    for (const change of latest.values()) {
      if (change.removed) {
        inner += this.removed(change.href);
        continue;
      }
      const card = book.cards.get(change.href);
      if (card === undefined) continue;
      inner += this.response(card.href, "<" + d + ":getetag>" + escape(card.etag) + "</" + d + ":getetag>");
    }
    return this.multistatus(inner + "<" + d + ":sync-token>" + escape(this.token(book)) + "</" + d + ":sync-token>");
  }

  /** The answer to one request, given its method, path and body. */
  async answer(req: IncomingMessage, body: string): Promise<{ status: number; headers: Record<string, string>; body: string }> {
    const method = req.method ?? "GET";
    const path = new URL(req.url ?? "/", "http://fake").pathname;
    const depth = String(req.headers["depth"] ?? "");
    const { d, c } = this;
    const xml = { "content-type": "application/xml; charset=utf-8" };

    if (method === "GET" && path === "/.well-known/carddav") {
      return { status: 301, headers: { location: ROOT }, body: "" };
    }
    if (method === "PROPFIND") {
      if (path === ROOT) {
        return {
          status: 207,
          headers: xml,
          body: this.multistatus(
            this.response(
              PRINCIPAL,
              "<" + d + ":current-user-principal><" + d + ":href>" + PRINCIPAL + "</" + d + ":href></" + d + ":current-user-principal>",
            ),
          ),
        };
      }
      if (path === PRINCIPAL) {
        return {
          status: 207,
          headers: xml,
          body: this.multistatus(
            this.response(
              HOME,
              "<" + c + ":addressbook-home-set><" + d + ":href>" + HOME + "</" + d + ":href></" + c + ":addressbook-home-set>",
            ),
          ),
        };
      }
      if (path === HOME) {
        let inner = this.response(HOME, "<" + d + ":resourcetype><" + d + ":collection/></" + d + ":resourcetype>");
        for (const book of this.books.values()) {
          const token = this.sync ? "<" + d + ":sync-token>" + escape(this.token(book)) + "</" + d + ":sync-token>" : "";
          inner += this.response(
            book.path,
            "<" + d + ":resourcetype><" + d + ":collection/><" + c + ":addressbook/></" + d + ":resourcetype>" +
              "<" + d + ":displayname>" + escape(book.name) + "</" + d + ":displayname>" +
              "<" + this.cs + ":getctag>" + escape(book.ctag) + "</" + this.cs + ":getctag>" + token,
          );
        }
        return { status: 207, headers: xml, body: this.multistatus(inner) };
      }
      const book = this.byPath(path);
      if (book !== undefined) {
        return { status: 207, headers: xml, body: depth === "0" ? this.meta(book) : this.listing(book) };
      }
      return { status: 404, headers: {}, body: "" };
    }
    if (method === "REPORT") {
      const book = this.byPath(path);
      if (book === undefined) return { status: 404, headers: {}, body: "" };
      const token = /<(?:\w+:)?sync-token>([^<]+)<\/(?:\w+:)?sync-token>/.exec(body);
      if (body.includes("sync-collection")) {
        if (!this.sync) return { status: 403, headers: {}, body: "" };
        const since = token === null ? 0 : Number(/(\d+)$/.exec(unescape(token[1] ?? ""))?.[1] ?? "0");
        return { status: 207, headers: xml, body: this.syncReport(book, since) };
      }
      const hrefs: string[] = [];
      const pattern = /<(?:\w+:)?href>([^<]+)<\/(?:\w+:)?href>/g;
      let match = pattern.exec(body);
      while (match !== null) {
        hrefs.push(unescape(match[1] ?? ""));
        match = pattern.exec(body);
      }
      return { status: 207, headers: xml, body: this.multiget(book, hrefs) };
    }
    if (method === "PUT" || method === "DELETE") {
      const book = this.byPath(path.slice(0, path.lastIndexOf("/") + 1));
      if (book === undefined) return { status: 404, headers: {}, body: "" };
      const existing = book.cards.get(path);
      const ifNone = req.headers["if-none-match"];
      const ifMatch = req.headers["if-match"];
      if (method === "DELETE" && existing === undefined) return { status: 404, headers: {}, body: "" };
      if (ifNone === "*" && existing !== undefined) return { status: 412, headers: {}, body: "" };
      if (typeof ifMatch === "string" && (existing === undefined || existing.etag !== ifMatch)) {
        return { status: 412, headers: {}, body: "" };
      }
      if (method === "DELETE") {
        book.cards.delete(path);
        this.bump(book, path, true);
        return { status: 204, headers: {}, body: "" };
      }
      const card = this.write(book, path, body);
      this.bump(book, path, false);
      return { status: existing === undefined ? 201 : 204, headers: { etag: card.etag }, body: "" };
    }
    return { status: 405, headers: {}, body: "" };
  }
}

const bodyOf = async (req: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
};

export interface Harness {
  url: string;
  fake: FakeDav;
  close: () => Promise<void>;
}

export const withServer = async (
  style: "nextcloud" | "radicale",
  run: (harness: Harness) => Promise<void>,
): Promise<void> => {
  const fake = new FakeDav(style);
  fake.addBook("Contacts", [
    { name: "one.vcf", vcard: VCARD_ONE },
    { name: "two.vcf", vcard: VCARD_TWO },
  ]);
  const expected = "Basic " + Buffer.from(user + ":" + PASSWORD, "utf8").toString("base64");
  const server: Server = createServer((req: IncomingMessage, res: ServerResponse) => {
    void (async () => {
      if (req.headers["authorization"] !== expected) {
        res.writeHead(401, { "content-type": "text/plain" });
        res.end("no");
        return;
      }
      const answer = await fake.answer(req, await bodyOf(req));
      res.writeHead(answer.status, answer.headers);
      res.end(answer.body);
    })().catch((error: unknown) => {
      res.writeHead(500);
      res.end(error instanceof Error ? error.message : "error");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  try {
    await run({ url: "http://127.0.0.1:" + String(address.port), fake, close: () => new Promise<void>((resolve) => server.close(() => resolve())) });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
};

const input = (url: string, password = PASSWORD) => ({ url, username: user, password });

describe("carddav", () => {
  it("discovers the principal, home and books through a well-known redirect", async () => {
    await withServer("nextcloud", async ({ url }) => {
      const found = await discover(input(url));
      assert.equal(found.principal, "http://127.0.0.1:" + new URL(url).port + PRINCIPAL);
      assert.equal(found.home, "http://127.0.0.1:" + new URL(url).port + HOME);
      assert.equal(found.books.length, 1);
      assert.equal(found.books[0]?.name, "Contacts");
      assert.ok(found.books[0]?.url.endsWith("/contacts/"));
      assert.equal(found.books[0]?.ctag, '"ctag-0"');
      assert.match(found.books[0]?.syncToken ?? "", /\/sync\/0$/);
    });
  });

  it("pulls every card once, then only the changed and removed ones by sync-token", async () => {
    await withServer("nextcloud", async ({ url, fake }) => {
      const book = (await discover(input(url))).books[0] as AddressBook;
      const first = await pull(book);
      assert.equal(first.cards.length, 2);
      assert.deepEqual(first.removed, []);
      assert.ok(first.cards.some((card) => card.vcard.includes("Ana Silva")));
      assert.match(first.syncToken, /\/sync\/0$/);

      const changedVcard = VCARD_ONE.replace("Ana Silva", "Ana Souza");
      fake.changeCard("Contacts", "one.vcf", changedVcard);
      fake.deleteCard("Contacts", "two.vcf");

      const second = await pull(book, first);
      assert.equal(second.cards.length, 1);
      assert.ok(second.cards[0]?.vcard.includes("Ana Souza"));
      assert.equal(second.removed.length, 1);
      assert.ok(second.removed[0]?.endsWith("/two.vcf"));
      assert.match(second.syncToken, /\/sync\/2$/);

      const third = await pull(book, second);
      assert.equal(third.cards.length, 0);
      assert.deepEqual(third.removed, []);
    });
  });

  it("falls back to the getctag and etags when the server has no sync-token", async () => {
    await withServer("radicale", async ({ url, fake }) => {
      const book = (await discover(input(url))).books[0] as AddressBook;
      assert.equal(book.syncToken, "");
      const first = await pull(book);
      assert.equal(first.cards.length, 2);
      assert.equal(first.syncToken, "");

      const changedVcard = VCARD_TWO.replace("Bruno Souza", "Bruno Lima");
      fake.changeCard("Contacts", "two.vcf", changedVcard);
      fake.deleteCard("Contacts", "one.vcf");

      const second = await pull(book, first);
      assert.equal(second.cards.length, 1);
      assert.ok(second.cards[0]?.vcard.includes("Bruno Lima"));
      assert.equal(second.removed.length, 1);
      assert.ok(second.removed[0]?.endsWith("/one.vcf"));
      assert.notEqual(second.ctag, first.ctag);

      const third = await pull(book, second);
      assert.equal(third.cards.length, 0);
      assert.deepEqual(third.removed, []);
    });
  });

  it("puts a new card with If-None-Match, then updates and removes it with If-Match", async () => {
    await withServer("nextcloud", async ({ url, fake }) => {
      const book = (await discover(input(url))).books[0] as AddressBook;
      const created = await put(book, null, VCARD_TWO.replace("Bruno Souza", "Carla Dias"));
      assert.ok(created.href.endsWith(".vcf"));
      assert.match(created.etag, /^"etag-/);

      const updatedVcard = VCARD_TWO.replace("Bruno Souza", "Carla Dias").replace("bruno@example.com", "carla@example.com");
      const updated = await put(book, created.href, updatedVcard, created.etag);
      assert.equal(updated.href, created.href);
      assert.notEqual(updated.etag, created.etag);

      await assert.rejects(put(book, created.href, updatedVcard, created.etag), /newer version/);

      await remove(book, created.href, updated.etag);
      await assert.rejects(remove(book, created.href, updated.etag), /does not have that card/);

      const after = await pull(book);
      assert.equal(after.cards.length, 2);
      assert.ok(after.cards.every((card) => !card.vcard.includes("Carla Dias")));
      assert.equal(fake.books.size, 1);
    });
  });

  it("says plainly when the password is refused", async () => {
    await withServer("nextcloud", async ({ url }) => {
      await assert.rejects(discover(input(url, "wrong")), /refused the password/);
    });
  });

  it("says plainly when the server is not CardDAV", async () => {
    const server = createServer((_req, res) => {
      res.writeHead(405, { "content-type": "text/plain" });
      res.end("no");
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address() as AddressInfo;
    try {
      await assert.rejects(discover(input("http://127.0.0.1:" + String(address.port) + "/plain")), /not a CardDAV server/);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
