/**
 * @file A stand-in for carlOS, for working on a look outside the shell: `installDevCarlos` puts a
 * fake `window.carlos` on the page only when it is opened on its own (top level, nothing injected),
 * and serves the shell's `@lightstart/rpc` table on its port. It answers the same method names and
 * mirrors the same values as the shell, with made-up values; each answer is a function of the
 * request's arguments, and `emit` changes a mirrored value or sends a relayed occurrence the way
 * carlOS would (`__dev.emit(name, value)` in the console does the same). `app.info` also carries
 * the window's id (`window`) and whether it is being started again after sleep (`resumed`), read
 * once from `window.__carlosDev = { window, resumed }` when the stand-in installs.
 */

import { event } from "@lightstart/light/signals";
import { client, mirror, relay, serve } from "@lightstart/rpc";
import { themeOf } from "@carlos/ui/theme/theme.js";

/** @typedef {{ kind: string, label: string, text: string, detail: string }} Line */
/** @typedef {{ id: string, name: string, ground: string, ink: string, inkDim: string, accent: string, font: string, fontUrl: string }} Theme */
/** @typedef {{ title: string, artist: string, playing: boolean, position: number, duration: number, at: number }} Music */

const METHODS = [
  "app.info",
  "system.battery",
  "system.network",
  "notify",
  "lock.info",
  "lock.lines",
  "lock.glance",
  "lock.unlock",
  "lock.opened",
  "lock.shown",
  "lock.music",
  "lock.music.toggle",
  "lock.music.next",
  "lock.music.previous",
  "home.info",
  "home.lines",
  "home.apps",
  "home.music",
  "home.music.toggle",
  "home.music.next",
  "home.music.previous",
  "home.open",
  "home.search",
  "home.shown",
  "window.setTitle",
  "games.save",
  "games.load",
  "games.progress",
  "games.progressRead",
  "tile.set",
  "system.vibrate",
];

const LOCK_MIRRORS = ["lock.lines", "lock.music", "lock.glance", "lock.theme"];
const HOME_MIRRORS = ["home.info", "home.lines", "home.apps", "home.music"];

/** The mirror a music or info command updates. @type {Record<string, string>} */
const COMMAND_MIRROR = {
  "lock.music.toggle": "lock.music",
  "lock.music.next": "lock.music",
  "lock.music.previous": "lock.music",
  "home.music.toggle": "home.music",
  "home.music.next": "home.music",
  "home.music.previous": "home.music",
};

/**
 * The stand-in's reading of its own window, as carlOS would mirror it.
 * @returns {{ mode: "phone" | "desktop", size: "compact" | "medium" | "expanded", width: number, height: number, input: { touch: boolean, keyboard: boolean, pointer: boolean } }}
 */
const windowValue = () => {
  const width = typeof globalThis.innerWidth === "number" ? globalThis.innerWidth : 0;
  const height = typeof globalThis.innerHeight === "number" ? globalThis.innerHeight : 0;
  const touch = typeof globalThis.matchMedia === "function" ? globalThis.matchMedia("(pointer: coarse)").matches : false;
  const mode = width < 600 ? "phone" : "desktop";
  const size = width < 600 ? "compact" : width < 1200 ? "medium" : "expanded";
  return { mode, size, width, height, input: { touch, keyboard: !touch, pointer: !touch } };
};

