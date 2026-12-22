/**
 * @file The AI relay: the page's way to the paired AI host on the home network. An Isolated Web
 * App cannot fetch plain http: addresses itself, so the page hands the bytes to this service and
 * the backend carries them: one request and answer, or one streamed NDJSON turn whose lines are
 * pushed to the page as `ai` events. The bodies are already sealed by the page; the relay never
 * sees a key or a plaintext, and it refuses anything but a private address (or an internet origin
 * the shell registered for a pairing) under /v2/.
 */
import { whileLocked } from "@carlos/models/while-locked.ts";
import { recordOf } from "../host/check.ts";
import { fetchNamed, type Fetch } from "../host/fetch.ts";
import { defineService, method, type Service } from "../host/service.ts";
import type { AiAnswer, AiEvent } from "../contract.ts";

/** The biggest request body the page may hand over: 1 MB, for a turn with its tools. */
export const MAX_BODY = 1024 * 1024;

/** How many streamed turns may be open at once. */
export const MAX_STREAMS = 4;

// A notice check must end before the next foreground retry (5 seconds).
const NOTICE_TIMEOUT_MS = 5000;
const NOTICE_PATH = "/v2/session-notices";

/** An address's host is loopback or on the private home network, as a plain IPv4 or "localhost". */
/**
 * Whether an answer came from somewhere other than the address asked: a redirect, which the relay
 * never follows, since a device on the home network could otherwise send it anywhere.
 */
export const wentElsewhere = (response: { redirected: boolean; url: string; status: number }, target: string): boolean =>
  response.redirected || (response.status >= 300 && response.status < 400) || (response.url !== "" && new URL(response.url).href !== new URL(target).href);

export const isPrivateHost = (host: string): boolean => {
  if (host === "localhost") return true;
  const octets = host.split(".");
  if (octets.length !== 4) return false;
  const numbers: number[] = [];
  for (const part of octets) {
    if (!/^\d{1,3}$/.test(part)) return false;
    const value = Number(part);
    if (value > 255) return false;
    numbers.push(value);
  }
  const first = numbers[0] ?? -1;
  const second = numbers[1] ?? -1;
  if (first === 127) return true;
  if (first === 10) return true;
  if (first === 172 && second >= 16 && second <= 31) return true;
  if (first === 192 && second === 168) return true;
  if (first === 169 && second === 254) return true;
  return false;
};

/**
 * What will not do about a request's address and path, "" when it will: the address is an http:
 * URL on a private host, and the path is under /v2/.
 */
export const checkTarget = (url: string, path: string, endpoints?: Iterable<string>): string => {
  if (!path.startsWith("/v2/") || path.includes("..") || path.includes("\r") || path.includes("\n")) {
    return "the AI host path must be under /v2/";
  }
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return "the AI host address is not a URL";
  }
  if (endpoints !== undefined) {
    for (const origin of endpoints) {
      if (address.origin === origin && (address.protocol === "http:" || address.protocol === "https:")) return "";
    }
  }
  if (address.protocol !== "http:") return "the AI host address must be http:";
  if (!isPrivateHost(address.hostname)) return "the AI host must be on the home network";
  return "";
};

/** An origin the shell may register: http or https, no credentials, with its origin as the key. */
export const endpointOrigin = (url: string): string => {
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return "";
  }
  if (address.protocol !== "http:" && address.protocol !== "https:") return "";
  if (address.username.length > 0 || address.password.length > 0) return "";
  return address.origin;
};

/** The address a request goes to, with no trailing slash on the base. */
export const addressOf = (url: string, path: string): string => url.replace(/\/+$/, "") + path;

/** The complete lines in `buffered` followed by `chunk`, and what is left of an unfinished one. */
export const splitLines = (buffered: string, chunk: string): { lines: string[]; rest: string } => {
  let text = buffered + chunk;
  const lines: string[] = [];
  for (;;) {
    const newline = text.indexOf("\n");
    if (newline < 0) break;
    lines.push(text.slice(0, newline).replace(/\r$/, ""));
    text = text.slice(newline + 1);
  }
  return { lines, rest: text };
};

/** One open streamed turn: whether the page has cancelled it, and how to stop the fetch. */
interface OpenStream {
  cancelled: boolean;
  stop: (() => void) | null;
}

export interface AiRelayOptions {
  /** Where an `ai` event goes: the page, through the backend's emitter. */
  emit: (value: AiEvent) => void;
  /** The fetch to use (default `fetchNamed`; tests inject a fake). */
  fetch?: Fetch;
}

const envelope = (body: string): Record<string, unknown> | null => {
  try {
    return recordOf(JSON.parse(body));
  } catch {
    return null;
  }
};

export class AiRelay {
  emit: (value: AiEvent) => void;
  private streams = new Map<string, OpenStream>();
  private next = 1;
  // Only an unlocked sessions request can bind a host to a notice check.
  private noticeSessions = new Map<string, string>();
  private fetchImpl: Fetch;
  private endpoints = new Set<string>();

  constructor(options: AiRelayOptions) {
    this.emit = options.emit;
    this.fetchImpl = options.fetch ?? fetchNamed;
  }

  /** Replace the learned internet origins the shell has registered for its pairings. */
  registerEndpoints(urls: string[]): void {
    const next = new Set<string>();
    for (const url of urls) {
      const origin = endpointOrigin(url);
      if (origin.length > 0) next.add(origin);
    }
    this.endpoints = next;
  }

