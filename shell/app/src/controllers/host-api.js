/**
 * @file The live half of the host API: each open Light app's frame has a token from
 * `lib/host-api.js`, a Port over its transport that accepts only that token's frames, and one
 * `@lightstart/rpc` table of the host's methods. A session follows the values it says hello for
 * (mirrors owned here) and hears the lock's occurrences (relayed events).
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { effect, event, signal } from "@lightstart/light/signals";
import { modelChanged } from "@lightstart/light/model/events";
import { worker } from "@lightstart/app/web/worker";
import { mirror, relay, serve } from "@lightstart/rpc";
import { backend } from "../lib/backend/index.js";
import {
  API_LEVEL,
  CAPABILITIES,
  apiOf,
  argumentError,
  capabilityOf,
  messageCode,
  newToken,
  pickRows,
  readCallPlace,
  readCallReport,
  readCallsForget,
  readChannelFrame,
  readCompose,
  readDial,
  readGameProgress,
  readGameSave,
  readMessageDeliver,
  readMessagesDraft,
  readMessagesMarkRead,
  readMessagesRemove,
  readMessagesSend,
  readNotify,
  readPeopleAddAccount,
  readPeopleCreate,
  readPeopleExport,
  readPeopleFavorite,
  readPeopleImport,
  readPeopleLink,
  readPeopleRemove,
  readPeopleRemoveAccount,
  readPeopleSave,
  readPeopleSetMe,
  readPeopleSyncAccount,
  readPeopleUnlink,
  readPeopleUpdate,
  readPick,
  readRpcFrame,
  readTile,
  refusal,
} from "../lib/host-api.js";
import { servesApi } from "../lib/components.js";
import { capabilityRefusal, eventAllowed, planOf, usesModels } from "../lib/host-rows.js";
import { hostScripts } from "../lib/host-scripts.js";
import { sizeIn } from "../lib/size.js";
import { backgroundFile } from "../lib/appearance.js";
import { appById } from "../lib/apps.js";
import { systemThemeOf } from "../lib/theme.js";
import { homeApps, homeLive } from "../lib/home-apps.js";
import { windowId } from "../lib/installed.js";
import { lockGlance } from "../lib/lock-glance.js";
import { lockLines } from "../lib/lock-lines.js";
import { lockMusic, musicChanged, expectedPosition, SEEK_SLACK } from "../lib/lock-music.js";
import { act } from "../lib/actions.js";
import personModel from "../models/person.js";
import recordModel from "../models/record.js";
import appearance from "./appearance.js";
import { compose, confirmDial, pickPeople } from "./people-sheets.js";
import system from "./system.js";
import apps from "./apps.js";
import boot, { CAP_MS } from "./boot.js";
import device from "./device.js";
import homeLook from "./home-look.js";
import keyboard from "./keyboard.js";
import keyboardLook from "./keyboard-look.js";
import hostFiles from "./host-files.js";
import hostMedia from "./host-media.js";
import hostTerminal from "./host-terminal.js";
import hub from "./hub.js";
import lock from "./lock.js";
import language from "./language.js";
import lockLook from "./lock-look.js";
import look from "./look.js";
import player from "./player.js";
import notifications from "./notifications.js";
import permissions from "./permissions.js";
import person from "./person.js";
import preferences from "./preferences.js";
import power from "./power.js";
import start from "./start.js";
import tasks from "./tasks.js";
import weather from "./weather.js";
import windows from "./windows.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */
/** @import { Emitter, Signal } from "@lightstart/light/signals" */
/** @import { LockMusic } from "../lib/lock-music.js" */
/** @import { Port } from "@lightstart/rpc" */

/**
 * @typedef {{
 *   record: Installed,
 *   frame: FrameElement,
 *   token: string,
 *   port: Port,
 *   deliver: (frame: Record<string, unknown>) => void,
 *   resumed: boolean,
 *   preview: boolean,
 *   stops: Array<{ dispose: () => void }>,
 *   events: { pin?: Emitter<unknown>, wake?: Emitter<unknown>, paused?: Emitter<unknown>, resumed?: Emitter<unknown>, calls?: Emitter<unknown>, messages?: Emitter<unknown> } | null,
 *   rows: Emitter<unknown> | null,
 * }} HostSession
 */

const LOCK_MIRRORS = ["lock.lines", "lock.music", "lock.glance", "lock.theme"];
const HOME_MIRRORS = ["home.info", "home.lines", "home.apps", "home.music"];
const KEYBOARD_MIRRORS = ["keyboard.info", "keyboard.field"];
/** A keyboard's keys go unlogged: a line a keystroke would be noise, and a record of the person's typing. */
const UNLOGGED = new Set(["keyboard.type", "keyboard.key"]);
/** The methods a preview frame may not call, even when it holds the permission. */
const PREVIEW_REFUSED = new Set(["games.save", "games.progress", "tile.set", "system.vibrate", "notify"]);