const THEME = { id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8", inkDim: "#e3dcd4", accent: "#f3ead8", font: "Selawik, sans-serif", fontUrl: "" };
const SYSTEM_THEME = themeOf("night");
const GLANCE = {
  person: { name: "Jane Doe", picture: null },
  today: { done: 3, total: 7, next: { title: "Book the flat", time: "16:00", project: { name: "Lisbon trip", color: "#c8553d" } } },
  projects: [
    { name: "carlOS", color: "#5b4ee8", open: 4, next: "Tasks: the app and Today" },
    { name: "Lisbon trip", color: "#c8553d", open: 5, next: "Book the flat" },
  ],
  hub: { total: 4, apps: [] },
  weather: { temp: 28, icon: "sun", place: "Rio de Janeiro" },
  wallpaper: "/.carlos/wallpapers/dunes-mist.jpg",
};
const LINES = [
  { kind: "messages", label: "Messages", text: "Ana, João", detail: "3 new" },
  { kind: "next", label: "Next", text: "Book the flat", detail: "14:00" },
  { kind: "weather", label: "Weather", text: "27° clear", detail: "Rio" },
  { kind: "playing", label: "Playing", text: "Águas de Março", detail: "Elis & Tom" },
];
const APPS = {
  pinned: [
    { id: "browser", name: "Browser", live: "", mark: { image: "", glyph: "/.carlos/icons/os-app-browser.svg", text: "", color: "#0050ef", ink: false } },
    { id: "files", name: "Files", live: "", mark: { image: "", glyph: "/.carlos/icons/os-app-files.svg", text: "", color: "#f0a30a", ink: false } },
    { id: "notes", name: "Notes", live: "", mark: { image: "", glyph: "/.carlos/icons/os-app-notes.svg", text: "", color: "#6a00ff", ink: false } },
  ],
  others: [
    { id: "camera", name: "Camera", live: "", mark: { image: "", glyph: "/.carlos/icons/os-app-camera.svg", text: "", color: "#fa6800", ink: false } },
    { id: "messages", name: "Messages", live: "6 new", mark: { image: "", glyph: "/.carlos/icons/os-app-messages.svg", text: "", color: "#00aba9", ink: false } },
  ],
  dock: [
    { id: "phone", name: "Phone", live: "1 missed", mark: { image: "", glyph: "/.carlos/icons/os-phone.svg", text: "", color: "#60a917", ink: false } },
    { id: "browser", name: "Browser", live: "", mark: { image: "", glyph: "/.carlos/icons/os-globe.svg", text: "", color: "#0050ef", ink: false } },
  ],
};
const BATTERY = { present: true, level: 76, charging: "no" };

/**
 * @param {unknown} initial
 * @returns {import("@lightstart/rpc").MirrorSignal<unknown>}
 */
const signalOf = (initial) => {
  let current = initial;
  /** @type {Set<(value: unknown) => void>} */
  const subscribers = new Set();
  return {
    get value() {
      return current;
    },
    set value(next) {
      if (Object.is(current, next)) return;
      current = next;
      for (const fn of [...subscribers]) fn(current);
    },
    peek: () => current,
    subscribe: (fn) => {
      subscribers.add(fn);
      fn(current);
      return () => subscribers.delete(fn);
    },
  };
};

/**
 * @param {string} id
 * @returns {"lockscreen" | "home" | "light"}
 */
const kindOf = (id) => (id.startsWith("lock") ? "lockscreen" : id.startsWith("home") ? "home" : "light");

/**
 * Puts the stand-in on the page, serving carlOS's table on `window.carlos.port`.
 * @param {{
 *   id: string,
 *   name: string,
 *   kind?: "lockscreen" | "home" | "light",
 *   answers?: Record<string, (...args: unknown[]) => unknown>,
 * }} options
 * @returns {{ emit: (name: string, value: unknown) => void, close: () => void } | null} the stand-in, or null inside carlOS
 */
export const installDevCarlos = ({ id, name, kind = kindOf(id), answers = {} }) => {
  const host = /** @type {{ carlos?: unknown, __carlosDev?: unknown }} */ (/** @type {unknown} */ (globalThis));
  if (host.carlos !== undefined || globalThis.top !== globalThis.self) return null;
  const asked = typeof host.__carlosDev === "object" && host.__carlosDev !== null ? host.__carlosDev : {};
  const dev = /** @type {{ window?: unknown, resumed?: unknown }} */ (asked);
  const gameKey = "carlos:game:" + id + ":save";
  const gameProgressKey = "carlos:game:" + id + ":progress";
  const memory = new Map();
  /** @param {string} key @returns {string | null} */
  const readStore = (key) => {
    try {
      const value = globalThis.localStorage?.getItem(key);
      if (value !== undefined) return value;
    } catch {}
    return memory.get(key) ?? null;
  };
  /** @param {string} key @param {string} value */
  const writeStore = (key, value) => {
    try {
      if (globalThis.localStorage !== undefined) {
        globalThis.localStorage.setItem(key, value);
        return;
      }
    } catch {}
    memory.set(key, value);
  };
  const info = {
    id,
    name,
    version: "dev",
    capabilities: [],
    window: typeof dev.window === "string" ? dev.window : "dev-window",
    resumed: dev.resumed === true,
  };
  const theme = { ...THEME };
  const options = { layout: "lines", marks: "square" };
  const insets = { top: 44, bottom: 62 };
  const person = { name: "Alan" };
  const privacy = { messages: "names", task: "title", weather: true, music: true };
  const lines = /** @type {Line[]} */ (LINES.map((line) => ({ ...line })));
  const glance = /** @type {Record<string, unknown>} */ (JSON.parse(JSON.stringify(GLANCE)));
  const apps = /** @type {Record<string, unknown>} */ (JSON.parse(JSON.stringify(APPS)));
  const battery = { ...BATTERY };
  const network = { online: true, wifi: true, cell: true };
  const music = /** @type {Music} */ ({ title: "Águas de Março", artist: "Elis & Tom", playing: true, position: 84, duration: 245, at: Date.now() });
  /** @type {Music | null} */
  let playing = music;
  /** @param {number} now */
  const playedTo = (now) => (music.playing ? music.position + (now - music.at) / 1000 : music.position);
  const musicNow = () => (playing === null ? null : { ...music });
  const infoNow = () => ({ theme: { ...theme }, options: { ...options }, insets: { ...insets }, person: { ...person }, now: Date.now() });

  /** @type {Record<string, (...args: unknown[]) => unknown>} */
  const defaults = {
    "app.info": () => ({ ...info }),
    "system.battery": () => ({ ...battery }),
    "system.network": () => ({ ...network }),
    "notify": () => null,
    "lock.info": () => ({ theme: { ...theme }, privacy: { ...privacy }, pinRequired: false, now: Date.now() }),
    "lock.lines": () => lines,
    "lock.glance": () => glance,
    "lock.unlock": () => "open",
    "lock.opened": () => null,
    "lock.shown": () => null,
    "lock.music": () => musicNow(),
    "lock.music.toggle": () => {
      const now = Date.now();
      Object.assign(music, { position: playedTo(now), at: now, playing: !music.playing });
      return musicNow();
    },
    "lock.music.next": () => musicNow(),
    "lock.music.previous": () => musicNow(),
    "home.info": () => infoNow(),
    "home.lines": () => lines,
    "home.apps": () => apps,
    "home.music": () => musicNow(),
    "home.music.toggle": () => {
      const now = Date.now();
      Object.assign(music, { position: playedTo(now), at: now, playing: !music.playing });
      return musicNow();
    },
    "home.music.next": () => musicNow(),
    "home.music.previous": () => musicNow(),
    "home.open": () => null,
    "home.search": () => null,
    "home.shown": () => null,
    "window.setTitle": (/** @type {unknown} */ title) => {
      if (typeof document !== "undefined") document.title = String(title);
      return null;
    },
    "games.save": (/** @type {unknown} */ data) => {
      writeStore(gameKey, JSON.stringify(data));
      return true;
    },
    "games.load": () => {
      const text = readStore(gameKey);
      if (text === null) return null;
      try {
        return { data: JSON.parse(text), intact: true };
      } catch {
        return null;
      }
    },
    "games.progress": (/** @type {unknown} */ progress) => {
      writeStore(gameProgressKey, JSON.stringify(progress));
      return true;
    },
    "games.progressRead": () => {
      const text = readStore(gameProgressKey);
      if (text === null) return null;
      try {
        return { progress: JSON.parse(text), intact: true };
      } catch {
        return null;
      }
    },
    "tile.set": () => true,
    "system.vibrate": (/** @type {unknown} */ effect) => {
      const durations = /** @type {Record<string, number>} */ ({ tap: 10, drop: 30, win: 80 });
      const navigatorValue = /** @type {{ vibrate?: (pattern: number) => unknown }} */ (/** @type {unknown} */ (globalThis.navigator));
      if (typeof navigatorValue?.vibrate === "function") navigatorValue.vibrate(durations[String(effect)] ?? 10);
      return true;
    },
  };

  const names = kind === "home" ? HOME_MIRRORS : kind === "lockscreen" ? LOCK_MIRRORS : ["system.battery", "system.theme", "system.window"];
  const values = /** @type {Record<string, import("@lightstart/rpc").MirrorSignal<unknown>>} */ ({});
  const initial = /** @type {Record<string, unknown>} */ ({
    "lock.theme": theme,
    "lock.lines": lines,
    "lock.music": musicNow(),
    "lock.glance": glance,
    "home.info": infoNow(),
    "home.lines": lines,
    "home.apps": apps,
    "home.music": musicNow(),
    "system.battery": battery,
    "system.theme": SYSTEM_THEME,
    "system.window": windowValue(),
  });
  for (const mirrorName of names) {
    const answer = answers[mirrorName];
    values[mirrorName] = signalOf(answer === undefined ? initial[mirrorName] : answer());
  }

  /** @type {Record<string, (...args: unknown[]) => unknown>} */
  const handlers = {};
  for (const method of METHODS) {
    const answer = answers[method] ?? defaults[method];
    handlers[method] = (...args) => {
      console.info("carlos (dev):", method);
      const value = answer === undefined ? null : answer(...args);
      const signal = values[COMMAND_MIRROR[method] ?? method];
      if (signal !== undefined) signal.value = value;
      return value;
    };
  }

  /** @type {Record<string, import("@lightstart/light/signals").Emitter<unknown>>} */
  const events = { "lock.pin": event(), "lock.wake": event(), "app.paused": event(), "app.resumed": event() };
  const channel = new MessageChannel();
  const served = channel.port1;
  const page = channel.port2;
  /** @type {Array<{ dispose: () => void }>} */
  const stops = [serve(served, handlers)];
  for (const mirrorName of names) {
    const signal = values[mirrorName];
    if (signal !== undefined) stops.push(mirror(served, mirrorName, signal, { owner: true }));
  }
  if (typeof globalThis.addEventListener === "function") {
    const update = () => {
      const value = values["system.window"];
      if (value !== undefined) value.value = windowValue();
    };
    globalThis.addEventListener("resize", update);
    stops.push({ dispose: () => globalThis.removeEventListener("resize", update) });
  }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    const visibility = () => events[document.visibilityState === "hidden" ? "app.paused" : "app.resumed"].emit(null);
    document.addEventListener("visibilitychange", visibility);
    stops.push({ dispose: () => document.removeEventListener("visibilitychange", visibility) });
  }
  stops.push(relay(served, events));

  const rpc = client(page, { idPrefix: "dev:" });
  const ready = rpc.request("app.info", []);
  host.carlos = {
    present: true,
    ready,
    can: () => true,
    request: (/** @type {string} */ method, /** @type {unknown[]} */ args) => rpc.request(method, args === undefined ? [] : args),
    on: (/** @type {string} */ event, /** @type {(value: unknown) => void} */ fn) => events[event]?.on(fn) ?? (() => {}),
    port: page,
  };

  /** @param {string} event @param {unknown} value */
  const emit = (event, value) => {
    const signal = values[event];
    if (signal !== undefined) signal.value = value;
    else events[event]?.emit(value);
    if (event === "lock.theme") Object.assign(theme, value);
  };
  const close = () => {
    for (const stop of stops) {
      try {
        stop.dispose();
      } catch {}
    }
    rpc.close();
    if (typeof served.close === "function") served.close();
    if (typeof page.close === "function") page.close();
    if (Reflect.get(globalThis, "carlos") === host.carlos) Reflect.deleteProperty(globalThis, "carlos");
  };
  Reflect.set(globalThis, "__dev", { emit });
  return { emit, close };
};