  /** A plain POST whose answer is its status and text. */
  async request(url: string, path: string, body: string): Promise<AiAnswer> {
    const target = this.checked(url, path, body);
    if (path === "/v2/close" && this.noticeSessions.get(url) === envelope(body)?.["session"]) this.noticeSessions.delete(url);
    const response = await this.fetchImpl(target, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      redirect: "error",
      signal: path === NOTICE_PATH ? AbortSignal.timeout(NOTICE_TIMEOUT_MS) : undefined,
    });
    if (wentElsewhere(response, target)) throw new Error("the AI host's answer came from another address");
    const text = await response.text();
    if (path === "/v2/sessions" && response.ok && url === new URL(target).origin) {
      const id = envelope(body)?.["session"];
      if (typeof id === "string" && /^[a-f0-9-]{36}$/.test(id)) this.noticeSessions.set(url, id);
    }
    return { status: response.status, body: text };
  }

  async notices(body: string): Promise<AiAnswer> {
    if (body.length > MAX_BODY) throw new Error("invalid notice request");
    const request = envelope(body);
    const session = request?.["session"];
    const m = request?.["m"];
    // A sealed "notices" has an 8-byte counter, 7 bytes of text and a 16-byte tag.
    if (typeof m !== "string" || !/^[A-Za-z0-9+/]{42}==$/.test(m)) throw new Error("invalid notice request");
    for (const [url, id] of this.noticeSessions) {
      if (id !== session) continue;
      const answer = await this.request(url, NOTICE_PATH, JSON.stringify({ session: id, m }));
      if (answer.status !== 200) return { status: answer.status, body: "{}" };
      const sealed = envelope(answer.body)?.["m"];
      if (typeof sealed !== "string") throw new Error("invalid notice reply");
      return { status: 200, body: JSON.stringify({ m: sealed }) };
    }
    throw new Error("no active notice session");
  }

  /** A POST whose answer is streamed: its lines and its end arrive as `ai` events; answers the id. */
  open(url: string, path: string, body: string): string {
    const target = this.checked(url, path, body);
    if (this.streams.size >= MAX_STREAMS) throw new Error("the AI relay already has four streams open");
    const stream: OpenStream = { cancelled: false, stop: null };
    const id = "a" + String(this.next);
    this.next += 1;
    this.streams.set(id, stream);
    void this.run(id, target, body, stream);
    return id;
  }

  /** Abort a streamed turn; its events stop and no end is sent. */
  cancel(id: string): void {
    const stream = this.streams.get(id);
    if (stream === undefined) return;
    stream.cancelled = true;
    this.streams.delete(id);
    try {
      stream.stop?.();
    } catch {
      // The stream is being dropped anyway.
    }
  }

  private checked(url: string, path: string, body: string): string {
    const problem = checkTarget(url, path, this.endpoints);
    if (problem.length > 0) throw new Error(problem);
    if (body.length > MAX_BODY) throw new Error("the AI request body is over 1 MB");
    return addressOf(url, path);
  }

  private async run(id: string, target: string, body: string, stream: OpenStream): Promise<void> {
    const stop = new AbortController();
    stream.stop = () => {
      try {
        stop.abort();
      } catch {
        // The stream is being dropped anyway.
      }
    };
    let status = 0;
    try {
      const response = await this.fetchImpl(target, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        signal: stop.signal,
        redirect: "error",
      });
      status = response.status;
      if (stream.cancelled) return;
      if (wentElsewhere(response, target)) {
        stop.abort();
        this.finish(id, stream, { id, end: true, status, error: "the AI host's answer came from another address" });
        return;
      }
      if (!response.ok) {
        try {
          await response.body?.cancel();
        } catch {
          // The answer is being dropped anyway.
        }
        this.finish(id, stream, { id, end: true, status, error: "the AI host answered " + String(status) });
        return;
      }
      const answer = response.body;
      if (answer === null) {
        this.finish(id, stream, { id, end: true, status, error: "the AI host sent no answer" });
        return;
      }
      const reader = answer.getReader();
      stream.stop = () => {
        try {
          stop.abort();
        } catch {
          // The stream is being dropped anyway.
        }
        reader.cancel().catch(() => undefined);
      };
      const decoder = new TextDecoder();
      let buffered = "";
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        if (stream.cancelled) return;
        const decoded = decoder.decode(chunk.value ?? new Uint8Array(), { stream: true });
        const taken = splitLines(buffered, decoded);
        buffered = taken.rest;
        for (const line of taken.lines) this.emit({ id, line });
      }
      const tail = splitLines(buffered, decoder.decode());
      for (const line of tail.lines) this.emit({ id, line });
      if (tail.rest.length > 0) this.emit({ id, line: tail.rest.replace(/\r$/, "") });
      this.finish(id, stream, { id, end: true, status });
    } catch (error) {
      if (stream.cancelled) return;
      const message = error instanceof Error ? error.message : String(error);
      this.finish(id, stream, { id, end: true, status, error: message });
    }
  }

  private finish(id: string, stream: OpenStream, event: AiEvent): void {
    if (stream.cancelled) return;
    stream.cancelled = true;
    this.streams.delete(id);
    this.emit(event);
  }
}

export const aiService = (relay: AiRelay): Service =>
  defineService({
    name: "ai",
    methods: [
      whileLocked(method("aiSessionNotices", ["string"], (args) => relay.notices(args.str(0)))),
      method("aiRequest", ["string", "string", "string"], (args) => relay.request(args.str(0), args.str(1), args.str(2))),
      method("aiOpen", ["string", "string", "string"], (args) => Promise.resolve(relay.open(args.str(0), args.str(1), args.str(2)))),
      method("aiCancel", ["string"], (args) => Promise.resolve(relay.cancel(args.str(0)))),
      method("aiEndpoints", ["strings"], (args) => Promise.resolve(relay.registerEndpoints(args.strings(0)))),
    ],
    events: ["ai"],
  });
