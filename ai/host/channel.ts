/**
 * @file A `MessageChannel` fed by HTTP: an HTTP handler pushes the phone's message in and takes the
 * host's next message out, while the Noise handshake or session runs against the other end. It is
 * how the three pairing requests and the session handshake adapt to `@carlos/pair`, which knows
 * only `send`/`receive`.
 */
import type { Bytes, MessageChannel } from "@carlos/pair";

interface Waiter<T> {
  resolve(value: T): void;
  reject(error: Error): void;
}

/** Incoming messages pushed by requests; outgoing messages taken by them, one for each. */
export class HttpChannel implements MessageChannel {
  private readonly inbox: Bytes[] = [];
  private readonly outbox: Bytes[] = [];
  private receiveWaiter: Waiter<Bytes> | null = null;
  private readonly takeWaiters: Waiter<Bytes>[] = [];
  private failure: Error | null = null;

  /** Delivers one of the phone's messages to the waiting handshake. */
  push(bytes: Bytes): void {
    if (this.failure !== null) return;
    const waiter = this.receiveWaiter;
    if (waiter !== null) {
      this.receiveWaiter = null;
      waiter.resolve(bytes);
    } else {
      this.inbox.push(bytes);
    }
  }

  /** Takes the host's next message, rejecting when the handshake has failed. */
  take(): Promise<Bytes> {
    const ready = this.outbox.shift();
    if (ready !== undefined) return Promise.resolve(ready);
    if (this.failure !== null) return Promise.reject(this.failure);
    return new Promise<Bytes>((resolve, reject) => this.takeWaiters.push({ resolve, reject }));
  }

  /** Rejects every waiting side and every later call; a failed handshake ends the pairing. */
  fail(error: Error): void {
    this.failure = error;
    const receiveWaiter = this.receiveWaiter;
    this.receiveWaiter = null;
    if (receiveWaiter !== null) receiveWaiter.reject(error);
    for (const waiter of this.takeWaiters.splice(0)) waiter.reject(error);
  }

  async send(bytes: Bytes): Promise<void> {
    const waiter = this.takeWaiters.shift();
    if (waiter !== undefined) waiter.resolve(bytes);
    else this.outbox.push(bytes);
  }

  receive(): Promise<Bytes> {
    const ready = this.inbox.shift();
    if (ready !== undefined) return Promise.resolve(ready);
    if (this.failure !== null) return Promise.reject(this.failure);
    return new Promise<Bytes>((resolve, reject) => {
      this.receiveWaiter = { resolve, reject };
    });
  }
}
