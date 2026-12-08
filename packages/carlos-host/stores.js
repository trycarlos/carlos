/**
 * @file The person's data as live rows for a Light app in a frame. `@carlos/host/stores` gives the
 * app Light's `WorkerStores` over the host API's port in place of a worker: each store frame is a
 * `stores.request` host call, and the shell relays a model's changes back as `stores.event`, so
 * `liveRows(this, photoModel, ...)` and `photoModel.edit(...)` work as they do in the shell's page.
 * The shell filters every frame by the capabilities the app was granted; the models are
 * `@carlos/models`'s, the same modules the shell imports.
 */

import { WorkerStores } from "@lightstart/app/web/worker";

/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void }} CarlosLike */
/** @typedef {{ kind: "response", id: string, ok: boolean, value?: unknown, error?: { name: string, message: string } }} ResponseFrame */

/** The client carlOS injected, once it is there. @returns {CarlosLike | null} */
const carlosNow = () => {
  const found = /** @type {{ carlos?: CarlosLike }} */ (/** @type {unknown} */ (globalThis)).carlos;
  return found !== undefined && typeof found.request === "function" && typeof found.on === "function" ? found : null;
};

/**
 * A Port over the host API for Light's store protocol. Frames wait until `window.carlos` is there
 * (the shell injects it), then each request goes as `stores.request`; the shell's changes arrive as
 * `stores.event` and are handed to the port's listeners as Light's `modelChanged` event.
 * @returns {import("@lightstart/rpc").Port}
 */
export const hostPort = () => {
  /** @type {Set<(event: { data: unknown }) => void>} */
  const listeners = new Set();
  /** @type {unknown[]} */
  let waiting = [];
  /** @type {ReturnType<typeof setTimeout> | null} */
  let timer = null;
  /** @type {CarlosLike | null} */
  let carlos = null;

  /** @param {unknown} frame */
  const deliver = (frame) => {
    for (const listener of [...listeners]) {
      try {
        listener({ data: frame });
      } catch {}
    }
  };

  /** @param {CarlosLike} client @param {unknown} frame */
  const send = (client, frame) => {
    if (typeof frame !== "object" || frame === null || Reflect.get(frame, "kind") !== "request") return;
    const id = Reflect.get(frame, "id");
    Promise.resolve(client.request("stores.request", [frame])).then(
      (value) => deliver(value),
      (error) => {
        const message = error instanceof Error ? error.message : String(error);
        deliver({ kind: "response", id: typeof id === "string" ? id : "", ok: false, error: { name: "Error", message } });
      },
    );
  };

  /**
   * @param {CarlosLike} client
   */
  const start = (client) => {
    carlos = client;
    client.on("stores.event", (change) => deliver({ kind: "event", event: "modelChanged", value: change }));
    const frames = waiting;
    waiting = [];
    for (const frame of frames) send(client, frame);
  };

  const find = () => {
    if (carlos !== null) return true;
    const found = carlosNow();
    if (found === null) return false;
    start(found);
    return true;
  };

  const wait = () => {
    if (find()) return;
    timer = setTimeout(wait, 20);
    if (typeof timer === "object" && timer !== null && "unref" in timer) timer.unref();
  };

  if (!find()) wait();

  return {
    postMessage: (frame) => {
      if (carlos !== null) send(carlos, frame);
      else waiting.push(frame);
    },
    addEventListener: (type, listener) => {
      if (type === "message") listeners.add(listener);
    },
    removeEventListener: (type, listener) => {
      if (type === "message") listeners.delete(listener);
      if (listeners.size === 0 && timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
};

/** The stores a framed Light app declares: Light's WorkerStores whose worker is the shell. @returns {WorkerStores} */
export const hostStores = () => new WorkerStores(() => hostPort());

/**
 * A generated `src/connect.js` passes the spawn it would have used; a framed app answers the host
 * API's port instead, so its models are carlOS's.
 * @returns {import("@lightstart/rpc").Port}
 */
export const connectHost = () => hostPort();
