/**
 * @file The access shim installed in a controlled frame's main world, and the pure parts of the
 * page's frame permissions: the validation of what the page asks the backend to set, the mapping
 * to Chromium's permission names, and what the page may relay back from a frame. The shim only
 * asks; it decides nothing (docs/permissions.md, "How a frame's web permission reaches the broker").
 */
import { defineService, method, type Service } from "../host/service.ts";
import type { ChromiumApp } from "./app.ts";

/** The event a frame's shim sends to ask for permissions, and to report a use ended. */
export const ACCESS_EVENT = "carlos-access";
/** The event the shell answers an ask with: `{ id, allowed }` as JSON text. */
export const ACCESS_ANSWER_EVENT = "carlos-access-answer";

/** carlOS's permission ids a frame may ask the shell for. */
export type AccessPermission = "camera" | "microphone" | "location" | "clipboard-read";
/** The uses a frame reports as ended. */
export type AccessStop = "camera" | "microphone" | "location";

/** What a `carlos-access` event carries: an ask (`want`) or a use that ended (`stopped`). */
export type AccessDetail = { id: string; want: AccessPermission[] } | { id: string; stopped: AccessStop };

/** carlOS's frame permission names, and what Chromium calls each. */
const CDP_NAMES: Record<string, string> = {
  location: "geolocation",
  "clipboard-read": "clipboard-read",
  notifications: "notifications",
};

const WANTED: string[] = ["camera", "microphone", "location", "clipboard-read"];
const STOPPED: string[] = ["camera", "microphone", "location"];

/** A permission of a frame's origin to set over CDP, already mapped to Chromium's name. */
export interface FramePermission {
  origin: string;
  name: string;
  setting: "granted" | "denied";
}

/**
 * What the page may set for a frame: `origin` is a bare http(s) origin (no path), `permission` is
 * one of carlOS's `location`, `clipboard-read`, `notifications`, and `setting` granted or denied.
 * Null for anything else.
 */
export const parseFramePermission = (origin: unknown, permission: unknown, setting: unknown): FramePermission | null => {
  if (typeof origin !== "string" || !/^https?:\/\/[^/\s]+$/.test(origin)) return null;
  if (typeof permission !== "string") return null;
  const name = CDP_NAMES[permission];
  if (name === undefined) return null;
  if (setting !== "granted" && setting !== "denied") return null;
  return { origin, name, setting };
};

/** The JSON text a page-side relay may accept, or null: an ask or a stop report, nothing else. */
export const parseAccessDetail = (text: unknown): AccessDetail | null => {
  if (typeof text !== "string") return null;
  let value: unknown = null;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const id = record["id"];
  if (typeof id !== "string" || id.length < 1 || id.length > 64) return null;
  const want = record["want"];
  const stopped = record["stopped"];
  if (Array.isArray(want) && stopped === undefined) {
    const list: AccessPermission[] = [];
    for (const item of want) {
      if (typeof item !== "string" || !WANTED.includes(item) || list.includes(item as AccessPermission)) return null;
      list.push(item as AccessPermission);
    }
    if (list.length === 0) return null;
    return { id, want: list };
  }
  if (typeof stopped === "string" && want === undefined) {
    if (!STOPPED.includes(stopped)) return null;
    return { id, stopped: stopped as AccessStop };
  }
  return null;
};

/**
 * The script installed in a controlled frame at document start, before the site's own scripts. It
 * wraps the web APIs a frame uses for camera, microphone, location and clipboard reading, asks the
 * shell over DOM events before calling the real one, and reports the end of a use. Refusals fail
 * the way Chromium's do; a malformed or missing answer (within `timeoutMs`) is a refusal. It never
 * throws for a reason of its own.
 */
