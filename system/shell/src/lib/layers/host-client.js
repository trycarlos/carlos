/**
 * @file The host client the app's main world gets as `window.carlos`: it sends rpc request frames
 * and settles each promise by id when a response arrives; `on` keeps listeners for a mirrored
 * signal (saying hello) and for relayed events. `window.carlos.port` carries the same frames for a
 * client running `@lightstart/rpc` itself. The capability layers ride after it in the same script.
 */
import { WEB_BLUETOOTH_LAYER, webBluetooth } from "./web-bluetooth.js";

/**
 * The client's code: the main world's `window.carlos`.
 */
export const CLIENT_CODE = `(() => {
  const pending = new Map();
  const listeners = new Map();
  const ports = new Set();
  let seq = 0;
  let info = null;
  const deliver = (name, value) => {
    const set = listeners.get(name);
    if (set === undefined) return;
    for (const fn of [...set]) {
      try { fn(value); } catch (error) {}
    }
  };
  const emit = (frame) => {
    window.dispatchEvent(new CustomEvent("carlos-request", { detail: JSON.stringify(frame) }));
  };
  const receive = (frame) => {
    for (const fn of [...ports]) {
      try { fn({ data: frame }); } catch (error) {}
    }
    if (frame.kind === "response") {
      const id = String(frame.id);
      const entry = pending.get(id);
      if (entry === undefined) return;
      pending.delete(id);
      if (frame.ok === true) entry.resolve(frame.value);
      else entry.reject(new Error(frame.error !== null && typeof frame.error === "object" && typeof frame.error.message === "string" ? frame.error.message : "the request failed"));
      return;
    }
    if (frame.kind === "mirror" && typeof frame.signal === "string") {
      deliver(frame.signal, frame.value);
      return;
    }
    if (frame.kind === "event" && typeof frame.event === "string") deliver(frame.event, frame.value);
  };
  const send = (method, args) => new Promise((resolve, reject) => {
    const id = String(++seq);
    pending.set(id, { resolve: resolve, reject: reject });
    emit({ kind: "request", id: id, name: method, payload: args === undefined ? [] : args });
  });
  const hello = (name) => {
    emit({ kind: "hello", signal: name });
  };
  const frameOf = (event) => {
    let data;
    try { data = JSON.parse(event.detail); } catch (error) { return null; }
    return data !== null && typeof data === "object" ? data : null;
  };
  window.addEventListener("carlos-message", (event) => {
    const frame = frameOf(event);
    if (frame !== null) receive(frame);
  }, true);
  const ready = send("app.info", []);
  ready.then((value) => {
    if (value !== null && typeof value === "object") info = value;
  }).catch(() => {});
  window.carlos = {
    present: true,
    ready: ready,
    can: (name) => info !== null && Array.isArray(info.capabilities) && info.capabilities.includes(name),
    request: (method, args) => send(method, args),
    on: (name, fn) => {
      const existed = listeners.has(name);
      const set = existed ? listeners.get(name) : new Set();
      listeners.set(name, set);
      set.add(fn);
      if (!existed) hello(name);
      return () => {
        set.delete(fn);
        if (set.size === 0) listeners.delete(name);
      };
    },
    port: {
      postMessage: (frame) => emit(frame),
      addEventListener: (type, fn) => { if (type === "message") ports.add(fn); },
      removeEventListener: (type, fn) => { if (type === "message") ports.delete(fn); },
    },
  };
  let barsText = "";
  let barsTimer = 0;
  const readBars = () => {
    const root = document.documentElement;
    if (root === null) return null;
    const rootStyle = getComputedStyle(root);
    const read = (style, name) => (style.getPropertyValue(name) || "").trim();
    const body = document.body;
    const first = body ? body.firstElementChild : null;
    const pick = (name) => read(rootStyle, name) || (body ? read(getComputedStyle(body), name) : "") || (first ? read(getComputedStyle(first), name) : "");
    let ground = read(rootStyle, "--canvas-background");
    if (!ground && body) {
      const background = getComputedStyle(body).backgroundColor;
      if (background && background !== "transparent" && background !== "rgba(0, 0, 0, 0)") ground = background;
    }
    return { kind: "bars", top: pick("--carlos-app-top") || ground, end: pick("--carlos-app-end") || ground };
  };
  const reportBars = () => {
    barsTimer = 0;
    let frame = null;
    try { frame = readBars(); } catch (error) { return; }
    if (frame === null || (!frame.top && !frame.end)) return;
    const text = JSON.stringify(frame);
    if (text === barsText) return;
    barsText = text;
    emit(frame);
  };
  const scheduleBars = () => {
    if (barsTimer !== 0) return;
    barsTimer = setTimeout(reportBars, 0);
  };
  const watchBars = () => {
    if (typeof MutationObserver === "function") {
      const observer = new MutationObserver(scheduleBars);
      const root = document.documentElement;
      if (root) {
        observer.observe(root, { attributes: true, attributeFilter: ["style", "class", "data-scheme", "data-colors"] });
        if (document.head) observer.observe(document.head, { childList: true, subtree: true, characterData: true });
      }
      const body = document.body;
      if (body) observer.observe(body, { attributes: true, attributeFilter: ["style", "class"] });
      else window.addEventListener("DOMContentLoaded", () => {
        if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ["style", "class"] });
        scheduleBars();
      }, { once: true });
    }
    scheduleBars();
  };
  if (typeof document !== "undefined") {
    if (document.documentElement) watchBars();
    else window.addEventListener("DOMContentLoaded", watchBars, { once: true });
    window.addEventListener("load", scheduleBars, { once: true });
  }
})();`;

/**
 * Main-world code injected right after the client into the frames of apps that declare a use,
 * keyed by that use; a new capability adds a line here.
 * @type {Readonly<Record<string, string>>}
 */
export const CAPABILITY_LAYERS = Object.freeze({
  bluetooth: WEB_BLUETOOTH_LAYER,
});

/** The capability layers, keyed by the use that asks for them. @type {Readonly<Record<string, import("./index.js").Layer>>} */
export const CAPABILITY_LAYER_LIST = Object.freeze({
  bluetooth: webBluetooth,
});

/**
 * The capability code an app's declared uses ask for, in the client's order.
 * @param {unknown} [uses]
 * @returns {string[]}
 */
export const capabilitySources = (uses = []) => {
  const declared = Array.isArray(uses) ? uses : [];
  return Object.keys(CAPABILITY_LAYERS)
    .filter((name) => declared.includes(name))
    .map((name) => CAPABILITY_LAYERS[name]);
};

/**
 * The client and its capability layers, as injected into a frame's main world: the content
 * script's script element and an iframe's own document both take this.
 * @param {unknown} [uses]
 * @returns {string}
 */
export const clientCode = (uses = []) => [CLIENT_CODE, ...capabilitySources(uses)].join("\n");

/** @type {import("./index.js").Layer} */
export const hostClient = {
  name: "host-client",
  descriptorName: "carlos-host-api",
  world: "main",
  runAt: "document-start",
  allFrames: false,
  matchAboutBlank: false,
  kinds: ["app", "component", "preview"],
  bundle: "host",
  replaces: [],
  wraps: [],
  listens: ["carlos-message"],
  answers: "carlos-request event",
  source: () => CLIENT_CODE,
};
