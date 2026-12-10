/**
 * @file The AI relay: the page's way to the paired AI host on the home network. An Isolated Web
 * App cannot fetch plain http: addresses itself, so the page hands the bytes to this service and
 * the backend carries them: one request and answer, or one streamed NDJSON turn whose lines are
 * pushed to the page as `ai` events. The bodies are already sealed by the page; the relay never
 * sees a key or a plaintext, and it refuses anything but a private address under /v2/.
 */
import { defineService, method, type Service } from "../host/service.ts";
import type { AiAnswer, AiEvent } from "../contract.ts";

/** The biggest request body the page may hand over: 1 MB, for a turn with its tools. */
export const MAX_BODY = 1024 * 1024;

/** How many streamed turns may be open at once. */
export const MAX_STREAMS = 4;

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
export const checkTarget = (url: string, path: string): string => {
  if (!path.startsWith("/v2/") || path.includes("..") || path.includes("\r") || path.includes("\n")) {
    return "the AI host path must be under /v2/";
  }
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return "the AI host address is not a URL";
  }
  if (address.protocol !== "http:") return "the AI host address must be http:";
  if (!isPrivateHost(address.hostname)) return "the AI host must be on the home network";
  return "";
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
}

export class AiRelay {
  emit: (value: AiEvent) => void;
  private streams = new Map<string, OpenStream>();
  private next = 1;

  constructor(options: AiRelayOptions) {
    this.emit = options.emit;
  }

  /** A plain POST whose answer is its status and text. */
  async request(url: string, path: string, body: string): Promise<AiAnswer> {
    const target = this.checked(url, path, body);
    const response = await fetch(target, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      redirect: "error",
    });
    if (wentElsewhere(response, target)) throw new Error("the AI host's answer came from another address");
    const text = await response.text();
    return { status: response.status, body: text };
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
    const problem = checkTarget(url, path);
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
      const response = await fetch(target, {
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
      method("aiRequest", ["string", "string", "string"], (args) => relay.request(args.str(0), args.str(1), args.str(2))),
      method("aiOpen", ["string", "string", "string"], (args) => Promise.resolve(relay.open(args.str(0), args.str(1), args.str(2)))),
      method("aiCancel", ["string"], (args) => Promise.resolve(relay.cancel(args.str(0)))),
    ],
    events: ["ai"],
  });