export const accessShim = (timeoutMs = 120000): string => `(() => {
  if (window.__carlosAccessInstalled) return;
  window.__carlosAccessInstalled = true;
  const ASK = ${JSON.stringify(ACCESS_EVENT)};
  const ANSWER = ${JSON.stringify(ACCESS_ANSWER_EVENT)};
  const timeoutMs = ${JSON.stringify(timeoutMs)};
  const randomId = () => {
    try {
      if (typeof crypto !== "undefined" && crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    } catch (error) {
      // No crypto.randomUUID: fall through to Math.random.
    }
    return "c" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  };
  const ask = (want) => new Promise((resolve) => {
    const id = randomId();
    let done = false;
    let timer = null;
    const finish = (allowed) => {
      if (done) return;
      done = true;
      try { window.removeEventListener(ANSWER, onAnswer); } catch (error) {}
      if (timer !== null) clearTimeout(timer);
      resolve(allowed === true);
    };
    const onAnswer = (event) => {
      let detail = null;
      try { detail = typeof event.detail === "string" ? JSON.parse(event.detail) : null; } catch (error) { detail = null; }
      if (detail === null || typeof detail !== "object" || Array.isArray(detail) || detail.id !== id) return;
      finish(detail.allowed === true);
    };
    try { window.addEventListener(ANSWER, onAnswer); } catch (error) { finish(false); return; }
    timer = setTimeout(() => finish(false), timeoutMs);
    try {
      window.dispatchEvent(new CustomEvent(ASK, { detail: JSON.stringify({ id, want }) }));
    } catch (error) {
      finish(false);
    }
  });
  const report = (stopped) => {
    try {
      window.dispatchEvent(new CustomEvent(ASK, { detail: JSON.stringify({ id: randomId(), stopped }) }));
    } catch (error) {
      // The page is gone; a report has nowhere to go.
    }
  };
  const notAllowed = () => new DOMException("Permission denied", "NotAllowedError");
  const deniedPosition = () => ({ code: 1, message: "User denied Geolocation", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });

  const live = { camera: 0, microphone: 0 };
  const ended = new WeakSet();
  const trackEnded = (kind, track) => {
    if (ended.has(track)) return;
    ended.add(track);
    live[kind] = Math.max(0, live[kind] - 1);
    if (live[kind] === 0) report(kind);
  };
  const trackStream = (stream, kinds) => {
    let tracks = [];
    try { tracks = typeof stream.getTracks === "function" ? stream.getTracks() : []; } catch (error) { tracks = []; }
    for (const track of tracks) {
      const kind = track.kind === "video" ? "camera" : track.kind === "audio" ? "microphone" : "";
      if (kind === "" || !kinds.includes(kind)) continue;
      live[kind] += 1;
      try {
        const stop = track.stop;
        track.stop = function () {
          try { stop.call(this); } finally { trackEnded(kind, track); }
        };
      } catch (error) {}
      try { track.addEventListener("ended", () => trackEnded(kind, track)); } catch (error) {}
    }
  };

  try {
    const media = navigator.mediaDevices;
    if (media && typeof media.getUserMedia === "function") {
      const original = media.getUserMedia.bind(media);
      const request = (constraints) => {
        const want = [];
        try {
          if (constraints && constraints.video) want.push("camera");
          if (constraints && constraints.audio) want.push("microphone");
        } catch (error) {}
        if (want.length === 0) return original(constraints);
        return ask(want).then(
          (allowed) => {
            if (!allowed) throw notAllowed();
            return original(constraints).then((stream) => { trackStream(stream, want); return stream; });
          },
          (error) => { throw error instanceof Error ? error : notAllowed(); },
        );
      };
      media.getUserMedia = request;
      const legacy = (constraints, success, failure) => {
        request(constraints).then(
          (stream) => { try { if (typeof success === "function") success(stream); } catch (error) {} },
          (error) => { try { if (typeof failure === "function") failure(error); } catch (ignored) {} },
        );
      };
      if (typeof navigator.getUserMedia === "function") navigator.getUserMedia = legacy;
      if (typeof navigator.webkitGetUserMedia === "function") navigator.webkitGetUserMedia = legacy;
    }
  } catch (error) {}

  try {
    const geo = navigator.geolocation;
    if (geo && typeof geo.getCurrentPosition === "function") {
      const getOriginal = geo.getCurrentPosition.bind(geo);
      const watchOriginal = typeof geo.watchPosition === "function" ? geo.watchPosition.bind(geo) : null;
      const clearOriginal = typeof geo.clearWatch === "function" ? geo.clearWatch.bind(geo) : null;
      let watchSerial = 0;
      let watching = 0;
      const watches = new Map();
      geo.getCurrentPosition = function (success, failure, options) {
        ask(["location"]).then((allowed) => {
          if (!allowed) {
            try { if (typeof failure === "function") failure(deniedPosition()); } catch (error) {}
            return;
          }
          let answered = false;
          const done = (call, value) => {
            if (answered) return;
            answered = true;
            try { if (typeof call === "function") call(value); } catch (error) {}
            report("location");
          };
          try {
            getOriginal((position) => done(success, position), (error) => done(failure, error), options);
          } catch (error) {
            done(failure, error);
          }
        });
      };
      if (watchOriginal !== null) geo.watchPosition = function (success, failure, options) {
        const id = ++watchSerial;
        const entry = { real: null, active: true, started: false };
        watches.set(id, entry);
        ask(["location"]).then((allowed) => {
          if (!entry.active) return;
          if (!allowed) {
            entry.active = false;
            watches.delete(id);
            try { if (typeof failure === "function") failure(deniedPosition()); } catch (error) {}
            return;
          }
          try {
            entry.real = watchOriginal(
              (position) => { if (entry.active) { try { if (typeof success === "function") success(position); } catch (error) {} } },
              (error) => { if (entry.active) { try { if (typeof failure === "function") failure(error); } catch (ignored) {} } },
              options,
            );
            entry.started = true;
            watching += 1;
          } catch (error) {
            entry.active = false;
            watches.delete(id);
            try { if (typeof failure === "function") failure(error); } catch (ignored) {}
          }
        });
        return id;
      };
      if (clearOriginal !== null) geo.clearWatch = function (id) {
        const entry = watches.get(id);
        if (entry === undefined) {
          try { return clearOriginal(id); } catch (error) { return undefined; }
        }
        entry.active = false;
        watches.delete(id);
        if (entry.real !== null) {
          try { clearOriginal(entry.real); } catch (error) {}
        }
        if (entry.started) {
          watching = Math.max(0, watching - 1);
          if (watching === 0) report("location");
        }
        return undefined;
      };
    }
  } catch (error) {}

  try {
    const clipboard = navigator.clipboard;
    if (clipboard) {
      for (const name of ["readText", "read"]) {
        if (typeof clipboard[name] !== "function") continue;
        const original = clipboard[name].bind(clipboard);
        clipboard[name] = function () {
          const args = arguments;
          return ask(["clipboard-read"]).then((allowed) => {
            if (!allowed) throw notAllowed();
            return original.apply(clipboard, args);
          });
        };
      }
    }
  } catch (error) {}
})();`;

/**
 * The page's `framePermission`: set a frame origin's web permission over CDP. The decision is the
 * page's; this only tells Chromium (docs/permissions.md).
 */
export const accessService = (app: ChromiumApp): Service =>
  defineService({
    name: "access",
    methods: [
      method("framePermission", ["string", "string", "string"], (args) => app.framePermission(args.str(0), args.str(1), args.str(2))),
    ],
    events: [],
  });
