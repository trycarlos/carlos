/**
 * @file carlOS's host API as a lock screen, a home or a Light app reaches it (ARCHITECTURE.md, "The
 * host API"). carlOS injects `window.carlos` into the app's frame, which may come after the app
 * starts (the shell's iframe injects it on load), so `whenCarlos` waits for it. That client's
 * `port` carries `@lightstart/rpc` frames: `whenCarlos` runs a `client` on it for requests, a
 * `relay` for the occurrences carlOS reports (`lock.pin`, `lock.wake`), and `follow` keeps a
 * signal on one of the values carlOS mirrors (`lock.lines`, `lock.music`, the theme, the home's
 * values). The shapes carlOS sends are checked before they reach a signal (`isLines`, `isMusic`).
 * The theme carlOS gives a look (its ground, ink, dimmed ink and accent) becomes a Light theme
 * object with `lightThemeOf` (`@carlos/ui/theme/look.js`), which the look applies with Light's
 * `applyTheme`, so its stylesheet reads Light's names (`--canvas-background`, `--text-color`,
 * `--text-secondary`, `--color-primary`).
 */

import { event } from "@lightstart/light/signals";
import { client, mirror, relay } from "@lightstart/rpc";

/**
 * The client carlOS puts on the page.
 * @typedef {{
 *   present: boolean,
 *   ready: Promise<unknown>,
 *   can: (name: string) => boolean,
 *   request: (method: string, args?: unknown[], options?: { timeoutMs?: number }) => Promise<unknown>,
 *   on: (name: string, fn: (value: unknown) => void) => () => void,
 *   port: import("@lightstart/rpc").Port,
 * }} Carlos
 */

/** @typedef {{ kind: string, label: string, text: string, detail: string }} Line */
/** @typedef {{ id: string, name: string, ground: string, ink: string, inkDim: string, accent: string, font: string, fontUrl: string }} Theme */
/** @typedef {{ title: string, artist: string, playing: boolean, position: number, duration: number, at: number }} Music */
/** @typedef {{ app: string, appName: string, kind: string, state: "recording" | "paused", title: string, figures: Array<{ label: string, value: string }> }} Workout */
/** @typedef {{ app: string, appName: string, label: string, text: string, action?: { id: string, label: string }, notice?: boolean }} LiveLine */

/**
 * The occurrences carlOS reports to an app, relayed rather than mirrored: every event of every level
 * (`docs/api/current.json`'s `events`, which a test holds this list to). `on` hears only these; a
 * name missing here would never reach the app.
 */
export const RELAYED = Object.freeze([
  "app.paused",
  "app.resumed",
  "bluetooth.disconnected",
  "bluetooth.value",
  "calls.on",
  "capture.state",
  "computer.sessions",
  "heart.rate",
  "library.changed",
  "library.transcribe",
  "live.action",
  "lock.pin",
  "lock.wake",
  "media.transcode",
  "messages.onSend",
  "page.message",
  "stores.event",
  "assistant.acting",
  "tasks.done",
  "terminal.data",
  "terminal.exit",
  "window.fullscreen",
  "workout.control",
  "workout.sample",
  "workout.state",
]);

/** The shape each mirrored value must have before it reaches a signal. @type {Record<string, (value: unknown) => boolean>} */
const CHECKS = {
  "lock.lines": (value) => isLines(value),
  "home.lines": (value) => isLines(value),
  "lock.music": (value) => value === null || isMusic(value),
  "home.music": (value) => value === null || isMusic(value),
  "lock.theme": (value) => typeof value === "object" && value !== null,
  "lock.workout": (value) => value === null || isWorkout(value),
  "home.workout": (value) => value === null || isWorkout(value),
  "lock.live": (value) => isLive(value),
  "home.live": (value) => isLive(value),
};

/**
 * A signal that checks each value on its way in, so a malformed value is dropped before it reaches
 * the app's own signal.
 * @param {import("@lightstart/rpc").MirrorSignal<unknown>} signal
 * @param {(value: unknown) => boolean} check
 * @returns {import("@lightstart/rpc").MirrorSignal<unknown>}
 */
const checked = (signal, check) => ({
  get value() {
    return signal.value;
  },
  set value(next) {
    if (check(next)) signal.value = next;
  },
  peek: () => signal.peek(),
  subscribe: (fn) => signal.subscribe(fn),
});

