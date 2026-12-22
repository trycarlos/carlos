/**
 * @file The phone's Noise KK session with a paired AI host: it opens the session lazily, seals
 * each request body and opens the sealed answer, reopens a session the host forgot once, and
 * forgets the session on close. Nothing but the paired static keys authenticates it.
 */
import { decodeBase64, encodeBase64, sessionInitiator } from "@carlos/pair";
import type { Bytes, KeyPair, MessageChannel, Session } from "@carlos/pair";
import type { Fetch } from "./models.ts";

/** The pieces a paired session needs: its address and the two static keys, never a token. */
export interface PairedSessionOptions {
  /** The host's base address, as the person typed it when pairing. */
  url: string;
  /** The id the host gave this phone at pairing. */
  phoneId: string;
  /** The phone's static X25519 key pair; its private key may be non-extractable. */
  staticKey: KeyPair;
  /** The host's static public key, base64, as pairing kept it. */
  hostKey: string;
  fetch: Fetch;
}

/** A session the host opened for this phone. */
export interface OpenedSession {
  id: string;
  session: Session;
}

/** The endpoints a paired host tells the phone inside the sealed channel. */
export interface HostEndpoints {
  /** The host's internet address, or "" when the computer has none. */
  internet: string;
}

/** A one-shot endpoints query on a fresh sealed session, closed afterwards. */
export const pairedEndpoints = async (options: PairedSessionOptions, signal?: AbortSignal): Promise<HostEndpoints> => {
  const session = new PairedSession(options);
  try {
    return await session.endpoints(signal);
  } finally {
    await session.close().catch(() => undefined);
  }
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** A record when the value is a plain object, {} otherwise. */
const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const endpoint = (base: string, path: string): string => base.replace(/\/+$/, "") + path;

/** One sealed session with a paired host, shared by the model and the tasks client. */
export class PairedSession {
  private readonly options: PairedSessionOptions;
  private readonly remoteStatic: Bytes;
  private active: OpenedSession | undefined;

  constructor(options: PairedSessionOptions) {
    this.options = options;
    this.remoteStatic = decodeBase64(options.hostKey);
  }

  /** The session currently kept, when one has been opened and not forgotten. */
  get current(): OpenedSession | undefined {
    return this.active;
  }

  /** Forget the kept session without telling the host. */
  forget(): void {
    this.active = undefined;
  }

  /** Open a new KK session through `/v2/session` and keep it, unless one is already kept. */
  async open(signal?: AbortSignal): Promise<OpenedSession> {
    if (this.active !== undefined) return this.active;
    let deliverFirst: ((message: Bytes) => void) | undefined;
    let failFirst: ((error: Error) => void) | undefined;
    const first = new Promise<Bytes>((resolve, reject) => {
      deliverFirst = resolve;
      failFirst = reject;
    });
    let deliverResponse: ((message: Bytes) => void) | undefined;
    let failResponse: ((error: Error) => void) | undefined;
    const responseMessage = new Promise<Bytes>((resolve, reject) => {
      deliverResponse = resolve;
      failResponse = reject;
    });
    const channel: MessageChannel = {
      async send(message) {
        deliverFirst?.(message.slice());
      },
      receive() {
        return responseMessage;
      },
    };
    const run = sessionInitiator(this.options.staticKey, this.remoteStatic, channel, this.options.phoneId);
    void run.catch((error: unknown) => {
      failFirst?.(error instanceof Error ? error : new Error(String(error)));
    });
    const message1 = await first;
    let response: Response;
    let answer: Record<string, unknown> = {};
    try {
      response = await this.options.fetch(endpoint(this.options.url, "/v2/session"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ m: encodeBase64(message1) }),
        ...(signal === undefined ? {} : { signal }),
      });
      try {
        answer = recordOf(await response.json());
      } catch {
        answer = {};
      }
    } catch (error) {
      const reason = error instanceof Error ? error : new Error(String(error));
      failResponse?.(reason);
      await run.catch(() => undefined);
      throw new Error(`The AI host could not be reached: ${reason.message}`);
    }
    if (!response.ok || typeof answer["session"] !== "string" || typeof answer["m"] !== "string") {
      const message = typeof answer["message"] === "string" ? answer["message"] : `The AI host answered ${response.status}.`;
      failResponse?.(new Error(message));
      await run.catch(() => undefined);
      throw new Error(message);
    }
    deliverResponse?.(decodeBase64(answer["m"]));
    const session = await run;
    const opened: OpenedSession = { id: answer["session"], session };
    this.active = opened;
    return opened;
  }

  /** Seal one plaintext message, post it to `path` in `opened`, and read its JSON answer. */
  async post(
    path: string,
    opened: OpenedSession,
    plaintext: string,
    signal?: AbortSignal,
  ): Promise<Record<string, unknown>> {
    const sealed = await opened.session.send.seal(encoder.encode(plaintext));
    const response = await this.options.fetch(endpoint(this.options.url, path), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: opened.id, m: encodeBase64(sealed) }),
      ...(signal === undefined ? {} : { signal }),
    });
    let answer: Record<string, unknown> = {};
    try {
      answer = recordOf(await response.json());
    } catch {
      answer = {};
    }
    if (!response.ok) {
      throw new Error(typeof answer["message"] === "string" ? answer["message"] : `The AI host answered ${response.status}.`);
    }
    return answer;
  }

  /** Seal a JSON request, post it, open the sealed answer and parse it; reopen once on 400/403/404. */
  async request(path: string, value: unknown, signal?: AbortSignal): Promise<unknown> {
    let retried = false;
    for (;;) {
      const opened = await this.open(signal);
      const sealed = await opened.session.send.seal(encoder.encode(JSON.stringify(value)));
      let response: Response;
      try {
        response = await this.options.fetch(endpoint(this.options.url, path), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ session: opened.id, m: encodeBase64(sealed) }),
          ...(signal === undefined ? {} : { signal }),
        });
      } catch (error) {
        throw new Error(`The AI host could not be reached: ${error instanceof Error ? error.message : String(error)}`);
      }
      if ((response.status === 400 || response.status === 403 || response.status === 404) && !retried) {
        retried = true;
        this.active = undefined;
        try {
          await response.body?.cancel();
        } catch {
          // The answer is being dropped anyway.
        }
        continue;
      }
      let answer: Record<string, unknown> = {};
      try {
        answer = recordOf(await response.json());
      } catch {
        answer = {};
      }
      if (!response.ok) {
        let message = typeof answer["message"] === "string" ? answer["message"] : undefined;
        if (message === undefined && typeof answer["m"] === "string") {
          try {
            const revealed = recordOf(await this.openAnswer(opened, answer));
            if (typeof revealed["message"] === "string") message = revealed["message"];
          } catch {
            // The body could not be opened; answer with the status instead.
          }
        }
        throw new Error(message ?? `The AI host answered ${response.status}.`);
      }
      return await this.openAnswer(opened, answer);
    }
  }

  /** Ask the host for its endpoints inside the sealed session: `{ internet }`. */
  async endpoints(signal?: AbortSignal): Promise<HostEndpoints> {
    const answer = await this.request("/v2/endpoints", {}, signal);
    const record = recordOf(answer);
    return { internet: typeof record["internet"] === "string" ? record["internet"] : "" };
  }

  /** Send the sealed "close" for the kept session and forget it. */
  async close(): Promise<void> {
    const ending = this.active;
    this.active = undefined;
    if (ending === undefined) return;
    try {
      const answer = await this.post("/v2/close", ending, "close");
      if (typeof answer["m"] === "string") await ending.session.receive.open(decodeBase64(answer["m"]));
    } catch {
      // Forgetting the session is enough; a host that is gone has nothing to close.
    }
  }

  /** Read a reply on the session that sent the request. */
  async openAnswer(opened: OpenedSession, answer: Record<string, unknown>): Promise<unknown> {
    if (typeof answer["m"] !== "string") throw new Error("The AI host sent no answer.");
    const plain = await opened.session.receive.open(decodeBase64(answer["m"]));
    return JSON.parse(decoder.decode(plain));
  }
}