/**
 * Whether an app must be told `media.now` again: another track, play or pause, a seek, shuffle or
 * repeat, a queue change, or the cover arriving; never the clock's own drift. `position` and `at`
 * are counted by the app.
 * @param {Record<string, unknown> | null} sent
 * @param {Record<string, unknown> | null} next
 * @returns {boolean}
 */
const mediaChanged = (sent, next) => {
  if (sent === null || next === null) return sent !== next;
  if (
    sent.trackId !== next.trackId ||
    sent.playing !== next.playing ||
    sent.shuffle !== next.shuffle ||
    sent.repeat !== next.repeat ||
    sent.index !== next.index ||
    sent.duration !== next.duration ||
    sent.cover !== next.cover
  )
    return true;
  const sentQueue = Array.isArray(sent.queue) ? sent.queue : [];
  const nextQueue = Array.isArray(next.queue) ? next.queue : [];
  if (sentQueue.length !== nextQueue.length || sentQueue.some((id, at) => id !== nextQueue[at])) return true;
  const position = Number(next.position) || 0;
  const at = Number(next.at) || 0;
  const playing = next.playing === true;
  return Math.abs(expectedPosition({ title: "", artist: "", playing, position: Number(sent.position) || 0, duration: Number(sent.duration) || 0, at: Number(sent.at) || 0 }, at) - position) > SEEK_SLACK;
};

class HostApi extends Controller {
  /** The heights a home keeps clear at the top and the bottom: the status bar's and the navigation bar's, which float over it (carlos-root reads them from the page). @type {Signal<{ top: number, bottom: number }>} */
  insets = signal({ top: 44, bottom: 62 });
  /** The persons and records `people.rows` serves, kept live for the apps that read them. */
  personRows = liveRows(this, personModel, () => ({}));
  recordRows = liveRows(this, recordModel, () => ({}));
  /** @type {Map<string, HostSession>} */
  _sessions = new Map();
  /** The values a session may follow, owned here; a session is told one when it says hello. @type {Record<string, Signal<unknown>>} */
  _values = {
    "lock.lines": signal(/** @type {unknown} */ (null)),
    "lock.music": signal(/** @type {unknown} */ (null)),
    "lock.glance": signal(/** @type {unknown} */ (null)),
    "lock.theme": signal(/** @type {unknown} */ (null)),
    "home.info": signal(/** @type {unknown} */ (null)),
    "home.lines": signal(/** @type {unknown} */ (null)),
    "home.apps": signal(/** @type {unknown} */ (null)),
    "home.music": signal(/** @type {unknown} */ (null)),
    "keyboard.info": signal(/** @type {unknown} */ (null)),
    "keyboard.field": signal(/** @type {unknown} */ (null)),
    "system.battery": signal(/** @type {unknown} */ (null)),
    "system.theme": signal(/** @type {unknown} */ (null)),
    "media.now": signal(/** @type {unknown} */ (null)),
  };

  constructor() {
    super("host-api");
  }

  connected() {
    /**
     * Keeps one of the host's values in a signal, so every session following it hears the change.
     * `changed` decides when two reads are the same value (music sends only a seek, a song or a
     * play state).
     * @param {string} name
     * @param {() => unknown} read
     * @param {(last: unknown, next: unknown) => boolean} [changed]
     */
    const watch = (name, read, changed) => {
      /** @type {unknown} */
      let last;
      let started = false;
      const value = this._values[name];
      if (value === undefined) return;
      const changes = effect(() => {
        const now = read();
        if (!started) {
          started = true;
          last = now;
          value.value = now;
          return;
        }
        const differs = changed === undefined ? JSON.stringify(last) !== JSON.stringify(now) : changed(last, now);
        if (!differs) return;
        last = now;
        value.value = now;
      });
      this.$own(() => changes.dispose());
    };
    watch("lock.lines", () => this._linesValue());
    watch("lock.music", () => this._musicValue(), (last, next) => musicChanged(/** @type {LockMusic | null} */ (last), /** @type {LockMusic | null} */ (next)));
    watch("lock.glance", () => this._glanceValue());
    watch("lock.theme", () => look.packageTheme.value);
    watch("home.info", () => ({ ...this._homeInfoValue(), now: 0 }));
    watch("home.lines", () => this._homeLinesValue());
    watch("home.apps", () => this._homeAppsValue());
    watch("home.music", () => this._homeMusicValue(), (last, next) => musicChanged(/** @type {LockMusic | null} */ (last), /** @type {LockMusic | null} */ (next)));
    watch("keyboard.info", () => this._keyboardInfoValue());
    watch("keyboard.field", () => keyboard.fieldState.value);
    watch("system.battery", () => device.now("battery"));
    watch("system.theme", () => systemThemeOf(look.theme.value));
    watch("media.now", () => this._mediaNowValue(), (last, next) => mediaChanged(/** @type {Record<string, unknown> | null} */ (last), /** @type {Record<string, unknown> | null} */ (next)));

    const callRequests = backend().on("callProvider", (value) => this._providerRequest(value, "calls"));
    const messageRequests = backend().on("messageProvider", (value) => this._providerRequest(value, "messages"));
    this.$own(callRequests);
    this.$own(messageRequests);

    const rowChanges = modelChanged.on((change) => {
      for (const session of this._sessions.values()) {
        if (session.rows === null) continue;
        const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
        if (eventAllowed(change.model, granted)) session.rows.emit(change);
      }
    });
    this.$own(() => rowChanges());

    const pinChanges = effect(() => {
      const value = lock.pinEvent.value;
      if (value === null) return;
      for (const session of this._lockSessions()) session.events?.pin?.emit(value);
    });
    this.$own(() => pinChanges.dispose());

    let screenLast = power.screenOn.value;
    const wakeChanges = effect(() => {
      const on = power.screenOn.value;
      if (on && !screenLast) for (const session of this._lockSessions()) session.events?.wake?.emit(null);
      screenLast = on;
    });
    this.$own(() => wakeChanges.dispose());
    return null;
  }

