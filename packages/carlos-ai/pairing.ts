/**
 * @file The phone's side of pairing with the AI host: `pairWithHost` carries `pairInitiator`'s six
 * Noise messages over the three `/v2/pair/*` requests, returns the six-digit code for the phone to
 * show, and polls `/v2/pair/status` until the host accepts or refuses. Only the injected `fetch`
 * and `@carlos/pair`'s WebCrypto are used, so the same code runs in the page and in Node.
 */
import { decodeBase64, encodeBase64, pairInitiator, parsePairLink, qrPairInitiator } from "@carlos/pair";
import type { Bytes, KeyPair, MessageChannel } from "@carlos/pair";
import type { Fetch } from "./models.ts";

/** What the phone keeps once the host has accepted the pairing. */
export interface PairedHost {
  /** The host's static public key, base64, for every later session. */
  hostKey: string;
  /** The host's name, for the sheet. */
  hostName: string;
  /** The id the host gave this phone. */
  phoneId: string;
  /** The host's address, as the person typed it. */
  url: string;
  /** The host's internet address learned in the pairing, or "" when it has none. */
  internet?: string;
}

/** What pairing needs. */
export interface PairWithHostOptions {
  /** The host's base address, e.g. "http://192.168.1.20:8765". */
  url: string;
  /** The phone's name, which the host keeps (at most sixty characters). */
  name: string;
  /** The phone's static X25519 key pair; the private key may be non-extractable. */
  staticKey: KeyPair;
  fetch: Fetch;
}

/** What pairing by a QR link needs. */
export interface PairWithLinkOptions {
  /** The link the phone read, `carlos-pair:1?a=…&k=…&s=…&n=…`. */
  link: string;
  /** The phone's name, which the host keeps (at most sixty bytes). */
  name: string;
  /** The phone's static X25519 key pair; the private key may be non-extractable. */
  staticKey: KeyPair;
  fetch: Fetch;
}

/** The pairing's result: the code to show, and the way to wait for the person on the host. */
export interface Pairing {
  /** Six digits; the person compares them with the code the host shows. */
  code: string;
  /**
   * Polls the host (about once a second) until it accepts, then resolves with what the phone keeps.
   * Rejects with a plain message when the host refuses or the pairing expires.
   */
  waitUntilPaired(signal?: AbortSignal): Promise<PairedHost>;
}

const endpoint = (base: string, path: string): string => base.replace(/\/+$/, "") + path;

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const wait = (milliseconds: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Pairing stopped."));
      return;
    }
    const abort = (): void => {
      clearTimeout(timer);
      reject(new Error("Pairing stopped."));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    signal?.addEventListener("abort", abort, { once: true });
  });

/** The phone's half of a request/response exchange, driven by the HTTP requests around it. */
interface PairChannel {
  channel: MessageChannel;
  /** The next message `pairInitiator` sent, for the next request. */
  takeSent(): Promise<Bytes>;
  /** Hands a response message to `pairInitiator`. */
  deliver(message: Bytes): void;
  /** Fails both directions, so `pairInitiator` stops waiting. */
  fail(error: Error): void;
}

/** A `MessageChannel` over the pairing requests: sent messages queue, responses are delivered. */
const createPairChannel = (): PairChannel => {
  const sent: Bytes[] = [];
  const received: Bytes[] = [];
  let sentResolve: ((message: Bytes) => void) | undefined;
  let sentReject: ((error: Error) => void) | undefined;
  const receivedWaiters: { resolve: (message: Bytes) => void; reject: (error: Error) => void }[] = [];
  let failure: Error | undefined;

  const channel: MessageChannel = {
    async send(bytes) {
      const resolve = sentResolve;
      sentResolve = undefined;
      sentReject = undefined;
      if (resolve === undefined) sent.push(bytes.slice());
      else resolve(bytes.slice());
    },
    receive() {
      const ready = received.shift();
      if (ready !== undefined) return Promise.resolve(ready);
      if (failure !== undefined) return Promise.reject(failure);
      return new Promise((resolve, reject) => receivedWaiters.push({ resolve, reject }));
    },
  };

  const takeSent = (): Promise<Bytes> => {
    const ready = sent.shift();
    if (ready !== undefined) return Promise.resolve(ready);
    if (failure !== undefined) return Promise.reject(failure);
    return new Promise((resolve, reject) => {
      sentResolve = resolve;
      sentReject = reject;
    });
  };

  const deliver = (message: Bytes): void => {
    const waiter = receivedWaiters.shift();
    if (waiter === undefined) received.push(message);
    else waiter.resolve(message);
  };

  const fail = (error: Error): void => {
    failure = error;
    sentReject?.(error);
    sentResolve = undefined;
    sentReject = undefined;
    for (const waiter of receivedWaiters.splice(0)) waiter.reject(error);
  };

  return { channel, takeSent, deliver, fail };
};

/**
 * Pairs with the AI host: runs the Noise XX handshake over the three `/v2/pair/*` requests and
 * returns the code both sides show. Nothing is kept here; the caller stores what
 * `waitUntilPaired` resolves with, and keeps `staticKey`.
 */
