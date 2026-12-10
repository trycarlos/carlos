/**
 * @file The Chrome DevTools Protocol over a byte stream: commands go out as one JSON object per
 * NUL-terminated frame, replies and events come back the same way. A frame may arrive split
 * across chunks or several frames in one chunk. Replies settle the `send` that made them; events
 * reach the listeners registered with `on`.
 */
import type { Readable, Writable } from "node:stream";

/** One command waiting for its reply; a timeout, when one is set, fails it if the reply never comes. */
class Pending {
  resolve: (result: Record<string, unknown>) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout> | null;

  constructor(resolve: (result: Record<string, unknown>) => void, reject: (error: Error) => void) {
    this.resolve = resolve;
    this.reject = reject;
    this.timer = null;
  }
}

/** A listener for one CDP event. */
type EventListener = (params: Record<string, unknown>, sessionId: string | undefined) => void;

/** The record an object-shaped reply carries, or an empty record for anything else. */
const recordOf = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

export class Cdp {
  writable: Writable;
  readable: Readable;
  nextId: number;
  pending: Map<number, Pending>;
  listeners: Map<string, EventListener[]>;
  buffer: string;
  decoder: TextDecoder;
  closed: boolean;

  constructor(writable: Writable, readable: Readable) {
    this.writable = writable;
    this.readable = readable;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.buffer = "";
    this.decoder = new TextDecoder();
    this.closed = false;
    readable.on("data", (chunk: Uint8Array) => {
      this.receive(chunk);
    });
    readable.on("end", () => {
      this.finish();
    });
    readable.on("close", () => {
      this.finish();
    });
    readable.on("error", () => {
      this.finish();
    });
  }

  /**
   * Send one command and answer its result. A CDP error rejects with its message. With a timeout
   * above zero, a reply that never comes rejects too.
   * @param method
   * @param params
   * @param sessionId
   * @param timeoutMs
   */
  send(method: string, params?: Record<string, unknown>, sessionId?: string, timeoutMs = 0): Promise<Record<string, unknown>> {
    if (this.closed) return Promise.reject(new Error("CDP connection closed"));
    const id = this.nextId;
    this.nextId += 1;
    const message: Record<string, unknown> = { id, method };
    if (params !== undefined) message["params"] = params;
    if (sessionId !== undefined) message["sessionId"] = sessionId;
    const promise = new Promise<Record<string, unknown>>((resolve, reject) => {
      const pending = new Pending(resolve, reject);
      this.pending.set(id, pending);
      if (timeoutMs > 0) {
        pending.timer = setTimeout(() => {
          if (this.pending.get(id) !== pending) return;
          this.pending.delete(id);
          reject(new Error(method + " did not answer within " + String(timeoutMs) + " ms"));
        }, timeoutMs);
      }
    });
    this.writable.write(JSON.stringify(message) + "\u0000");
    return promise;
  }

  /**
   * Listen for one CDP event; the listener gets its params and the session the event belongs to.
   * @param method
   * @param fn
   */
  on(method: string, fn: EventListener): void {
    const listeners = this.listeners.get(method);
    if (listeners === undefined) this.listeners.set(method, [fn]);
    else listeners.push(fn);
  }

  /**
   * Stop listening for one CDP event with the listener `on` registered.
   * @param method
   * @param fn
   */
  off(method: string, fn: EventListener): void {
    const listeners = this.listeners.get(method);
    if (listeners === undefined) return;
    const at = listeners.indexOf(fn);
    if (at >= 0) listeners.splice(at, 1);
    if (listeners.length === 0) this.listeners.delete(method);
  }

  /** @param chunk */
  receive(chunk: Uint8Array): void {
    this.buffer += this.decoder.decode(chunk, { stream: true });
    let at = this.buffer.indexOf("\u0000");
    while (at >= 0) {
      const frame = this.buffer.slice(0, at);
      this.buffer = this.buffer.slice(at + 1);
      if (frame.length > 0) this.handleFrame(frame);
      at = this.buffer.indexOf("\u0000");
    }
  }

  /** @param frame */
  handleFrame(frame: string): void {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(frame) as unknown;
    } catch {
      return;
    }
    const message = recordOf(parsed);
    const id = message["id"];
    if (typeof id === "number") {
      const pending = this.pending.get(id);
      if (pending === undefined) return;
      this.pending.delete(id);
      if (pending.timer !== null) clearTimeout(pending.timer);
      const error = message["error"];
      if (typeof error === "object" && error !== null && !Array.isArray(error)) {
        const text = (error as Record<string, unknown>)["message"];
        pending.reject(new Error(typeof text === "string" ? text : "CDP error"));
        return;
      }
      pending.resolve(recordOf(message["result"]));
      return;
    }
    const method = message["method"];
    if (typeof method !== "string") return;
    const sid = message["sessionId"];
    const sessionId = typeof sid === "string" ? sid : undefined;
    const listeners = this.listeners.get(method);
    if (listeners === undefined) return;
    const params = recordOf(message["params"]);
    for (const fn of listeners) fn(params, sessionId);
  }

  /** The stream closed: nothing else can settle, so every command still waiting fails. */
  finish(): void {
    if (this.closed) return;
    this.closed = true;
    const pending = [...this.pending.values()];
    this.pending.clear();
    for (const entry of pending) {
      if (entry.timer !== null) clearTimeout(entry.timer);
      entry.reject(new Error("CDP connection closed"));
    }
  }
}
