/**
 * @file A fetch over the backend's AI relay, so Carlos's paired client can reach the AI host from
 * the phone: the page runs as an Isolated Web App and cannot fetch plain http: addresses itself.
 * Only `aiSessionNotices` can run while locked. The backend selects the paired host.
 */

/** @import { AiEvent } from "../../../backend/contract.ts" */

/** @typedef {{
 *   aiSessionNotices: (body: string) => Promise<{ status: number, body: string }>,
 *   aiRequest: (url: string, path: string, body: string) => Promise<{ status: number, body: string }>,
 *   aiOpen: (url: string, path: string, body: string) => string | Promise<string>,
 *   aiCancel: (id: string) => void | Promise<void>,
 * }} RelayCalls */

/** @typedef {{
 *   call: RelayCalls,
 *   on: (name: "ai", fn: (value: AiEvent) => void) => () => void,
 * }} RelayBackend */

/** A backend a test stands in for the page's own. @type {RelayBackend | null} */
let injected = null;

/** @param {RelayBackend} value @returns {void} */
export const useRelayBackend = (value) => {
  injected = value;
};

/** @returns {Promise<RelayBackend>} */
const channel = async () => {
  if (injected !== null) return injected;
  const { backend } = await import("./backend/index.js");
  return /** @type {RelayBackend} */ (/** @type {unknown} */ (backend()));
};

/** @param {unknown} input @returns {string} */
const addressOf = (input) => {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  if (typeof input === "object" && input !== null && "url" in input) return String(/** @type {{ url: unknown }} */ (input).url);
  return String(input);
};

/** @param {RequestInit | undefined} init @returns {string} */
const bodyOf = (init) => {
  const body = init?.body;
  return typeof body === "string" ? body : "";
};

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/**
 * The streamed turn's body: the backend's `ai` lines for this id, closed at its end and errored
 * when it failed; a reader that cancels stops the backend's stream.
 * @param {RelayBackend} backend
 * @param {string} id
 * @returns {ReadableStream<Uint8Array>}
 */
const bodyOfTurn = (backend, id) => {
  /** @type {() => void} */
  let stop = () => {};
  return new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      let ended = false;
      stop = backend.on("ai", (value) => {
        if (value.id !== id || ended) return;
        if (value.line !== undefined) controller.enqueue(encoder.encode(value.line + "\n"));
        if (value.end === true) {
          ended = true;
          stop();
          if (value.error !== undefined && value.error.length > 0) controller.error(new Error(value.error));
          else controller.close();
        }
      });
    },
    cancel() {
      stop();
      void backend.call.aiCancel(id);
    },
  });
};

/**
 * A fetch for this backend: POST only, `/v2/turn` streamed, everything else a plain request.
 * @param {RelayBackend} backend
 * @param {unknown} input
 * @param {RequestInit | undefined} [init]
 * @returns {Promise<Response>}
 */
const relay = async (backend, input, init) => {
  if ((init?.method ?? "POST").toUpperCase() !== "POST") return new Response("only POST is relayed", { status: 405 });
  const target = addressOf(input);
  let url;
  try {
    url = new URL(target);
  } catch {
    return new Response("the AI host address is not a URL", { status: 400 });
  }
  const base = url.origin;
  const path = url.pathname + url.search;
  const body = bodyOf(init);
  if (path === "/v2/turn") {
    let id;
    try {
      id = await backend.call.aiOpen(base, path, body);
    } catch (error) {
      throw new TypeError(messageOf(error));
    }
    return new Response(bodyOfTurn(backend, id), { status: 200, headers: { "content-type": "application/x-ndjson" } });
  }
  try {
    const answer = path === "/v2/session-notices"
      ? await backend.call.aiSessionNotices(body)
      : await backend.call.aiRequest(base, path, body);
    return new Response(answer.body, { status: answer.status });
  } catch (error) {
    throw new TypeError(messageOf(error));
  }
};

/**
 * The page's fetch for Carlos when the native backend answers: a plain request or a streamed turn
 * over the backend's AI relay.
 * @param {unknown} input
 * @param {RequestInit | undefined} [init]
 * @returns {Promise<Response>}
 */
export const relayFetch = async (input, init) => relay(await channel(), input, init);

/**
 * The same fetch over a backend chosen by the caller, for a test or a plain connection.
 * @param {RelayBackend} backend
 * @returns {(input: unknown, init?: RequestInit) => Promise<Response>}
 */
export const relayFetchFor = (backend) => (input, init) => relay(backend, input, init);
