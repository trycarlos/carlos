/**
 * @file A CardDAV client (RFC 6352) with WebDAV sync (RFC 6578): discover the current user's
 * address books, pull the cards that changed since the last token or ctag, and put or remove a
 * card with its etag. The server's XML is read by a small parser of this module's own; nothing it
 * carries is ever evaluated. The password is passed in and only ever used in an Authorization
 * header: it is not written, cached or named in an error. Every request has 30 seconds; a body over
 * 20 MB and a book over 5,000 cards are refused.
 */
import { randomUUID } from "node:crypto";
import { fetchNamed } from "../host/fetch.ts";

/** The largest body this will read from the server, in bytes. */
const MAX_RESPONSE = 20 * 1024 * 1024;
/** The most cards one address book may hold. */
const MAX_CARDS = 5000;
/** How many cards one addressbook-multiget REPORT asks for. */
const MULTIGET_BATCH = 50;
/** One request's limit, in milliseconds. */
const REQUEST_TIMEOUT = 30_000;
/** How many redirects one request follows. */
const MAX_REDIRECTS = 5;

const DAV = "DAV:";
const CARD = "urn:ietf:params:xml:ns:carddav";
const CALENDARSERVER = "http://calendarserver.org/ns/";

/** Who to sign in as; the password stays in memory and is never logged. */
export interface CardDavCredentials {
  username: string;
  password: string;
}

/** What discover was given: a server address and the login for it. */
export interface CardDavInput extends CardDavCredentials {
  /** A server base (`https://cloud.example.com/remote.php/dav`) or a host to probe at `/.well-known/carddav`. */
  url: string;
}

/** One address book the user may read and write, with the login discover used. */
export interface AddressBook {
  /** The collection's absolute URL. */
  url: string;
  /** Its `displayname`, or "" when it has none. */
  name: string;
  /** Its `getctag`, or "" when the server does not give one. */
  ctag: string;
  /** Its `sync-token`, or "" when the server has no sync (the ctag path is then used). */
  syncToken: string;
  /** The login, carried so pull, put and remove need no second argument. */
  auth: CardDavCredentials;
}

/** Where discovery ended: the principal, its home, and the address books under it. */
export interface Discovery {
  principal: string;
  home: string;
  books: AddressBook[];
}

/** One card as the server has it. */
export interface Card {
  /** The card's absolute URL. */
  href: string;
  etag: string;
  vcard: string;
}

/** One pull's answer: the cards that are new or changed, the hrefs gone, and the new state. */
export interface PullResult {
  cards: Card[];
  removed: string[];
  syncToken: string;
  ctag: string;
}

/** What put answers: the card's address and the etag the server gave it. */
export interface PutResult {
  href: string;
  etag: string;
}

interface WireResponse {
  status: number;
  headers: Headers;
  text: string;
  /** Where the request ended, after redirects. */
  url: string;
}