/** @type {WeakMap<object, { port: import("@lightstart/rpc").Port, carlos: Carlos }>} */
const connections = new WeakMap();
/** @type {{ port: import("@lightstart/rpc").Port } | null} */
let followed = null;

/**
 * Once carlOS's client is there, or null when it has not come after `waitMs` (a page opened on its
 * own, without the dev stand-in). The answer runs `@lightstart/rpc` on the client's port: its
 * `request` sends frames, its `ready` is `app.info`, and its `on` hears the relayed occurrences.
 * @param {number} [waitMs]
 * @returns {Promise<Carlos | null>}
 */
export const whenCarlos = (waitMs = 3000) => new Promise((resolve) => {
  const started = Date.now();
  const look = () => {
    const found = /** @type {{ carlos?: { port: import("@lightstart/rpc").Port } }} */ (/** @type {unknown} */ (globalThis)).carlos;
    if (found !== undefined) {
      const cached = connections.get(found);
      if (cached !== undefined) {
        followed = cached;
        resolve(cached.carlos);
        return;
      }
      const rpc = client(found.port);
      /** @type {Record<string, import("@lightstart/light/signals").Emitter<unknown>>} */
      const events = {};
      for (const name of RELAYED) events[name] = event();
      relay(found.port, events);
      /** @type {{ capabilities?: unknown } | null} */
      let info = null;
      const ready = rpc.request("app.info", []).then((value) => {
        if (value !== null && typeof value === "object") info = /** @type {{ capabilities?: unknown }} */ (value);
        return value;
      });
      /** @type {Carlos} */
      const carlos = {
        present: true,
        ready,
        can: (name) => info !== null && Array.isArray(info.capabilities) && info.capabilities.includes(name),
        request: (method, args, options) => rpc.request(method, args === undefined ? [] : args, options),
        on: (name, fn) => events[name]?.on(fn) ?? (() => {}),
        port: found.port,
      };
      const connection = { port: found.port, carlos };
      connections.set(found, connection);
      followed = connection;
      resolve(carlos);
    } else if (Date.now() - started > waitMs) resolve(null);
    else setTimeout(look, 20);
  };
  look();
});

/**
 * @param {unknown} value
 * @returns {value is Line[]}
 */
export const isLines = (value) => Array.isArray(value) && value.every((line) => typeof line === "object" && line !== null && typeof Reflect.get(line, "label") === "string");

/**
 * @param {unknown} value
 * @returns {value is Music}
 */
export const isMusic = (value) => typeof value === "object" && value !== null && typeof Reflect.get(value, "title") === "string" && typeof Reflect.get(value, "position") === "number";

/** @param {unknown} value @returns {value is Workout} */
export const isWorkout = (value) => typeof value === "object" && value !== null && typeof Reflect.get(value, "app") === "string" && typeof Reflect.get(value, "title") === "string" && Array.isArray(Reflect.get(value, "figures"));

/** @param {unknown} value @returns {value is LiveLine[]} */
export const isLive = (value) => Array.isArray(value) && value.every((line) => typeof line === "object" && line !== null && typeof Reflect.get(line, "app") === "string" && typeof Reflect.get(line, "label") === "string" && typeof Reflect.get(line, "text") === "string");

/**
 * Keeps `signal` on one of the values carlOS mirrors, through `mirror` with carlOS as the owner.
 * The value is checked for its shape before it reaches the signal: the lines' and the music's by
 * this package, any other by the app's own `check` (a home's apps, its info). Call it after
 * `whenCarlos` has answered. Answers the function that stops following, for the controller's `$own`.
 * @param {string} name
 * @param {import("@lightstart/rpc").MirrorSignal<any>} signal
 * @param {(value: unknown) => boolean} [check]
 * @returns {() => void}
 */
export const follow = (name, signal, check = CHECKS[name] ?? (() => true)) => {
  if (followed === null) throw new Error("@carlos/host: whenCarlos must answer before follow");
  const mirrored = mirror(followed.port, name, checked(signal, check), { owner: false });
  return () => mirrored.dispose();
};

export { lookThemeOf as lightThemeOf } from "@carlos/ui/theme/look.js";