export const pairWithHost = async (options: PairWithHostOptions): Promise<Pairing> => {
  const exchange = createPairChannel();
  let pairing = "";

  const post = async (path: string, body: unknown): Promise<Record<string, unknown>> => {
    let response: Response;
    try {
      response = await options.fetch(endpoint(options.url, path), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (error) {
      throw new Error(`The computer could not be reached: ${error instanceof Error ? error.message : String(error)}`);
    }
    let answer: Record<string, unknown> = {};
    try {
      answer = recordOf(await response.json());
    } catch {
      answer = {};
    }
    if (!response.ok) {
      const message = typeof answer["message"] === "string" ? answer["message"] : `The computer answered ${response.status}.`;
      throw new Error(message);
    }
    return answer;
  };

  const drive = async (): Promise<void> => {
    const first = await exchange.takeSent();
    const one = await post("/v2/pair/1", { m: encodeBase64(first) });
    if (typeof one["pairing"] !== "string" || typeof one["m"] !== "string") {
      throw new Error("The computer's first answer is malformed.");
    }
    pairing = one["pairing"];
    exchange.deliver(decodeBase64(one["m"]));

    const third = await exchange.takeSent();
    const two = await post("/v2/pair/2", { pairing, m: encodeBase64(third) });
    if (typeof two["m"] !== "string") throw new Error("The computer's second answer is malformed.");
    exchange.deliver(decodeBase64(two["m"]));

    const nonce = await exchange.takeSent();
    const three = await post("/v2/pair/3", { pairing, m: encodeBase64(nonce), name: options.name.slice(0, 60) });
    if (typeof three["m"] !== "string") throw new Error("The computer's third answer is malformed.");
    exchange.deliver(decodeBase64(three["m"]));
  };

  const driven = drive().catch((error: unknown) => {
    exchange.fail(error instanceof Error ? error : new Error(String(error)));
  });

  let result;
  try {
    result = await pairInitiator(options.staticKey, exchange.channel);
  } catch (error) {
    throw error instanceof Error ? error : new Error(String(error));
  }
  await driven;
  if (pairing.length === 0) throw new Error("The computer did not start a pairing.");

  const hostKey = encodeBase64(result.remoteStatic);
  const pairingId = pairing;

  return {
    code: result.code,
    async waitUntilPaired(signal) {
      for (;;) {
        if (signal?.aborted) throw new Error("Pairing stopped.");
        let answer: Record<string, unknown>;
        try {
          answer = await post("/v2/pair/status", { pairing: pairingId });
        } catch (error) {
          throw error instanceof Error ? error : new Error(String(error));
        }
        const state = answer["state"];
        if (state === "paired") {
          if (typeof answer["phone"] !== "string" || typeof answer["host"] !== "string") {
            throw new Error("The computer's answer is malformed.");
          }
          const internet = typeof answer["internet"] === "string" ? answer["internet"] : "";
          return { hostKey, hostName: answer["host"], phoneId: answer["phone"], url: options.url, internet };
        }
        if (state === "refused") throw new Error("The computer refused the pairing. Try again.");
        if (state !== "waiting") throw new Error("The computer's answer is unexpected.");
        await wait(1000, signal);
      }
    },
  };
};

/**
 * Pairs with the AI host by a QR link: reads the host's address, key and one-time secret from the
 * link, runs `qrPairInitiator`'s IK handshake over one `/v2/pair/qr` request, and resolves with
 * what the phone keeps, the same shape `waitUntilPaired` gives. Only the injected `fetch` and
 * `@carlos/pair`'s WebCrypto are used.
 */
export const pairWithLink = async (options: PairWithLinkOptions): Promise<PairedHost> => {
  const link = parsePairLink(options.link);
  if (link === null) throw new Error("This is not a carlOS pairing code.");

  const exchange = createPairChannel();

  const post = async (path: string, body: unknown): Promise<Record<string, unknown>> => {
    let response: Response;
    try {
      response = await options.fetch(endpoint(link.address, path), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (error) {
      throw new Error(`The computer could not be reached: ${error instanceof Error ? error.message : String(error)}`);
    }
    let answer: Record<string, unknown> = {};
    try {
      answer = recordOf(await response.json());
    } catch {
      answer = {};
    }
    if (!response.ok) {
      const message = typeof answer["message"] === "string" ? answer["message"] : "The computer refused the pairing.";
      throw new Error(message);
    }
    return answer;
  };

  const driven = (async (): Promise<void> => {
    const first = await exchange.takeSent();
    const answer = await post("/v2/pair/qr", { m: encodeBase64(first) });
    if (typeof answer["m"] !== "string") throw new Error("The computer's answer is malformed.");
    exchange.deliver(decodeBase64(answer["m"]));
  })().catch((error: unknown) => {
    exchange.fail(error instanceof Error ? error : new Error(String(error)));
  });

  let result;
  try {
    result = await qrPairInitiator(options.staticKey, link.hostKey, link.secret, options.name, exchange.channel);
  } catch (error) {
    throw error instanceof Error ? error : new Error(String(error));
  }
  await driven;

  return {
    hostKey: encodeBase64(link.hostKey),
    hostName: result.host,
    phoneId: result.phone,
    url: link.address,
    internet: result.internet,
  };
};