interface XmlNode {
  /** The local name, after any prefix. */
  name: string;
  /** The namespace URI, "" when the document names none. */
  ns: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  /** The direct text and CDATA, unescaped and joined. */
  text: string;
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const isWeb = (url: string): boolean => {
  try {
    const protocol = new URL(url).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

const absolute = (href: string, base: string): string => {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
};

const inBook = (book: AddressBook, name: string): string => {
  const base = book.url.endsWith("/") ? book.url : book.url + "/";
  return new URL(name, base).toString();
};

/** The path and query of a card's URL, as a multiget REPORT's `<href>` wants it. */
const requestHref = (href: string): string => {
  try {
    const url = new URL(href);
    return url.pathname + url.search;
  } catch {
    return href;
  }
};

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

/** XML's entities, named and numeric, read back to text; an unknown one is left as it came. */
const unescapeXml = (value: string): string =>
  value.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match: string, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      const code = parseInt(body.slice(2), 16);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    if (body.startsWith("#")) {
      const code = parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body] ?? match;
  });

const parseAttributes = (text: string): Record<string, string> => {
  const attrs: Record<string, string> = {};
  const pattern = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match = pattern.exec(text);
  while (match !== null) {
    const value = match[2] !== undefined ? match[2] : (match[3] ?? "");
    attrs[match[1] ?? ""] = unescapeXml(value);
    match = pattern.exec(text);
  }
  return attrs;
};

/**
 * A tolerant XML reader for DAV answers: elements with their local name and namespace, text and
 * CDATA joined, comments and the declaration skipped. It never builds a node from a name it has
 * not seen inside `<…>` and never resolves an external entity.
 */
const parseXml = (input: string): XmlNode | null => {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const length = text.length;
  const stack: XmlNode[] = [];
  const namespaces: Array<Record<string, string>> = [Object.create(null) as Record<string, string>];
  let root: XmlNode | null = null;
  let index = 0;

  const addText = (value: string, decode: boolean): void => {
    const top = stack[stack.length - 1];
    if (top !== undefined && value.length > 0) top.text += decode ? unescapeXml(value) : value;
  };

  while (index < length) {
    const lt = text.indexOf("<", index);
    if (lt < 0) {
      addText(text.slice(index), true);
      break;
    }
    if (lt > index) addText(text.slice(index, lt), true);
    if (text.startsWith("<!--", lt)) {
      const end = text.indexOf("-->", lt + 4);
      index = end < 0 ? length : end + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", lt)) {
      const end = text.indexOf("]]>", lt + 9);
      addText(text.slice(lt + 9, end < 0 ? length : end), false);
      index = end < 0 ? length : end + 3;
      continue;
    }
    if (text.startsWith("<?", lt)) {
      const end = text.indexOf("?>", lt + 2);
      index = end < 0 ? length : end + 2;
      continue;
    }
    if (text.startsWith("<!", lt)) {
      const end = text.indexOf(">", lt + 2);
      index = end < 0 ? length : end + 1;
      continue;
    }
    let cursor = lt + 1;
    let quote = "";
    while (cursor < length) {
      const character = text.charAt(cursor);
      if (quote.length > 0) {
        if (character === quote) quote = "";
      } else if (character === '"' || character === "'") {
        quote = character;
      } else if (character === ">") {
        break;
      }
      cursor += 1;
    }
    const raw = text.slice(lt + 1, cursor);
    index = cursor + 1;
    const selfClosing = raw.endsWith("/");
    const body = selfClosing ? raw.slice(0, -1) : raw;
    if (body.startsWith("/")) {
      stack.pop();
      if (namespaces.length > 1) namespaces.pop();
      continue;
    }
    const space = body.search(/\s/);
    const qname = (space < 0 ? body : body.slice(0, space)).trim();
    if (qname.length === 0) continue;
    const attrs = space < 0 ? {} : parseAttributes(body.slice(space + 1));
    const inherited = namespaces[namespaces.length - 1] ?? (Object.create(null) as Record<string, string>);
    const scope = Object.assign(Object.create(null) as Record<string, string>, inherited);
    for (const key of Object.keys(attrs)) {
      const value = attrs[key] ?? "";
      if (key === "xmlns") scope[""] = value;
      else if (key.startsWith("xmlns:")) scope[key.slice(6)] = value;
    }
    const colon = qname.indexOf(":");
    const prefix = colon >= 0 ? qname.slice(0, colon) : "";
    const name = colon >= 0 ? qname.slice(colon + 1) : qname;
    const node: XmlNode = { name, ns: scope[prefix] ?? "", attrs, children: [], text: "" };
    const parent = stack[stack.length - 1];
    if (parent !== undefined) parent.children.push(node);
    else if (root === null) root = node;
    if (!selfClosing) {
      stack.push(node);
      namespaces.push(scope);
    }
  }
  return root;
};

const children = (node: XmlNode, name: string): XmlNode[] => node.children.filter((child) => child.name === name);

const child = (node: XmlNode, name: string): XmlNode | null => node.children.find((item) => item.name === name) ?? null;

const descendant = (node: XmlNode, name: string): XmlNode | null => {
  for (const item of node.children) {
    if (item.name === name) return item;
    const found = descendant(item, name);
    if (found !== null) return found;
  }
  return null;
};

const textOfNode = (node: XmlNode | null): string => (node === null ? "" : node.text.trim());

const responseHref = (response: XmlNode): string => textOfNode(child(response, "href"));

/** The prop nodes of a response's successful propstat blocks. */
const successfulProps = (response: XmlNode): XmlNode[] => {
  const props: XmlNode[] = [];
  for (const propstat of children(response, "propstat")) {
    const status = textOfNode(child(propstat, "status"));
    if (status.length > 0 && !/\s2\d\d\b/.test(status)) continue;
    const prop = child(propstat, "prop");
    if (prop !== null) props.push(prop);
  }
  return props;
};

/** A property's direct text value, from any successful propstat. */
const propValue = (response: XmlNode, name: string): string => {
  for (const prop of successfulProps(response)) {
    const value = child(prop, name);
    if (value !== null) return textOfNode(value);
  }
  return "";
};

/** A property's nested `<href>` (as current-user-principal and addressbook-home-set carry it). */
const propHref = (response: XmlNode, name: string): string => {
  for (const prop of successfulProps(response)) {
    const value = child(prop, name);
    if (value === null) continue;
    const href = descendant(value, "href");
    if (href !== null) return textOfNode(href);
  }
  return "";
};

const responsesOf = (root: XmlNode): XmlNode[] => children(root, "response");

const firstResponse = (root: XmlNode): XmlNode | null => responsesOf(root)[0] ?? null;

const passwordError = (): Error => new Error("the server refused the password");

const timeoutOf = (error: unknown): Error =>
  error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
    ? new Error("the server did not answer in time")
    : new Error("could not reach the server: " + messageOf(error));

const basic = (auth: CardDavCredentials): string =>
  "Basic " + Buffer.from(auth.username + ":" + auth.password, "utf8").toString("base64");

/** One HTTP request, following redirects by hand so PROPFIND, REPORT, PUT and DELETE keep their method. */
const send = async (
  url: string,
  method: string,
  auth: CardDavCredentials,
  body?: string,
  headers?: Record<string, string>,
): Promise<WireResponse> => {
  let target = url;
  let redirects = 0;
  for (;;) {
    if (!isWeb(target)) throw new Error("the server address must be http:// or https://");
    let response: Response;
    try {
      response = await fetchNamed(target, {
        method,
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
        headers: {
          authorization: basic(auth),
          "user-agent": "carlos-shell",
          ...(body === undefined ? {} : { "content-type": "application/xml; charset=utf-8" }),
          ...headers,
        },
      });
    } catch (error) {
      throw timeoutOf(error);
    }
    const status = response.status;
    const location = response.headers.get("location");
    if (status >= 300 && status < 400 && typeof location === "string" && location.length > 0) {
      try {
        await response.body?.cancel();
      } catch {
        // The redirect's body is of no use either way.
      }
      if (redirects >= MAX_REDIRECTS) throw new Error("the server redirected too many times");
      redirects += 1;
      target = absolute(location, target);
      continue;
    }
    const length = Number(response.headers.get("content-length") ?? "0");
    if (Number.isFinite(length) && length > MAX_RESPONSE) {
      try {
        await response.body?.cancel();
      } catch {
        // Nothing to keep.
      }
      throw new Error("the server's answer is larger than 20 MB");
    }
    let text = "";
    try {
      text = await response.text();
    } catch (error) {
      throw timeoutOf(error);
    }
    if (Buffer.byteLength(text, "utf8") > MAX_RESPONSE) throw new Error("the server's answer is larger than 20 MB");
    return { status, headers: response.headers, text, url: target };
  }
};

/** A multistatus answer, or the plainest words for why it is not one. */
const multistatusOf = (response: WireResponse): XmlNode => {
  if (response.status === 401 || response.status === 403) throw passwordError();
  if (response.status < 200 || response.status >= 300) throw new Error("not a CardDAV server");
  const root = parseXml(response.text);
  if (root === null || root.name !== "multistatus") throw new Error("not a CardDAV server");
  return root;
};

const propfindBody = (properties: string): string =>
  '<?xml version="1.0" encoding="utf-8"?>\n' +
  '<d:propfind xmlns:d="' +
  DAV +
  '" xmlns:card="' +
  CARD +
  '" xmlns:cs="' +
  CALENDARSERVER +
  '">\n  <d:prop>' +
  properties +
  "</d:prop>\n</d:propfind>";

const propfind = async (
  auth: CardDavCredentials,
  url: string,
  depth: 0 | 1,
  properties: string,
): Promise<XmlNode> => {
  const response = await send(url, "PROPFIND", auth, propfindBody(properties), { depth: String(depth) });
  return multistatusOf(response);
};

/** discover: the well-known redirect (when the address is a host), principal, home and books. */
export const discover = async (input: CardDavInput): Promise<Discovery> => {
  if (!isWeb(input.url)) throw new Error("the server address must be http:// or https://");
  const given = new URL(input.url);
  const auth: CardDavCredentials = { username: input.username, password: input.password };
  let base = given.toString();
  const path = given.pathname;
  const probeWellKnown = path === "" || path === "/" || path.endsWith("/.well-known/carddav");
  if (probeWellKnown) {
    const wellKnown = new URL("/.well-known/carddav", given.origin).toString();
    const answer = await send(wellKnown, "GET", auth);
    if (answer.status === 401 || answer.status === 403) throw passwordError();
    // A server redirects the well-known address to its DAV root, which itself may answer a GET
    // with 405; the redirect's target is still the base to ask for the principal.
    if ((answer.status >= 200 && answer.status < 300) || answer.url !== wellKnown) base = answer.url;
  }

  const principalXml = await propfind(auth, base, 0, "<d:current-user-principal/>");
  const principalResponse = firstResponse(principalXml);
  const principalHref = principalResponse === null ? "" : propHref(principalResponse, "current-user-principal");
  if (principalHref.length === 0) throw new Error("not a CardDAV server");
  const principal = absolute(principalHref, base);

  const homeXml = await propfind(auth, principal, 0, "<card:addressbook-home-set/>");
  const homeResponse = firstResponse(homeXml);
  const homeHref = homeResponse === null ? "" : propHref(homeResponse, "addressbook-home-set");
  if (homeHref.length === 0) throw new Error("not a CardDAV server");
  const home = absolute(homeHref, principal);

  const booksXml = await propfind(
    auth,
    home,
    1,
    "<d:resourcetype/><d:displayname/><cs:getctag/><d:sync-token/>",
  );
  const books: AddressBook[] = [];
  for (const response of responsesOf(booksXml)) {
    const href = responseHref(response);
    if (href.length === 0) continue;
    let isAddressBook = false;
    let name = "";
    let ctag = "";
    let syncToken = "";
    for (const prop of successfulProps(response)) {
      const type = child(prop, "resourcetype");
      if (type !== null && child(type, "addressbook") !== null) isAddressBook = true;
      const displayname = child(prop, "displayname");
      if (displayname !== null) name = textOfNode(displayname);
      const ctagNode = child(prop, "getctag");
      if (ctagNode !== null) ctag = textOfNode(ctagNode);
      const tokenNode = child(prop, "sync-token");
      if (tokenNode !== null) syncToken = textOfNode(tokenNode);
    }
    if (!isAddressBook) continue;
    books.push({ url: absolute(href, home), name, ctag, syncToken, auth });
  }
  return { principal, home, books };
};

/** The cards named by hrefs, in REPORT batches of 50. */
const multiget = async (book: AddressBook, hrefs: string[]): Promise<Card[]> => {
  const cards: Card[] = [];
  for (let start = 0; start < hrefs.length; start += MULTIGET_BATCH) {
    const batch = hrefs.slice(start, start + MULTIGET_BATCH);
    const parts: string[] = [];
    for (const href of batch) parts.push("<d:href>" + escapeXml(requestHref(href)) + "</d:href>");
    const body =
      '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<card:addressbook-multiget xmlns:d="' +
      DAV +
      '" xmlns:card="' +
      CARD +
      '">\n  <d:prop><d:getetag/><card:address-data/></d:prop>\n  ' +
      parts.join("\n  ") +
      "\n</card:addressbook-multiget>";
    const answer = await send(book.url, "REPORT", book.auth, body, { depth: "1" });
    const root = multistatusOf(answer);
    for (const response of responsesOf(root)) {
      const href = responseHref(response);
      if (href.length === 0) continue;
      const etag = propValue(response, "getetag");
      const vcard = propValue(response, "address-data");
      if (vcard.length === 0) continue;
      cards.push({ href: absolute(href, book.url), etag, vcard });
    }
  }
  return cards;
};

/** A full listing compared by etag, for servers with no sync-token (or an invalid one). */
const ctagPull = async (
  book: AddressBook,
  previous: PullResult | null,
  allowSyncUpgrade: boolean,
): Promise<PullResult> => {
  const metaXml = await propfind(book.auth, book.url, 0, "<cs:getctag/><d:sync-token/>");
  const meta = firstResponse(metaXml);
  const ctag = meta === null ? "" : propValue(meta, "getctag");
  const serverToken = meta === null ? "" : propValue(meta, "sync-token");

  if (allowSyncUpgrade && serverToken.length > 0 && previous !== null && previous.syncToken.length > 0) {
    const upgraded = await syncPull({ ...book, syncToken: serverToken }, previous);
    if (upgraded !== null) return upgraded;
  }

  if (previous !== null && ctag.length > 0 && ctag === previous.ctag) {
    return { cards: [], removed: [], syncToken: serverToken.length > 0 ? serverToken : previous.syncToken, ctag };
  }

  const listXml = await propfind(book.auth, book.url, 1, "<d:getetag/>");
  const etags = new Map<string, string>();
  for (const response of responsesOf(listXml)) {
    const href = responseHref(response);
    if (href.length === 0) continue;
    const etag = propValue(response, "getetag");
    if (etag.length === 0) continue;
    etags.set(absolute(href, book.url), etag);
  }
  if (etags.size > MAX_CARDS) throw new Error("the address book has more than 5,000 cards");

  const known = new Map<string, string>();
  for (const card of previous?.cards ?? []) known.set(card.href, card.etag);
  const changed: string[] = [];
  for (const [href, etag] of etags) {
    if (known.get(href) !== etag) changed.push(href);
  }
  const removed: string[] = [];
  for (const card of previous?.cards ?? []) {
    if (!etags.has(card.href)) removed.push(card.href);
  }
  const cards = changed.length > 0 ? await multiget(book, changed) : [];
  return { cards, removed, syncToken: serverToken, ctag };
};

/** The changes since a sync-token (RFC 6578), or null when the server says the token is stale. */
const syncPull = async (book: AddressBook, previous: PullResult): Promise<PullResult | null> => {
  const body =
    '<?xml version="1.0" encoding="utf-8"?>\n' +
    '<d:sync-collection xmlns:d="' +
    DAV +
    '" xmlns:card="' +
    CARD +
    '">\n  <d:sync-token>' +
    escapeXml(previous.syncToken) +
    "</d:sync-token>\n  <d:sync-level>1</d:sync-level>\n  <d:prop><d:getetag/></d:prop>\n</d:sync-collection>";
  const answer = await send(book.url, "REPORT", book.auth, body, { depth: "1" });
  if (answer.status === 403 && /valid-sync-token/.test(answer.text)) return null;
  if (answer.status === 401 || answer.status === 403) throw passwordError();
  if (answer.status < 200 || answer.status >= 300) throw new Error("the server could not list the address book");
  const root = parseXml(answer.text);
  if (root === null || root.name !== "multistatus") throw new Error("not a CardDAV server");

  const changed: string[] = [];
  const removed: string[] = [];
  for (const response of responsesOf(root)) {
    const href = responseHref(response);
    if (href.length === 0) continue;
    const status = textOfNode(child(response, "status"));
    if (/\s404\b/.test(status)) {
      removed.push(absolute(href, book.url));
      continue;
    }
    const etag = propValue(response, "getetag");
    if (etag.length === 0 && status.length === 0) continue;
    changed.push(absolute(href, book.url));
  }
  const cards = changed.length > 0 ? await multiget(book, changed) : [];
  const syncToken = textOfNode(child(root, "sync-token"));
  return {
    cards,
    removed,
    syncToken: syncToken.length > 0 ? syncToken : previous.syncToken,
    ctag: previous.ctag.length > 0 ? previous.ctag : book.ctag,
  };
};

/**
 * Pull one address book. With a sync-token from the server and one in `previous`, only the changes
 * since it are asked for; otherwise the getctag is compared, and when it moved every card's etag is
 * listed and the changed cards are fetched. `cards` holds only the new or changed records; merge
 * them and drop `removed`.
 */
export const pull = async (book: AddressBook, previous?: PullResult | null): Promise<PullResult> => {
  const prior = previous ?? null;
  if (book.syncToken.length > 0 && prior !== null && prior.syncToken.length > 0) {
    const synced = await syncPull(book, prior);
    if (synced !== null) return synced;
    return ctagPull(book, prior, false);
  }
  return ctagPull(book, prior, true);
};

const etagOf = async (book: AddressBook, href: string): Promise<string> => {
  const xml = await propfind(book.auth, href, 0, "<d:getetag/>");
  const response = firstResponse(xml);
  return response === null ? "" : propValue(response, "getetag");
};

/**
 * Write a card. `href === null` makes a new card and sends If-None-Match: *, so the server never
 * overwrites one; a given `etag` sends If-Match, so a card changed elsewhere is not overwritten.
 * Answers the card's address and the etag the server gave it (asking for it when PUT does not
 * return one).
 */
export const put = async (
  book: AddressBook,
  href: string | null,
  vcard: string,
  etag?: string,
): Promise<PutResult> => {
  const target = href === null ? inBook(book, "card-" + randomUUID() + ".vcf") : absolute(href, book.url);
  const headers: Record<string, string> = { "content-type": "text/vcard; charset=utf-8" };
  if (etag !== undefined && etag.length > 0) headers["if-match"] = etag;
  else if (href === null) headers["if-none-match"] = "*";
  const answer = await send(target, "PUT", book.auth, vcard, headers);
  if (answer.status === 401 || answer.status === 403) throw passwordError();
  if (answer.status === 412) throw new Error("the server has a newer version of that card");
  if (answer.status < 200 || answer.status >= 300) {
    throw new Error("the server could not save the card (HTTP " + String(answer.status) + ")");
  }
  const given = answer.headers.get("etag") ?? "";
  const newEtag = given.length > 0 ? given : await etagOf(book, target);
  return { href: target, etag: newEtag };
};

/** Delete a card; a given `etag` sends If-Match, so a card changed elsewhere is left alone. */
export const remove = async (book: AddressBook, href: string, etag?: string): Promise<void> => {
  const target = absolute(href, book.url);
  const headers: Record<string, string> = {};
  if (etag !== undefined && etag.length > 0) headers["if-match"] = etag;
  const answer = await send(target, "DELETE", book.auth, undefined, headers);
  if (answer.status === 401 || answer.status === 403) throw passwordError();
  if (answer.status === 404) throw new Error("the server does not have that card");
  if (answer.status === 412) throw new Error("the server has a newer version of that card");
  if (answer.status < 200 || answer.status >= 300) {
    throw new Error("the server could not remove the card (HTTP " + String(answer.status) + ")");
  }
};