  /**
   * Starts a frame's channel: a new token, its content script, and a Port over its transport. A
   * controlled frame answers through `executeScript`; a browser tab's iframe gives its own send,
   * which dispatches the frame in the page directly.
   * @param {Installed} record
   * @param {FrameElement} frame
   * @param {string} origin
   * @param {(frame: unknown) => void} [send]
   * @param {boolean} [resumed] the frame started by waking an asleep window
   * @param {boolean} [preview] the frame plays a game's preview: it changes nothing
   * @returns {{ token: string, scripts: unknown[] }}
   */
  open(record, frame, origin, send, resumed = false, preview = false) {
    const token = newToken();
    const post = send ?? ((message) => {
      if (typeof frame.executeScript !== "function") return;
      try {
        Promise.resolve(frame.executeScript({ code: messageCode(message) })).catch(() => {});
      } catch {}
    });
    /** @type {Set<(event: { data: unknown }) => void>} */
    const listeners = new Set();
    /** @type {Port} */
    const port = {
      postMessage: (message) => {
        try {
          post(message);
        } catch {}
      },
      addEventListener: (type, listener) => {
        if (type === "message") listeners.add(listener);
      },
      removeEventListener: (type, listener) => {
        if (type === "message") listeners.delete(listener);
      },
    };
    /** @type {HostSession} */
    const session = {
      record,
      frame,
      token,
      port,
      deliver: (message) => {
        for (const listener of [...listeners]) try {
          listener({ data: message });
        } catch {}
      },
      resumed,
      preview,
      stops: [],
      events: null,
      rows: null,
    };
    session.stops.push(serve(port, this._handlers(session)));
    if (usesModels(record.uses)) {
      session.rows = event();
      session.stops.push(relay(port, { "stores.event": session.rows }));
    }
    const names = record.kind === "lockscreen" ? LOCK_MIRRORS : record.kind === "home" ? HOME_MIRRORS : record.kind === "keyboard" ? KEYBOARD_MIRRORS : this._appMirrors(record);
    for (const name of names) {
      const value = this._values[name];
      if (value !== undefined) session.stops.push(mirror(port, name, value, { owner: true }));
    }
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 3) {
      const value = signal(this._windowValue(record));
      const changes = effect(() => {
        const now = this._windowValue(record);
        if (JSON.stringify(now) !== JSON.stringify(value.peek())) value.value = now;
      });
      session.stops.push({ dispose: () => changes.dispose() });
      session.stops.push(mirror(port, "system.window", value, { owner: true }));
      const paused = /** @type {Emitter<unknown>} */ (event());
      const resumed = /** @type {Emitter<unknown>} */ (event());
      session.events = { paused, resumed };
      session.stops.push(relay(port, { "app.paused": paused, "app.resumed": resumed }));
      let visible = this._visible(record);
      const visibility = effect(() => {
        const now = this._visible(record);
        if (now === visible) return;
        visible = now;
        (now ? resumed : paused).emit(null);
      });
      session.stops.push({ dispose: () => visibility.dispose() });
    }
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 4) {
      const calls = /** @type {Emitter<unknown>} */ (event());
      const messages = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), calls, messages };
      session.stops.push(relay(port, { "calls.on": calls, "messages.onSend": messages }));
    }
    if (record.kind === "lockscreen") {
      const pin = /** @type {Emitter<unknown>} */ (event());
      const wake = /** @type {Emitter<unknown>} */ (event());
      session.events = { pin, wake };
      session.stops.push(relay(port, { "lock.pin": pin, "lock.wake": wake }));
    }
    if (record.system === true && record.uses.includes("terminal")) {
      const events = hostTerminal.eventsOf(record.id);
      session.stops.push(relay(port, { "terminal.data": events.data, "terminal.exit": events.exit }));
    }
    this._sessions.set(record.id, session);
    return { token, scripts: hostScripts(origin, token) };
  }

  /** Drops a frame's Port and its subscriptions when its window closes or the app goes. @param {string} id */
  forget(id) {
    const session = this._sessions.get(id);
    if (session === undefined) return;
    this._sessions.delete(id);
    for (const stop of session.stops) try {
      stop.dispose();
    } catch {}
  }

  /**
   * Relays one provider request from the broker to the app whose session it names.
   * @param {unknown} value
   * @param {"calls" | "messages"} which
   */
  _providerRequest(value, which) {
    if (typeof value !== "object" || value === null) return;
    const app = /** @type {Record<string, unknown>} */ (value).app;
    if (typeof app !== "string") return;
    const session = this._sessions.get(app);
    const emitter = which === "calls" ? session?.events?.calls : session?.events?.messages;
    emitter?.emit(value);
  }

  /** @returns {HostSession[]} */
  _lockSessions() {
    return [...this._sessions.values()].filter((session) => session.record.kind === "lockscreen");
  }

  /**
   * The mirrored values an ordinary app may follow: the theme (not private), the battery when it
   * was granted, and the player when it may use it.
   * @param {Installed} record
   * @returns {string[]}
   */
  _appMirrors(record) {
    const names = ["system.theme"];
    if (refusal(record, "system.battery") === null && record.granted.includes("system:battery")) names.push("system.battery");
    if (record.granted.includes("media")) names.push("media.now");
    return names;
  }

  /**
   * The value of `system.window` for one app: its own window on a desktop, the screen on a phone,
   * with the size class from its own width and the input the machine has.
   * @param {Installed} record
   * @returns {{ mode: "phone" | "desktop", size: "compact" | "medium" | "expanded", width: number, height: number, input: { touch: boolean, keyboard: boolean, pointer: boolean } }}
   */
  _windowValue(record) {
    const mode = system.mode.value;
    const input = system.input.value;
    if (mode === "desktop") {
      const win = windows.list.value.find((entry) => entry.id === windowId(record.id));
      if (win !== undefined)
        return { mode, size: sizeIn(mode, win.width), width: win.width, height: win.height, input: { ...input } };
    }
    const screen = system.viewport();
    return { mode, size: mode === "phone" ? "compact" : sizeIn(mode, screen.width), width: Math.round(screen.width), height: Math.round(screen.height), input: { ...input } };
  }

  /**
   * Whether an app's window can be seen now: not while the screen is off or the lock is up, and
   * not while it is minimised, asleep, behind a maximised window on a desktop, or not in front on
   * a phone.
   * @param {Installed} record
   * @returns {boolean}
   */
  _visible(record) {
    if (!power.screenOn.value || lock.locked.value) return false;
    const id = windowId(record.id);
    const win = windows.list.value.find((entry) => entry.id === id);
    if (win === undefined || win.minimized || win.asleep === true) return false;
    if (win.workspace !== windows.workspace.value) return false;
    if (system.mode.value === "phone") return windows.front.value === id;
    return !windows.list.value.some((other) => other.id !== id && !other.minimized && other.maximized && other.z > win.z);
  }

  /** A home sees everything a lock may show, unfiltered: it is behind the lock. @returns {ReturnType<typeof lockLines>} */
  _homeLinesValue() {
    return lockLines({
      messages: { count: hub.summary.value.total, senders: hub.summary.value.senders },
      tasks: tasks.state.value,
      weather: weather.current.value,
      playing: player.nowPlaying.value,
      battery: device.battery.value,
      privacy: { messages: "names", task: "title", weather: true, music: true },
    });
  }

  _homeMusicValue() {
    return lockMusic({
      hasTrack: player.hasTrack.value,
      title: player.title.value,
      artist: player.artist.value,
      playing: player.playing.value,
      position: player.position.value,
      duration: player.duration.value,
    }, true, Date.now());
  }

  _homeAppsValue() {
    const state = tasks.state.value;
    const entries = [
      ...apps.shell.value.map((record) => ({ id: record.id, record, start: false })),
      ...apps.installed.value.filter((record) => record.kind !== "lockscreen" && record.kind !== "home").map((record) => ({ id: record.id, record, start: record.start })),
    ];
    return homeApps({
      entries,
      live: homeLive({ hub: hub.summary.value.apps, missed: start.missedCalls.value, tasksLeft: Math.max(0, state.total - state.done) }),
      icons: system.controlledFrames.peek() ? "/.carlos/icons/" : "/icons/",
      ground: look.theme.value.roles.ground,
      ink: look.theme.value.roles.text,
    });
  }

  /** What a keyboard package draws with: the system theme with the looks' typeface, and the screen's size class. */
  _keyboardInfoValue() {
    return { theme: look.packageTheme.value, size: system.size.value };
  }

  _homeInfoValue() {
    return { theme: look.packageTheme.value, options: homeLook.options.value, insets: this.insets.peek(), person: { name: person.name.value }, language: language.current.value, now: Date.now() };
  }

  _linesValue() {
    return lockLines({
      messages: { count: hub.summary.value.total, senders: hub.summary.value.senders },
      tasks: tasks.state.value,
      weather: weather.current.value,
      playing: player.nowPlaying.value,
      battery: device.battery.value,
      privacy: lockLook.privacy.value,
    });
  }

  _musicValue() {
    return lockMusic({
      hasTrack: player.hasTrack.value,
      title: player.title.value,
      artist: player.artist.value,
      playing: player.playing.value,
      position: player.position.value,
      duration: player.duration.value,
    }, lockLook.privacy.value.music, Date.now());
  }

  /** The player's whole state for `media.now`, or null when nothing is loaded. @returns {Record<string, unknown> | null} */
  _mediaNowValue() {
    if (!player.hasTrack.value) return null;
    return {
      trackId: player.trackId.value,
      albumId: player.albumId.value,
      title: player.title.value,
      artist: player.artist.value,
      album: player.album.value,
      year: player.year.value,
      cover: player.cover.value,
      playing: player.playing.value,
      position: player.position.value,
      duration: player.duration.value,
      at: Date.now(),
      shuffle: player.shuffle.value,
      repeat: player.repeat.value,
      index: player.index,
      queue: player.queue,
    };
  }

  /** The persons as rows, each with only its name, telephone numbers and mail addresses. */
  _peopleRowsValue() {
    const records = this.recordRows.value;
    return {
      people: this.personRows.value.map((person) => {
        /** @type {string[]} */
        const tels = [];
        /** @type {string[]} */
        const emails = [];
        for (const record of records) {
          if (String(record.person ?? "") !== String(person.id)) continue;
          const handles = Array.isArray(record.handles) ? record.handles : [];
          for (const handle of handles) {
            if (typeof handle !== "object" || handle === null || handle.kind !== "tel") continue;
            const value = String(handle.value ?? "").replace(/^tel:/, "").trim();
            if (value.length > 0 && !tels.includes(value)) tels.push(value);
          }
          const list = Array.isArray(record.emails) ? record.emails : [];
          for (const email of list) {
            const value = typeof email === "string" ? email : typeof email === "object" && email !== null ? String(email.value ?? "") : "";
            if (value.length > 0 && !emails.includes(value)) emails.push(value);
          }
        }
        return { name: String(person.name ?? ""), tels, emails };
      }),
    };
  }

  _glanceValue() {
    return lockGlance({
      person: { name: person.name.value, picture: person.picture.value },
      tasks: tasks.state.value,
      weather: weather.current.value,
      hub: hub.summary.value,
      calls: start.missedRows.value,
      callsSeenAt: preferences.saved.value?.callsSeenAt ?? 0,
      installed: apps.installed.value,
      wallpaper: "/.carlos/wallpapers/" + backgroundFile(appearance.background.value),
      privacy: lockLook.privacy.value,
      icons: system.controlledFrames.peek() ? "/.carlos/icons/" : "/icons/",
    });
  }

  /**
   * The one table `serve` answers for a session: every method of the host's protocol, each body in
   * `_call`, behind the capability and argument checks.
   * @param {HostSession} session
   * @returns {Record<string, (payload: unknown) => Promise<unknown> | unknown>}
   */
  _handlers(session) {
    /** @type {Record<string, (payload: unknown) => Promise<unknown> | unknown>} */
    const handlers = {};
    for (const method of Object.keys(CAPABILITIES)) handlers[method] = (payload) => this._call(session, method, payload);
    return handlers;
  }

  /**
   * @param {HostSession} session
   * @param {string} method
   * @param {unknown} payload
   * @returns {Promise<unknown>}
   */
  async _call(session, method, payload) {
    const reason = refusal(session.record, method);
    if (reason !== null) {
      this._log(session, method, reason);
      throw new Error(reason);
    }
    const raw = payload === undefined ? [] : payload;
    if (!Array.isArray(raw)) {
      const bad = method + " takes its arguments as an array";
      this._log(session, method, bad);
      throw new Error(bad);
    }
    const args = /** @type {unknown[]} */ (raw);
    const bad = argumentError(method, args);
    if (bad !== null) {
      this._log(session, method, bad);
      throw new Error(bad);
    }
    if (session.preview && (PREVIEW_REFUSED.has(method) || capabilityOf(method) !== null)) {
      this._log(session, method, "not in a preview");
      throw new Error("not in a preview");
    }
    const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
    // An app that provides people saves without being asked again: its records go to its own source.
    const capability = method === "people.save" && granted.includes("people:provide") ? "people:provide" : capabilityOf(method);
    if (capability !== null && !(await permissions.request({ app: session.record.id, permission: capability }))) {
      const denied = session.record.name + " may not use " + capability;
      this._log(session, method, denied);
      throw new Error(denied);
    }
    if (method === "stores.request") return await this._stores(session, /** @type {unknown} */ (args[0]));
    if (method === "notify") {
      const read = readNotify(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      notifications.notify({
        app: session.record.id,
        appName: session.record.name,
        title: read.value.title,
        text: read.value.body,
        record: session.record,
      });
      this._log(session, method, "");
      return null;
    }
    /** @type {unknown} */
    let value = null;
    if (method === "app.info")
      value = {
        id: session.record.id,
        name: session.record.name,
        version: session.record.version,
        capabilities: [...(apps.byId(session.record.id)?.granted ?? session.record.granted)],
        api: apiOf(session.record),
        served: API_LEVEL,
        window: windowId(session.record.id),
        resumed: session.resumed,
        preview: session.preview,
      };
    else if (method === "lock.info") {
      /** @type {boolean} */
      let pinRequired = true;
      try {
        pinRequired = (await backend().call.pinRequired()) !== false;
      } catch {}
      value = { theme: look.packageTheme.value, privacy: lockLook.privacy.value, pinRequired, language: language.current.value, mode: system.mode.value, now: Date.now() };
    } else if (method === "lock.lines") value = this._linesValue();
    else if (method === "lock.music") value = this._musicValue();
    else if (method === "lock.music.toggle" || method === "lock.music.next" || method === "lock.music.previous") {
      if (this._musicValue() !== null)
        if (method === "lock.music.toggle") await player.toggle();
        else if (method === "lock.music.next") player.next();
        else player.previous();
      value = this._musicValue();
    } else if (method === "lock.glance") value = this._glanceValue();
    else if (method === "lock.unlock") value = await lock.go();
    else if (method === "lock.opened") {
      lock.opened();
      value = null;
    } else if (method === "lock.shown") {
      lock.shown();
      await Promise.race([boot.whenDone(), new Promise((resolve) => setTimeout(resolve, CAP_MS))]);
      value = null;
    } else if (method === "home.info") value = this._homeInfoValue();
    else if (method === "home.lines") value = this._homeLinesValue();
    else if (method === "home.apps") value = this._homeAppsValue();
    else if (method === "home.music") value = this._homeMusicValue();
    else if (method === "home.music.toggle" || method === "home.music.next" || method === "home.music.previous") {
      if (this._homeMusicValue() !== null)
        if (method === "home.music.toggle") await player.toggle();
        else if (method === "home.music.next") player.next();
        else player.previous();
      value = this._homeMusicValue();
    } else if (method === "home.open") {
      const id = /** @type {string} */ (args[0]);
      const record = apps.installed.value.find((candidate) => candidate.id === id && candidate.kind !== "lockscreen" && candidate.kind !== "home");
      if (appById(id) !== null) start.launch(id);
      else if (record !== undefined) {
        if (!servesApi(record)) {
          const reason = record.name + " needs api " + String(apiOf(record)) + ", but this carlOS serves api " + String(API_LEVEL);
          this._log(session, method, reason);
          throw new Error(reason);
        }
        // A home's music block shows the song that plays, so its tap opens Music at Now playing.
        if (id === "music") void apps.open(id, "/now");
        else void apps.launch(id);
      } else {
        this._log(session, method, "no app " + id);
        throw new Error("carlOS has no app " + id);
      }
      value = null;
    } else if (method === "apps.open") {
      const id = /** @type {string} */ (args[0]);
      const route = args.length === 2 ? /** @type {string} */ (args[1]) : undefined;
      if (windows.front.value !== windowId(session.record.id)) {
        const reason = session.record.name + " may open another app only while it is in front";
        this._log(session, method, reason);
        throw new Error(reason);
      }
      const record = apps.installed.value.find((candidate) => candidate.id === id && candidate.kind !== "lockscreen" && candidate.kind !== "home");
      const shell = record === undefined ? appById(id) : null;
      if (shell !== null) {
        if (route !== undefined) {
          const reason = shell.name + " takes no route";
          this._log(session, method, reason);
          throw new Error(reason);
        }
        start.launch(id);
      } else if (record !== undefined) {
        if (!servesApi(record)) {
          const reason = record.name + " needs api " + String(apiOf(record)) + ", but this carlOS serves api " + String(API_LEVEL);
          this._log(session, method, reason);
          throw new Error(reason);
        }
        if (route !== undefined && record.kind !== "light") {
          const reason = record.name + " takes no route";
          this._log(session, method, reason);
          throw new Error(reason);
        }
        void apps.open(id, route);
      } else {
        this._log(session, method, "no app " + id);
        throw new Error("carlOS has no app " + id);
      }
      value = null;
    } else if (method === "home.search") {
      await start.search();
      value = null;
    } else if (method === "home.shown") {
      homeLook.drawn(session.record.id);
      value = null;
    } else if (method === "keyboard.info") value = this._keyboardInfoValue();
    else if (method === "keyboard.field") value = keyboard.fieldState.value;
    else if (method === "keyboard.type") {
      await keyboard.typeText(/** @type {string} */ (args[0]));
      return null;
    } else if (method === "keyboard.key") {
      await keyboard.pressNamed(/** @type {import("../lib/keyboard.js").KeyName} */ (args[0]));
      return null;
    } else if (method === "keyboard.height") {
      keyboardLook.setHeight(/** @type {number} */ (args[0]));
      value = null;
    } else if (method === "keyboard.shown") {
      keyboardLook.drawn(session.record.id);
      value = null;
    } else if (method === "terminal.status") value = await hostTerminal.status();
    else if (method === "terminal.open") value = await hostTerminal.open(session.record.id, /** @type {number} */ (args[0]), /** @type {number} */ (args[1]));
    else if (method === "terminal.attach") value = hostTerminal.attach(session.record.id, /** @type {string} */ (args[0]));
    else if (method === "terminal.write" || method === "terminal.resize" || method === "terminal.close") {
      const id = /** @type {string} */ (args[0]);
      if (!hostTerminal.owns(session.record.id, id)) {
        const reason = session.record.name + " has no terminal " + id;
        this._log(session, method, reason);
        throw new Error(reason);
      }
      if (method === "terminal.write") await hostTerminal.write(id, /** @type {string} */ (args[1]));
      else if (method === "terminal.resize") await hostTerminal.resize(id, /** @type {number} */ (args[1]), /** @type {number} */ (args[2]));
      else await hostTerminal.close(id);
      value = null;
    } else if (method === "camera.list") value = await hostMedia.list();
    else if (method === "camera.select") value = await hostMedia.select(/** @type {string} */ (args[0]));
    else if (method === "camera.viewfinder") value = await hostMedia.viewfinder();
    else if (method === "camera.take") value = await hostMedia.take();
    else if (method === "photos.scan") value = await hostMedia.scan();
    else if (method === "photos.thumbs") value = await hostMedia.thumbs(/** @type {string[]} */ (args[0]));
    else if (method === "photos.view") value = await hostMedia.view(/** @type {string} */ (args[0]));
    else if (method === "photos.delete") value = await hostMedia.remove(/** @type {string} */ (args[0]));
    else if (method === "files.places") value = await hostFiles.places();
    else if (method === "files.list") value = await hostFiles.list(/** @type {string} */ (args[0]));
    else if (method === "files.createFolder") value = await hostFiles.createFolder(/** @type {string} */ (args[0]));
    else if (method === "files.rename") value = await hostFiles.rename(/** @type {string} */ (args[0]), /** @type {string} */ (args[1]));
    else if (method === "files.remove") value = await hostFiles.remove(/** @type {string} */ (args[0]));
    else if (method === "files.move") value = await hostFiles.move(/** @type {string[]} */ (args[0]), /** @type {string} */ (args[1]));
    else if (method === "files.copy") value = await hostFiles.copy(/** @type {string[]} */ (args[0]), /** @type {string} */ (args[1]));
    else if (method === "files.storage") value = await hostFiles.storage();
    else if (method === "games.save") {
      const read = readGameSave(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await hostFiles.saveGame(session.record.id, read.value);
      value = true;
    } else if (method === "games.load") {
      value = await hostFiles.loadGame(session.record.id);
    } else if (method === "games.progress") {
      const read = readGameProgress(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await hostFiles.saveProgress(session.record.id, read.value);
      value = true;
    } else if (method === "games.progressRead") {
      const read = await hostFiles.loadProgress(session.record.id);
      value = read === null ? null : { progress: read.data, intact: read.intact };
    } else if (method === "tile.set") {
      const read = readTile(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const all = /** @type {Record<string, unknown>} */ (preferences.saved.peek()?.gameTiles ?? {});
      const next = { ...all };
      if (read.value === null) delete next[session.record.id];
      else next[session.record.id] = read.value;
      await preferences.save({ gameTiles: next });
      value = true;
    } else if (method === "system.vibrate") {
      await device.vibrate(/** @type {"tap" | "drop" | "win"} */ (args[0]));
      value = true;
    } else if (method === "media.play") {
      await player.playQueue(/** @type {string[]} */ (args[0]), /** @type {number} */ (args[1]));
      value = null;
    } else if (method === "media.toggle") {
      await player.toggle();
      value = null;
    } else if (method === "media.next") {
      player.next();
      value = null;
    } else if (method === "media.previous") {
      player.previous();
      value = null;
    } else if (method === "media.seek") {
      player.seek(/** @type {number} */ (args[0]));
      value = null;
    } else if (method === "media.shuffle") {
      player.setShuffle(/** @type {boolean} */ (args[0]));
      value = null;
    } else if (method === "media.repeat") {
      player.setRepeat(/** @type {boolean} */ (args[0]));
      value = null;
    } else if (method === "music.covers") value = await player.coverList(/** @type {string[]} */ (args[0]));
    else if (method === "music.scan") value = await player.scan();
    else if (method === "people.rows") value = this._peopleRowsValue();
    else if (method === "people.pick") {
      const read = readPick(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const people = await pickPeople({ app: session.record, fields: read.value.fields, multiple: read.value.multiple });
      value = { people: pickRows(people, read.value.fields) };
    } else if (method === "people.save") {
      const read = readPeopleSave(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await act("people.save", { app: session.record.id, record: read.value });
      value = null;
    } else if (method === "calls.dial") {
      const read = readDial(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      // The sheet places the call itself when the person presses Call.
      const placed = await confirmDial({ app: session.record, handle: read.value.handle });
      value = { placed };
    } else if (method === "calls.report") {
      const read = readCallReport(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await act("calls.report", { app: session.record.id, call: read.value });
      value = null;
    } else if (method === "messages.compose") {
      const read = readCompose(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      // The sheet sends what the person ended up writing, to whom they chose.
      const sent = await compose({ app: session.record, to: read.value.to, text: read.value.text });
      value = { sent };
    } else if (method === "messages.deliver") {
      const read = readMessageDeliver(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await act("messages.deliver", { app: session.record.id, message: read.value });
      value = null;
    } else if (method === "people.create") {
      const read = readPeopleCreate(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.create", read.value);
    } else if (method === "people.update") {
      const read = readPeopleUpdate(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.update", read.value);
    } else if (method === "people.remove") {
      const read = readPeopleRemove(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.remove", read.value);
    } else if (method === "people.favorite") {
      const read = readPeopleFavorite(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.favorite", read.value);
    } else if (method === "people.setMe") {
      const read = readPeopleSetMe(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.setMe", read.value);
    } else if (method === "people.link") {
      const read = readPeopleLink(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.link", read.value);
    } else if (method === "people.unlink") {
      const read = readPeopleUnlink(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.unlink", read.value);
    } else if (method === "people.import") {
      const read = readPeopleImport(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("contacts.import", read.value);
    } else if (method === "people.export") {
      const read = readPeopleExport(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.export", read.value);
    } else if (method === "people.accounts") {
      value = await act("people.accounts", null);
    } else if (method === "people.addAccount") {
      const read = readPeopleAddAccount(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.addAccount", read.value);
    } else if (method === "people.removeAccount") {
      const read = readPeopleRemoveAccount(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await act("people.removeAccount", read.value);
      value = null;
    } else if (method === "people.syncAccount") {
      const read = readPeopleSyncAccount(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("people.syncAccount", read.value);
    } else if (method === "calls.place") {
      const read = readCallPlace(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("calls.place", read.value);
    } else if (method === "calls.forget") {
      const read = readCallsForget(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("calls.forget", read.value);
    } else if (method === "messages.send") {
      const read = readMessagesSend(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const target = read.value.conversation.length > 0 ? read.value.conversation : read.value.handle;
      const number = target.startsWith("tel:") ? target.slice(4) : target;
      value = await act("messages.send", { number, text: read.value.text });
    } else if (method === "messages.markRead") {
      const read = readMessagesMarkRead(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await act("messages.read", { number: read.value.conversation });
      value = null;
    } else if (method === "messages.remove") {
      const read = readMessagesRemove(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("messages.remove", read.value);
    } else if (method === "messages.draft") {
      const read = readMessagesDraft(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await act("messages.draft", read.value);
    } else if (method === "system.battery") value = device.now("battery");
    else if (method === "system.network") value = { online: device.online.value, wifi: device.wifi.value, cell: device.cell.value };
    else if (method === "window.setTitle") {
      windows.setTitle(windowId(session.record.id), /** @type {string} */ (args[0]).trim());
      value = null;
    }
    this._log(session, method, "");
    return value;
  }

  /**
   * Answers one Light store frame: `open` and `store.close` for the shell's shared stores, a model
   * read or write for an app that holds its capability, and a plain refusal for everything else.
   * @param {HostSession} session
   * @param {unknown} value
   * @returns {Promise<Record<string, unknown>>}
   */
  async _stores(session, value) {
    const plan = planOf(value);
    const given = typeof value === "object" && value !== null ? /** @type {Record<string, unknown>} */ (value) : {};
    const id = typeof given["id"] === "string" ? given["id"] : "";
    /** @param {boolean} ok @param {unknown} answer */
    const frame = (ok, answer) => (ok ? { kind: "response", id, ok: true, value: answer } : { kind: "response", id, ok: false, error: { name: "Error", message: answer } });
    if ("error" in plan) return frame(false, plan.error);
    if (plan.action !== "forward") return frame(true, null);
    const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
    if (capabilityRefusal(plan, granted) !== null && !(await permissions.request({ app: session.record.id, permission: plan.capability }))) {
      const denied = session.record.name + " may not use " + plan.capability;
      this._log(session, "stores.request", denied);
      return frame(false, denied);
    }
    try {
      const answer = await worker.request(plan.name, plan.payload);
      this._log(session, "stores.request", "");
      return frame(true, answer);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this._log(session, "stores.request", reason);
      return frame(false, reason);
    }
  }

  /**
   * Reads one console line; anything but this frame's token-prefixed frame is ignored.
   * @param {string} id
   * @param {string} message
   */
  accept(id, message) {
    const session = this._sessions.get(id);
    if (session === undefined) return;
    const frame = readChannelFrame(session.token, message);
    if (frame === null) return;
    session.deliver(frame);
  }

  /**
   * Reads one frame a browser tab's iframe dispatched in its own page, with no token.
   * @param {string} id
   * @param {unknown} value
   */
  receive(id, value) {
    const session = this._sessions.get(id);
    if (session === undefined) return;
    const frame = readRpcFrame(value);
    if (frame === null) return;
    session.deliver(frame);
  }

  /**
   * One line per request or refusal: the method and the app, never the arguments.
   * @param {HostSession} session
   * @param {string} method
   * @param {string} reason
   */
  _log(session, method, reason) {
    if (reason.length === 0 && UNLOGGED.has(method)) return;
    const text = "host " + session.record.id + ": " + method + (reason.length > 0 ? " (" + reason + ")" : "");
    void Promise.resolve(backend().log("info", text)).catch(() => {});
  }
}

export default new HostApi();
