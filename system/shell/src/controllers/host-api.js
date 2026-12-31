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
import { readChange } from "@carlos/ui/home/arrange.js";
import { backend } from "../lib/backend/index.js";
import {
  API_LEVEL,
  CAPABILITIES,
  MAX_MEDIA_HASHES,
  MEDIA_HASH,
  apiOf,
  argumentError,
  capabilityOf,
  newToken,
  pickRows,
  readCallPlace,
  readCallReport,
  readCallsForget,
  readCaptureScreenshot,
  readCaptureStart,
  readChannelFrame,
  readCompose,
  readComputerAnswer,
  readComputerApproval,
  readComputerCommand,
  readComputerItem,
  readComputerOffers,
  readComputerPage,
  readComputerStart,
  readComputerSessions,
  readComputerSend,
  readComputerSuggest,
  readComputerTranscript,
  readContribute,
  readDial,
  readGameProgress,
  readGameSave,
  readKeyboardKey,
  readMessageDeliver,
  readMessagesDraft,
  readMessagesMarkRead,
  readMessagesRemove,
  readMessagesSend,
  readNotify,
  readPageSend,
  readActivityDays,
  readHeartConnect,
  readHeartDisconnect,
  readBluetoothConnect,
  readBluetoothDevices,
  readBluetoothDisconnect,
  readBluetoothForget,
  readBluetoothNotify,
  readBluetoothPick,
  readBluetoothRead,
  readBluetoothWrite,
  readLibraryGet,
  readLibraryThumbs,
  readLibraryList,
  readLibrarySearch,
  readLibraryTranscribe,
  readLibraryTranscript,
  readLibraryUpdate,
  readLive,
  readMediaPick,
  readMediaTranscode,
  defaultTranscodeOutput,
  readWorkoutAnnounce,
  readWorkoutSamples,
  readWorkoutStart,
  readWorkoutUpdate,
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
  filePermissionOf,
  refusal,
  scopeOf as fileScopeOf,
} from "../lib/host-api.js";
import { servesApi } from "../lib/components.js";
import { ANNOUNCEMENT_MS, announcedTitle, lastAnnouncement } from "../lib/fitness.js";
import { capabilityRefusal, eventAllowed, filterRows, fitnessModel, planOf, restrictRemove, rowOwned, stampWrite, usesModels } from "../lib/host-rows.js";
import { scopeOf } from "../lib/permissions.js";
import { hostScripts } from "../lib/host-scripts.js";
import { sizeIn } from "../lib/size.js";
import { backgroundFile, fontFacesOf, monoFontFacesOf } from "../lib/appearance.js";
import { appById } from "../lib/apps.js";
import { LIVE_TILES, sizesOf } from "../lib/home.js";
import { systemThemeOf } from "../lib/theme.js";
import { windowId } from "../lib/installed.js";
import { lockGlance } from "../lib/lock-glance.js";
import { lockLines } from "../lib/lock-lines.js";
import { lockNoticeLines, noticeLines } from "../lib/notice-lines.js";
import { lockMusic, musicChanged, expectedPosition, SEEK_SLACK } from "../lib/lock-music.js";
import { act } from "../lib/actions.js";
import personModel from "../models/person.js";
import contributedModel from "../models/contributed.js";
import recordModel from "../models/record.js";
import appearance from "./appearance.js";
import companions from "./companions.js";
import computerSessions from "./computer-sessions.js";
import { compose, confirmDial, pickPeople } from "./people-sheets.js";
import system from "./system.js";
import apps from "./apps.js";
import bluetooth from "./bluetooth.js";
import boot, { CAP_MS } from "./boot.js";
import device from "./device.js";
import homeLook from "./home-look.js";
import navigation, { LAYER } from "./navigation.js";
import keyboard from "./keyboard.js";
import keyboardLook from "./keyboard-look.js";
import home from "./home.js";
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
import { pickHeartSheet } from "./fitness.js";
import { pickMediaSheet } from "./media-picker.js";
import power from "./power.js";
import start from "./start.js";
import tasks from "./tasks.js";
import weather from "./weather.js";
import windows from "./windows.js";

/** @import { Installed } from "../../../backend/contract.ts" */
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
 *   events: { pressed?: Emitter<unknown>, pin?: Emitter<unknown>, wake?: Emitter<unknown>, sleep?: Emitter<unknown>, paused?: Emitter<unknown>, resumed?: Emitter<unknown>, calls?: Emitter<unknown>, messages?: Emitter<unknown>, workoutControl?: Emitter<unknown>, workoutSample?: Emitter<unknown>, workoutState?: Emitter<unknown>, heart?: Emitter<unknown>, live?: Emitter<unknown>, bluetoothValue?: Emitter<unknown>, bluetoothDisconnected?: Emitter<unknown>, libraryChanged?: Emitter<unknown>, transcribe?: Emitter<unknown>, captureState?: Emitter<unknown>, transcodeState?: Emitter<unknown>, tasksDone?: Emitter<unknown>, assistantActing?: Emitter<unknown>, fullscreen?: Emitter<unknown>, computerSessions?: Emitter<unknown>, page?: Emitter<unknown> } | null,
 *   rows: Emitter<unknown> | null,
 * }} HostSession
 */

const LOCK_MIRRORS = ["lock.lines", "lock.music", "lock.glance", "lock.theme", "lock.workout", "lock.live"];
const HOME_MIRRORS = ["home.info", "home.lines", "home.apps", "home.music", "home.workout", "home.live"];
const KEYBOARD_MIRRORS = ["keyboard.info", "keyboard.field"];
/** High-frequency polled calls and a keyboard's keys go unlogged on success: a poll is noise, and typing is private. */
const UNLOGGED = new Set(["keyboard.type", "keyboard.key", "computer.computers", "computer.sessions", "computer.transcript", "page.send"]);
/** The methods a preview frame may not call, even when it holds the permission. */
const PREVIEW_REFUSED = new Set(["games.save", "games.progress", "tile.set", "system.vibrate", "notify"]);

/** The files methods a folder-scoped permission may use, for a path inside its folder. */
const SCOPED_FILES = new Set(["files.list", "files.createFolder", "files.remove", "files.rename", "files.read", "files.write", "files.stat"]);

/**
 * The path a scoped files method names: its first argument, or the object's `path` for the level 6 methods.
 * @param {string} method
 * @param {unknown[]} args
 * @returns {string}
 */
const scopedFilePath = (method, args) => {
  if (method === "files.read" || method === "files.write" || method === "files.stat") {
    const record = args[0];
    if (typeof record === "object" && record !== null && !Array.isArray(record)) {
      const path = /** @type {Record<string, unknown>} */ (record).path;
      return typeof path === "string" ? path : "";
    }
    return "";
  }
  return typeof args[0] === "string" ? args[0] : "";
};

/**
 * The hashes the backend's loopback route serves to an app: `*` when it may read the whole
 * library, then the hashes the person picked for it, newest last.
 * @param {string[]} granted
 * @param {string[]} media
 * @returns {string[]}
 */
const libraryGrantHashes = (granted, media) => {
  const read = granted.includes("library:read") || granted.includes("library:all");
  /** @type {string[]} */
  const hashes = [];
  if (read) hashes.push("*");
  for (const hash of media) if (MEDIA_HASH.test(hash) && !hashes.includes(hash)) hashes.push(hash);
  if (hashes.length <= MAX_MEDIA_HASHES + 1) return hashes;
  const kept = hashes.slice(hashes.length - MAX_MEDIA_HASHES);
  return read ? ["*", ...kept] : kept;
};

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
  /** The bars colours Light apps report from their frames (their canvas ground or declared top and end), by app id. @type {Signal<Record<string, { top: string, end: string }>>} */
  appBars = signal(/** @type {Record<string, { top: string, end: string }>} */ ({}));
  /** The persons and records `people.rows` serves, kept live for the apps that read them. */
  personRows = liveRows(this, personModel, () => ({}));
  recordRows = liveRows(this, recordModel, () => ({}));
  /** The app that holds the running workout, so its control, samples and state reach it only. */
  _workoutApp = "";
  /** The running workout as the lock and the home draw it, or null. @type {Signal<import("../../../backend/contract.ts").WorkoutState | null>} */
  _workout = signal(/** @type {import("../../../backend/contract.ts").WorkoutState | null} */ (null));
  /** The line the workout last announced and when it arrived, which titles it for four seconds. @type {Signal<{ text: string, at: number } | null>} */
  _announced = signal(/** @type {{ text: string, at: number } | null} */ (null));
  /** Bumped for each announcement, so an older timer does not clear a newer line. */
  _announceToken = 0;
  /** The timer that gives the workout's own title back. @type {ReturnType<typeof setTimeout> | 0} */
  _announceTimer = 0;
  /** Each app's `live` line, one per app, cleared by `null` and when the app goes. @type {Map<string, { label: string, text: string, action: { id: string, label: string } | null }>} */
  _live = new Map();
  /** What a shell app's live action does when the person taps it, by app. @type {Map<string, (actionId: string) => void>} */
  _shellLiveActions = new Map();
  /** Bumped when a `live` line is set or cleared, so the mirrored lists follow. */
  _liveChanged = signal(0);
  /** The app whose transcode is running, by the output file it writes. @type {Map<string, string>} */
  _transcodes = new Map();
  /** The apps holding the screen awake with `window.keepAwake`. @type {Set<string>} */
  _keepAwake = new Set();
  /** @type {Map<string, HostSession>} */
  _sessions = new Map();
  /** The values a session may follow, owned here; a session is told one when it says hello. @type {Record<string, Signal<unknown>>} */
  _values = {
    "lock.lines": signal(/** @type {unknown} */ (null)),
    "lock.music": signal(/** @type {unknown} */ (null)),
    "lock.workout": signal(/** @type {unknown} */ (null)),
    "lock.live": signal(/** @type {unknown} */ ([])),
    "lock.glance": signal(/** @type {unknown} */ (null)),
    "lock.theme": signal(/** @type {unknown} */ (null)),
    "home.info": signal(/** @type {unknown} */ (null)),
    "home.lines": signal(/** @type {unknown} */ (null)),
    "home.apps": signal(/** @type {unknown} */ (null)),
    "home.music": signal(/** @type {unknown} */ (null)),
    "home.workout": signal(/** @type {unknown} */ (null)),
    "home.live": signal(/** @type {unknown} */ ([])),
    "keyboard.info": signal(/** @type {unknown} */ (null)),
    "keyboard.field": signal(/** @type {unknown} */ (null)),
    "system.battery": signal(/** @type {unknown} */ (null)),
    "system.theme": signal(/** @type {unknown} */ (null)),
    "media.now": signal(/** @type {unknown} */ (null)),
    "media.status": signal(/** @type {unknown} */ ({ state: "idle", trackId: "", problem: "" })),
    "music.reading": signal(/** @type {unknown} */ (null)),
    "activity.today": signal(/** @type {unknown} */ (null)),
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
    watch("lock.workout", () => this._workoutValue());
    watch("lock.live", () => this._lockLiveValue());
    watch("lock.glance", () => this._glanceValue());
    watch("lock.theme", () => look.packageTheme.value);
    watch("home.info", () => ({ ...this._homeInfoValue(), now: 0 }));
    watch("home.lines", () => home.lines());
    watch("home.apps", () => this._homeAppsValue());
    watch("home.music", () => home.music(), (last, next) => musicChanged(/** @type {LockMusic | null} */ (last), /** @type {LockMusic | null} */ (next)));
    watch("home.workout", () => this._workoutValue());
    watch("home.live", () => this._homeLiveValue());
    // Back and the mustache pressed with no app over the home: the home closes what it has open.
    this.$own(navigation.layer({
      priority: LAYER.start,
      home: () => {
        const shown = homeLook.shown.peek();
        if (shown !== null && windows.front.peek() === null) this._sessions.get(shown.id)?.events?.pressed?.emit(null);
      },
    }));
    // Metro's Start draws the same two values without a frame, through the home's controller.
    const workoutKept = effect(() => {
      home.workout.value = /** @type {import("./home.js").HomeWorkout | null} */ (this._values["home.workout"].value);
    });
    const liveKept = effect(() => {
      home.live.value = /** @type {import("./home.js").HomeLiveLine[]} */ (this._values["home.live"].value);
    });
    home.actions = {
      workout: (action) => this._workoutControl(action),
      live: (app, action) => this.liveAction(app, action),
      notice: (app) => this._openNotice(app),
    };
    this.$own(() => {
      workoutKept.dispose();
      liveKept.dispose();
      home.actions = null;
    });
    watch("keyboard.info", () => this._keyboardInfoValue());
    watch("keyboard.field", () => keyboard.fieldState.value);
    watch("system.battery", () => device.now("battery"));
    watch("system.theme", () => systemThemeOf(look.theme.value, {
      text: fontFacesOf(appearance.font.value),
      mono: monoFontFacesOf(appearance.monoFont.value),
    }));
    watch("media.now", () => this._mediaNowValue(), (last, next) => mediaChanged(/** @type {Record<string, unknown> | null} */ (last), /** @type {Record<string, unknown> | null} */ (next)));
    watch("media.status", () => player.status.value);
    watch("music.reading", () => player.reading.value);

    const callRequests = backend().on("callProvider", (value) => this._providerRequest(value, "calls"));
    const messageRequests = backend().on("messageProvider", (value) => this._providerRequest(value, "messages"));
    this.$own(callRequests);
    this.$own(messageRequests);

    this.$own(backend().on("appPage", (message) => this._pageMessage(message)));
    const activityEvent = backend().on("activity", (value) => {
      const target = this._values["activity.today"];
      if (target !== undefined) target.value = value;
    });
    this.$own(activityEvent);
    void backend()
      .call.activityToday()
      .then((value) => {
        const target = this._values["activity.today"];
        if (target !== undefined) target.value = value;
      })
      .catch(() => {});

    const workoutState = backend().on("workout", (value) => this._workoutChanged(value));
    const workoutControl = backend().on("workoutControl", (value) => this._relayWorkout("workoutControl", value));
    const workoutSample = backend().on("workoutSample", (value) => this._relayWorkout("workoutSample", value));
    const heartRate = backend().on("heartRate", (value) => this._heartRate(value));
    const bluetoothValue = backend().on("bluetoothAppValue", (value) => this._bluetoothValue(value));
    const bluetoothDisconnected = backend().on("bluetoothAppDisconnected", (value) => this._bluetoothDisconnected(value));
    const libraryChanged = backend().on("libraryChanged", (value) => this._libraryChanged(value));
    const transcribe = backend().on("transcribe", (value) => this._transcribeChanged(value));
    const captureState = backend().on("capture", (value) => this._captureChanged(value));
    const transcodeState = backend().on("transcode", (value) => this._transcodeChanged(value));
    this.$own(workoutState);
    this.$own(workoutControl);
    this.$own(workoutSample);
    this.$own(heartRate);
    this.$own(bluetoothValue);
    this.$own(bluetoothDisconnected);
    this.$own(libraryChanged);
    this.$own(transcribe);
    this.$own(captureState);
    this.$own(transcodeState);
    void backend()
      .call.workoutState()
      .then((state) => {
        if (state !== null && typeof state.app === "string") this._workoutApp = state.app;
        this._workout.value = state;
      })
      .catch(() => {});

    // A workout's announced line titles it for four seconds; a newer one starts the four again, and
    // the app's own title comes back when the last one runs out.
    const announcements = effect(() => {
      const text = lastAnnouncement.value;
      if (typeof text !== "string" || text.trim().length === 0) return;
      this._announceToken += 1;
      const token = this._announceToken;
      this._announced.value = { text, at: Date.now() };
      if (this._announceTimer !== 0) clearTimeout(this._announceTimer);
      this._announceTimer = setTimeout(() => {
        this._announceTimer = 0;
        if (this._announceToken === token) this._announced.value = null;
      }, ANNOUNCEMENT_MS);
    });
    this.$own(() => announcements.dispose());
    this.$own(() => {
      if (this._announceTimer !== 0) clearTimeout(this._announceTimer);
    });

    const pruneLive = effect(() => {
      const kept = new Set([...apps.installed.value.map((record) => record.id), ...apps.shell.value.map((record) => record.id)]);
      let gone = false;
      for (const id of [...this._live.keys()])
        if (!kept.has(id)) {
          this._live.delete(id);
          this._shellLiveActions.delete(id);
          gone = true;
        }
      if (gone) this._liveChanged.value = this._liveChanged.peek() + 1;
    });
    this.$own(() => pruneLive.dispose());

    const rowChanges = modelChanged.on((change) => {
      for (const session of this._sessions.values()) {
        if (session.rows === null) continue;
        const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
        if (eventAllowed(change.model, granted)) session.rows.emit(change);
      }
    });
    this.$own(() => rowChanges());

    // The person ticked one of an app's contributed tasks: only that app hears it, with its own id.
    const contributedDone = modelChanged.on((change) => {
      if (change.model !== "contributed" || change.action !== "edit") return;
      const row = change.row;
      if (typeof row !== "object" || row === null || row["done"] !== true) return;
      const app = row["app"];
      const ref = row["ref"];
      if (typeof app !== "string" || typeof ref !== "string") return;
      this._sessions.get(app)?.events?.tasksDone?.emit({ id: ref });
    });
    this.$own(() => contributedDone());

    let computerSessionsStarted = false;
    const computerSessionsChanged = effect(() => {
      computerSessions.changed.value;
      if (!computerSessionsStarted) {
        computerSessionsStarted = true;
        return;
      }
      this._computerSessionsChanged({ changed: true });
    });
    this.$own(() => computerSessionsChanged.dispose());

    const pinChanges = effect(() => {
      const value = lock.pinEvent.value;
      if (value === null) return;
      for (const session of this._lockSessions()) session.events?.pin?.emit(value);
    });
    this.$own(() => pinChanges.dispose());

    let screenLast = power.screenOn.value;
    const wakeChanges = effect(() => {
      const on = power.screenOn.value;
      if (on !== screenLast) for (const session of this._lockSessions()) (on ? session.events?.wake : session.events?.sleep)?.emit(null);
      screenLast = on;
    });
    this.$own(() => wakeChanges.dispose());

    const fullscreenExit = windows.fullscreenExit.on(({ id, reason }) => {
      for (const session of this._sessions.values()) {
        if (apiOf(session.record) < 8 || windowId(session.record.id) !== id) continue;
        session.events?.fullscreen?.emit({ on: false, reason });
      }
    });
    this.$own(fullscreenExit);

    let front = windows.front.peek();
    const leavingFront = effect(() => {
      const now = windows.front.value;
      if (now === front) return;
      front = now;
      for (const id of [...this._keepAwake]) if (windowId(id) !== now) this._releaseKeepAwake(id);
    });
    this.$own(() => leavingFront.dispose());

    let locked = lock.locked.peek();
    const locking = effect(() => {
      const now = lock.locked.value;
      if (now === locked) return;
      locked = now;
      if (now) for (const id of [...this._keepAwake]) this._releaseKeepAwake(id);
    });
    this.$own(() => locking.dispose());
    return null;
  }

  /**
   * Starts a frame's channel: a new token, its content script, and a Port over the transport the
   * caller gives: a controlled frame's runs a script in it (`frameSender`), a browser tab's iframe
   * dispatches the frame in the page directly.
   * @param {Installed} record
   * @param {FrameElement} frame
   * @param {string} origin
   * @param {(frame: unknown) => void} send
   * @param {boolean} [resumed] the frame started by waking an asleep window
   * @param {boolean} [preview] the frame plays a game's preview: it changes nothing
   * @returns {{ token: string, scripts: unknown[] }}
   */
  open(record, frame, origin, send, resumed = false, preview = false) {
    const token = newToken();
    /** @type {Set<(event: { data: unknown }) => void>} */
    const listeners = new Set();
    /** @type {Port} */
    const port = {
      postMessage: (message) => {
        try {
          send(message);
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
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 5) {
      const workoutControl = /** @type {Emitter<unknown>} */ (event());
      const workoutSample = /** @type {Emitter<unknown>} */ (event());
      const workoutState = /** @type {Emitter<unknown>} */ (event());
      const heart = /** @type {Emitter<unknown>} */ (event());
      const live = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), workoutControl, workoutSample, workoutState, heart, live };
      session.stops.push(relay(port, { "workout.control": workoutControl, "workout.sample": workoutSample, "workout.state": workoutState, "heart.rate": heart, "live.action": live }));
    }
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 5 && record.uses.includes("bluetooth")) {
      const bluetoothValue = /** @type {Emitter<unknown>} */ (event());
      const bluetoothDisconnected = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), bluetoothValue, bluetoothDisconnected };
      session.stops.push(relay(port, { "bluetooth.value": bluetoothValue, "bluetooth.disconnected": bluetoothDisconnected }));
    }
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 6) {
      const libraryChanged = /** @type {Emitter<unknown>} */ (event());
      const transcribe = /** @type {Emitter<unknown>} */ (event());
      const captureState = /** @type {Emitter<unknown>} */ (event());
      const transcodeState = /** @type {Emitter<unknown>} */ (event());
      const tasksDone = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), libraryChanged, transcribe, captureState, transcodeState, tasksDone };
      session.stops.push(relay(port, { "library.changed": libraryChanged, "library.transcribe": transcribe, "capture.state": captureState, "media.transcode": transcodeState, "tasks.done": tasksDone }));
    }
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 7) {
      const assistantActing = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), assistantActing };
      session.stops.push(relay(port, { "assistant.acting": assistantActing }));
    }
    if (record.kind !== "lockscreen" && record.kind !== "home" && record.kind !== "keyboard" && apiOf(record) >= 8) {
      const fullscreen = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), fullscreen };
      session.stops.push(relay(port, { "window.fullscreen": fullscreen }));
    }
    if (
      record.kind !== "lockscreen" &&
      record.kind !== "home" &&
      record.kind !== "keyboard" &&
      apiOf(record) >= 9 &&
      record.uses.includes("computer:sessions")
    ) {
      const computer = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), computerSessions: computer };
      session.stops.push(relay(port, { "computer.sessions": computer }));
      computerSessions.frameOpened(this._visible(record));
      const visibility = effect(() => {
        computerSessions.setVisible(this._visible(record));
      });
      session.stops.push({ dispose: () => visibility.dispose() });
    }
    if (record.kind === "light" && apiOf(record) >= 10 && record.uses.includes("page")) {
      const page = /** @type {Emitter<unknown>} */ (event());
      session.events = { ...(session.events ?? {}), page };
      session.stops.push(relay(port, { "page.message": page }));
    }
    if (record.kind === "lockscreen") {
      const pin = /** @type {Emitter<unknown>} */ (event());
      const wake = /** @type {Emitter<unknown>} */ (event());
      const sleep = /** @type {Emitter<unknown>} */ (event());
      session.events = { pin, wake, sleep };
      session.stops.push(relay(port, { "lock.pin": pin, "lock.wake": wake, "lock.sleep": sleep }));
    }
    if (record.kind === "home" && apiOf(record) >= 12) {
      const pressed = /** @type {Emitter<unknown>} */ (event());
      session.events = { pressed };
      session.stops.push(relay(port, { "home.pressed": pressed }));
    }
    if (record.system === true && record.uses.includes("terminal")) {
      const events = hostTerminal.eventsOf(record.id);
      session.stops.push(relay(port, { "terminal.data": events.data, "terminal.exit": events.exit }));
    }
    this._sessions.set(record.id, session);
    return { token, scripts: hostScripts(origin, token, record.uses) };
  }

  /** Drops a frame's Port and its subscriptions when its window closes or the app goes. @param {string} id */
  forget(id) {
    const session = this._sessions.get(id);
    if (session === undefined) return;
    this._releaseKeepAwake(id);
    if (windows.fullscreen.peek() === windowId(id)) windows.exitFullscreen("app");
    this._sessions.delete(id);
    if (session.record.kind === "light") {
      const bars = { ...this.appBars.peek() };
      if (session.record.id in bars) {
        delete bars[session.record.id];
        this.appBars.value = bars;
      }
    }
    if (session.events?.computerSessions !== undefined) computerSessions.frameClosed();
    for (const stop of session.stops) try {
      stop.dispose();
    } catch {}
    // What the app left open on its Bluetooth devices (notifications) goes with its window, so a
    // device is let go 30 s later unless a workout holds it.
    if (session.record.uses.includes("bluetooth")) {
      backend().call.bluetoothAppDevices(id).then((devices) => {
        for (const device of devices) if (device.connected) backend().call.bluetoothAppDisconnect(id, device.id).catch(() => {});
      }).catch(() => {});
    }
  }

  /**
   * Passes a companion page's message to its own app, when that is open. Never logged: it is what
   * the person reads and writes.
   * @param {{ app: string, text: string }} message
   */
  _pageMessage({ app, text }) {
    const emitter = this._sessions.get(app)?.events?.page;
    if (emitter === undefined) return;
    try {
      emitter.emit(JSON.parse(text));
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

  /**
   * Keeps the workout's owner from its state, and passes the state to that app only. When the
   * workout ends (null) the app that held it still hears it.
   * @param {unknown} value
   */
  _workoutChanged(value) {
    const state = typeof value === "object" && value !== null ? /** @type {Record<string, unknown>} */ (value) : null;
    const app = state !== null && typeof state["app"] === "string" ? state["app"] : "";
    if (app.length > 0) this._workoutApp = app;
    const owner = this._workoutApp;
    if (app.length === 0) this._workoutApp = "";
    this._workout.value = /** @type {import("../../../backend/contract.ts").WorkoutState | null} */ (state);
    if (owner.length === 0) return;
    this._sessions.get(owner)?.events?.workoutState?.emit(value);
  }

  /**
   * Passes a workout's control or sample to the app that holds it, and to no other.
   * @param {"workoutControl" | "workoutSample"} key
   * @param {unknown} value
   */
  _relayWorkout(key, value) {
    if (this._workoutApp.length === 0) return;
    const emitter = key === "workoutControl" ? this._sessions.get(this._workoutApp)?.events?.workoutControl : this._sessions.get(this._workoutApp)?.events?.workoutSample;
    emitter?.emit(value);
  }

  /**
   * Passes a heart-rate notification to its sensor's owner only.
   * @param {unknown} value
   */
  _heartRate(value) {
    if (typeof value !== "object" || value === null) return;
    const app = /** @type {Record<string, unknown>} */ (value)["app"];
    if (typeof app !== "string") return;
    this._sessions.get(app)?.events?.heart?.emit(value);
  }

  /**
   * Passes a Bluetooth notification to the app that subscribed to it only, without the app field.
   * @param {unknown} value
   */
  _bluetoothValue(value) {
    if (typeof value !== "object" || value === null) return;
    const record = /** @type {Record<string, unknown>} */ (value);
    const app = record["app"];
    if (typeof app !== "string") return;
    const rest = { ...record };
    delete rest["app"];
    this._sessions.get(app)?.events?.bluetoothValue?.emit(rest);
  }

  /**
   * Passes a Bluetooth disconnect to each app using the device only, without the app field.
   * @param {unknown} value
   */
  _bluetoothDisconnected(value) {
    if (typeof value !== "object" || value === null) return;
    const record = /** @type {Record<string, unknown>} */ (value);
    const app = record["app"];
    if (typeof app !== "string") return;
    const rest = { ...record };
    delete rest["app"];
    this._sessions.get(app)?.events?.bluetoothDisconnected?.emit(rest);
  }

  /**
   * The system's Bluetooth picker over the asking app: the person picks one device, granted to the
   * app, or cancels.
   * @param {string} app
   * @param {string} appName
   * @param {{ services: string[], name?: string, namePrefix?: string, all: boolean }} filter
   * @returns {Promise<{ id: string, name: string } | null>}
   */
  pickBluetooth(app, appName, filter) {
    return bluetooth.pickForApp(app, appName, filter);
  }

  /**
   * The system's Bluetooth picker over the asking app: the person picks one heart-rate sensor, and
   * only that one is shared with the app.
   * @param {string} app
   * @param {string} appName
   */
  pickHeart(app, appName) {
    return pickHeartSheet(app, appName);
  }

  /**
   * Each app's live line as a list, for the lock and the home to draw; one per installed app.
   * @returns {Array<{ app: string, appName: string, label: string, text: string, action: { id: string, label: string } | null }>}
   */
  liveLines() {
    const records = new Map([...apps.installed.value, ...apps.shell.value].map((record) => [record.id, record]));
    /** @type {Array<{ app: string, appName: string, label: string, text: string, action: { id: string, label: string } | null }>} */
    const lines = [];
    for (const [app, state] of this._live) {
      const record = records.get(app);
      if (record !== undefined) lines.push({ app, appName: record.name, ...state });
    }
    return lines;
  }

  /**
   * A shell app's own live line, shown by the lock and the home like an installed app's. A null
   * line clears it; the action, when there is one, is called here instead of reaching a session.
   * @param {string} app
   * @param {{ label: string, text: string, action: { id: string, label: string } | null } | null} line
   * @param {(actionId: string) => void} [onAction]
   */
  setShellLive(app, line, onAction) {
    if (line === null) {
      this._live.delete(app);
      this._shellLiveActions.delete(app);
    } else {
      this._live.set(app, line);
      if (onAction === undefined) this._shellLiveActions.delete(app);
      else this._shellLiveActions.set(app, onAction);
    }
    this._liveChanged.value = this._liveChanged.peek() + 1;
  }

  /**
   * The live lines a lock or a home may draw, with the lock's privacy choice.
   * @param {boolean} allowed
   * @returns {Array<{ app: string, appName: string, label: string, text: string, action?: { id: string, label: string } }>}
   */
  _liveValue(allowed) {
    const changed = this._liveChanged.value;
    if (!Number.isFinite(changed) || !allowed) return [];
    return this.liveLines().map((line) => (line.action === null ? { app: line.app, appName: line.appName, label: line.label, text: line.text } : { ...line, action: { ...line.action } }));
  }

  /**
   * @param {string} app
   * @returns {boolean} whether a notification of that app has one to open
   */
  _opens(app) {
    return apps.byId(app) !== null || appById(app) !== null;
  }

  /** The lock's live lines when the person allows them, then how many notifications wait for each app. */
  _lockLiveValue() {
    const privacy = lockLook.privacy.value;
    return [...this._liveValue(privacy.live), ...lockNoticeLines(notifications.items.value, (app) => this._opens(app), privacy.messages === "names")];
  }

  /** The home's live lines, then the notifications that wait, so a silent one is seen and a tap opens its app. */
  _homeLiveValue() {
    return [...this._liveValue(true), ...noticeLines(notifications.items.value, (app) => this._opens(app))];
  }

  /** The running workout as the lock and the home draw it, or null. @returns {{ app: string, appName: string, kind: string, state: "recording" | "paused", title: string, figures: Array<{ label: string, value: string }> } | null} */
  _workoutValue() {
    const workout = this._workout.value;
    if (workout === null) return null;
    const record = apps.installed.value.find((candidate) => candidate.id === workout.app);
    return {
      app: workout.app,
      appName: record?.name ?? workout.app,
      kind: workout.kind,
      state: workout.state,
      title: announcedTitle(workout.title, this._announced.value, Date.now()),
      figures: workout.figures.map((figure) => ({ label: figure.label, value: figure.value })),
    };
  }

  /** Pause, resume or lap the running workout from a home. @param {"pause" | "resume" | "lap"} action @returns {Promise<boolean>} */
  async _workoutControl(action) {
    const workout = this._workout.value;
    return workout === null ? false : backend().call.workoutControl(workout.app, workout.id, action, "home");
  }

  /** Open an app's newest waiting notification. @param {string} app @returns {boolean} whether one opened */
  _openNotice(app) {
    const notice = notifications.items.value.find((item) => item.app === app && !item.answer);
    if (notice === undefined || notice.onOpen === null) return false;
    notifications.open(notice);
    return true;
  }

  /** The home's apps and its pages, as `home.apps` answers and mirrors them. */
  _homeAppsValue() {
    return { ...home.listed(), pages: home.items.value };
  }

  /**
   * Why a home may not make this change, or null when it may: an add names something a home draws,
   * and a resize takes a size the item may take.
   * @param {import("@carlos/ui/home/arrange.js").HomeChange} change
   * @returns {string | null}
   */
  _arrangeRefusal(change) {
    if (change.do === "add") {
      const id = change.id;
      const known =
        LIVE_TILES[id] !== undefined ||
        (id.startsWith("folder:")
          ? home.entries.value.some((entry) => home.unitOf(entry.id) === id)
          : home.entries.value.some((entry) => entry.id === id && home.unitOf(id) === id));
      if (!known) return "home.arrange cannot add " + id + " to a home";
    }
    if (change.do === "resize" && (change.size === undefined || !sizesOf(change.id).includes(change.size)))
      return "home.arrange cannot resize " + change.id + " to " + String(change.size);
    return null;
  }

  /**
   * Opens an app from a home as `home.open` does; throws when there is no such app or it needs a
   * newer API.
   * @param {HostSession} session
   * @param {string} method
   * @param {string} id
   */
  _homeOpen(session, method, id) {
    const record = apps.installed.value.find((candidate) => candidate.id === id && candidate.kind !== "lockscreen" && candidate.kind !== "home");
    if (appById(id) !== null) start.launch(id);
    else if (record !== undefined) {
      if (!servesApi(record)) {
        const reason = record.name + " needs api " + String(apiOf(record)) + ", but this carlOS serves api " + String(API_LEVEL);
        this._log(session, method, reason);
        throw new Error(reason);
      }
      // A home's music block shows the song that plays, so its tap opens Music at Now playing.
      if (id === "music" && player.hasTrack.value) void apps.open(id, "/now");
      else void apps.launch(id);
    } else {
      this._log(session, method, "no app " + id);
      throw new Error("carlOS has no app " + id);
    }
  }

  /**
   * The person tapped an app's live action: it reaches the app, waking its frame as another relayed
   * event does.
   * @param {string} app
   * @param {string} actionId
   */
  liveAction(app, actionId) {
    const shell = this._shellLiveActions.get(app);
    if (shell !== undefined) {
      shell(actionId);
      return;
    }
    const state = this._live.get(app);
    const label = state?.action?.id === actionId ? state.action.label : "";
    this._sessions.get(app)?.events?.live?.emit({ action: { id: actionId, label } });
  }

  /**
   * Lets an app's hold on the screen go, by its reason.
   * @param {string} id
   */
  _releaseKeepAwake(id) {
    if (!this._keepAwake.delete(id)) return;
    power.hold(false, "app:" + id);
  }

  /**
   * Tells an app that Carlos starts or stops acting in it for a task.
   * @param {string} appId
   * @param {{ task: string, acting: boolean }} payload
   */
  assistantActing(appId, payload) {
    const session = this._sessions.get(appId);
    if (session === undefined || apiOf(session.record) < 7) return;
    session.events?.assistantActing?.emit(payload);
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
    if (record.granted.includes("media")) names.push("media.now", "media.status");
    if (record.granted.includes("music:read")) names.push("music.reading");
    if (record.granted.includes("activity:read")) names.push("activity.today");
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
      calls: home.missedRows.value,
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
    // A files method asks for the folder its path is in, or for the whole home with `files:all`.
    let scope = "";
    let capability = method === "people.save" && granted.includes("people:provide") ? "people:provide" : capabilityOf(method);
    // `library:all` (a system app's) holds what `library:read` and `library:write` hold.
    if ((capability === "library:read" || capability === "library:write") && granted.includes("library:all")) capability = "library:all";
    // A transcode reads its input and writes its output by the same folder-scoped files permission.
    if (method === "media.transcode") {
      const read = readMediaTranscode(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const output = read.value.to ?? defaultTranscodeOutput(read.value.path);
      await this._filesScope(session, read.value.path, granted);
      await this._filesScope(session, output, granted);
      capability = null;
    }
    if (SCOPED_FILES.has(method)) {
      scope = await this._filesScope(session, scopedFilePath(method, args), granted);
      capability = null;
    }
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
        onOpen: () => void apps.open(session.record.id),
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
      value = { theme: look.packageTheme.value, privacy: lockLook.privacy.value, options: lockLook.options.value, pinRequired, language: language.current.value, mode: system.mode.value, now: Date.now() };
    } else if (method === "lock.lines") value = this._linesValue();
    else if (method === "lock.music") value = this._musicValue();
    else if (method === "lock.music.toggle" || method === "lock.music.next" || method === "lock.music.previous") {
      if (this._musicValue() !== null)
        if (method === "lock.music.toggle") await player.toggle();
        else if (method === "lock.music.next") player.next();
        else player.previous();
      value = this._musicValue();
    } else if (method === "lock.glance") value = this._glanceValue();
    else if (method === "lock.workout") value = this._workoutValue();
    else if (method === "lock.workout.control") {
      const workout = this._workout.value;
      value = workout === null ? false : await backend().call.workoutControl(workout.app, workout.id, /** @type {"pause" | "resume" | "lap"} */ (args[0]), "lock");
    } else if (method === "lock.live") value = this._lockLiveValue();
    else if (method === "lock.live.action") {
      this.liveAction(/** @type {string} */ (args[0]), /** @type {string} */ (args[1]));
      value = null;
    } else if (method === "lock.unlock") value = await lock.go();
    else if (method === "lock.opened") {
      lock.opened();
      value = null;
    } else if (method === "lock.shown") {
      lock.shown();
      await Promise.race([boot.whenDone(), new Promise((resolve) => setTimeout(resolve, CAP_MS))]);
      value = null;
    } else if (method === "home.info") value = this._homeInfoValue();
    else if (method === "home.lines") value = home.lines();
    else if (method === "home.apps") value = this._homeAppsValue();
    else if (method === "home.arrange") {
      const read = readChange(args[0]);
      if (read === null) {
        const reason = "home.arrange takes one change";
        this._log(session, method, reason);
        throw new Error(reason);
      }
      const reason = this._arrangeRefusal(read);
      if (reason !== null) {
        this._log(session, method, reason);
        throw new Error(reason);
      }
      value = await home.change(read, { base: home.base("package") });
    }
    else if (method === "home.music") value = home.music();
    else if (method === "home.music.toggle" || method === "home.music.next" || method === "home.music.previous") {
      if (home.music() !== null)
        if (method === "home.music.toggle") await player.toggle();
        else if (method === "home.music.next") player.next();
        else player.previous();
      value = home.music();
    } else if (method === "home.workout") value = this._workoutValue();
    else if (method === "home.workout.control") {
      value = await this._workoutControl(/** @type {"pause" | "resume" | "lap"} */ (args[0]));
    } else if (method === "home.live") value = this._homeLiveValue();
    else if (method === "home.live.action") {
      this.liveAction(/** @type {string} */ (args[0]), /** @type {string} */ (args[1]));
      value = null;
    } else if (method === "home.live.open") {
      const id = /** @type {string} */ (args[0]);
      if (!this._openNotice(id)) this._homeOpen(session, method, id);
      value = null;
    } else if (method === "home.open") {
      this._homeOpen(session, method, /** @type {string} */ (args[0]));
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
        if (route !== undefined && id !== "settings") {
          const reason = shell.name + " takes no route";
          this._log(session, method, reason);
          throw new Error(reason);
        }
        if (id === "settings") void apps.open(id, route);
        else start.launch(id);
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
      const read = readKeyboardKey(args);
      if ("error" in read) throw new Error(read.error);
      const { key, ...mods } = read.value;
      const op = /** @type {import("../lib/keyboard.js").KeyOp} */ ({ key: /** @type {import("../lib/keyboard.js").KeyName} */ (key), ...mods });
      keyboard._beforeKey();
      await keyboard._send(op);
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
    else if (method === "capture.screenshot") {
      const read = readCaptureScreenshot(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.captureScreenshot(/** @type {import("../../../backend/contract.ts").CaptureFileInput} */ (read.value));
    } else if (method === "capture.start") {
      const read = readCaptureStart(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.captureStart(/** @type {import("../../../backend/contract.ts").CaptureStartInput} */ (read.value));
    }     else if (method === "capture.stop") value = await backend().call.captureStop();
    else if (method === "capture.state") value = await backend().call.captureState();
    else if (method === "media.transcode") {
      const read = readMediaTranscode(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const output = read.value.to ?? defaultTranscodeOutput(read.value.path);
      this._transcodes.set(output, session.record.id);
      try {
        value = await backend().call.transcodeAudio(read.value.path, output);
      } finally {
        this._transcodes.delete(output);
      }
    } else if (method === "photos.scan") value = await hostMedia.scan();
    else if (method === "photos.thumbs") value = await hostMedia.thumbs(/** @type {string[]} */ (args[0]));
    else if (method === "photos.view") value = await hostMedia.view(/** @type {string} */ (args[0]));
    else if (method === "photos.delete") value = await hostMedia.remove(/** @type {string} */ (args[0]));
    else if (method === "files.places") value = await hostFiles.places();
    else if (method === "files.list") value = await hostFiles.list(/** @type {string} */ (args[0]), scope);
    else if (method === "files.createFolder") value = await hostFiles.createFolder(/** @type {string} */ (args[0]), scope);
    else if (method === "files.rename") value = await hostFiles.rename(/** @type {string} */ (args[0]), /** @type {string} */ (args[1]), scope);
    else if (method === "files.remove") value = await hostFiles.remove(/** @type {string} */ (args[0]), scope);
    else if (method === "files.move") value = await hostFiles.move(/** @type {string[]} */ (args[0]), /** @type {string} */ (args[1]));
    else if (method === "files.copy") value = await hostFiles.copy(/** @type {string[]} */ (args[0]), /** @type {string} */ (args[1]));
    else if (method === "files.read") {
      const record = /** @type {Record<string, unknown>} */ (args[0]);
      const as = record.as === "bytes" ? "bytes" : "text";
      value = await hostFiles.readFile(/** @type {string} */ (record.path), as, scope, typeof record.range === "object" && record.range !== null ? /** @type {{ offset: number, length: number }} */ (record.range) : null);
    } else if (method === "files.write") {
      const record = /** @type {Record<string, unknown>} */ (args[0]);
      value = await hostFiles.writeFile(
        /** @type {string} */ (record.path),
        typeof record.text === "string" ? record.text : null,
        typeof record.data === "string" ? record.data : null,
        scope,
        typeof record.part === "object" && record.part !== null ? /** @type {{ id: string, index: number, last: boolean }} */ (record.part) : null,
      );
    } else if (method === "files.stat") {
      const record = /** @type {Record<string, unknown>} */ (args[0]);
      value = await hostFiles.stat(/** @type {string} */ (record.path), scope);
    } else if (method === "files.storage") value = await hostFiles.storage();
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
    } else if (method === "media.queue") {
      try {
        player.setQueue(/** @type {string[]} */ (args[0]), /** @type {number} */ (args[1]));
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        this._log(session, method, reason);
        throw new Error(reason);
      }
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
    else if (method === "media.pick") {
      const read = readMediaPick(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const picked = await pickMediaSheet(session.record.id, session.record.name, read.value);
      const given = typeof picked === "object" && picked !== null ? /** @type {Record<string, unknown>} */ (picked)["items"] : [];
      /** @type {Array<Record<string, unknown>>} */
      const items = [];
      if (Array.isArray(given))
        for (const item of given) {
          if (typeof item === "object" && item !== null && !Array.isArray(item)) items.push(/** @type {Record<string, unknown>} */ (item));
        }
      const record = apps.byId(session.record.id) ?? session.record;
      let media = Array.isArray(record.media) ? [...record.media] : [];
      let added = false;
      for (const item of items) {
        const hash = typeof item.hash === "string" ? item.hash : "";
        if (!MEDIA_HASH.test(hash) || media.includes(hash)) continue;
        media.push(hash);
        added = true;
      }
      if (added) {
        if (media.length > MAX_MEDIA_HASHES) media = media.slice(media.length - MAX_MEDIA_HASHES);
        await act("apps.update", {
          id: record.id,
          choice: { granted: [...record.granted], refused: [...record.refused], media, start: record.start, notifications: record.notifications },
        });
      }
      await backend().call.libraryGrants(record.id, libraryGrantHashes(record.granted, media));
      const origin = await this._appOrigin(record.id);
      value = { items: items.map((item) => this._libraryItem(item, origin)) };
    } else if (method === "library.list") {
      const read = readLibraryList(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await this._syncLibraryGrants(session.record.id);
      const list = await backend().call.libraryList(read.value);
      const origin = await this._appOrigin(session.record.id);
      value = { ...list, items: list.items.map((item) => this._libraryItem(/** @type {Record<string, unknown>} */ (/** @type {unknown} */ (item)), origin)) };
    } else if (method === "library.search") {
      const read = readLibrarySearch(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await this._syncLibraryGrants(session.record.id);
      const items = await backend().call.librarySearch(read.value.query, read.value.limit);
      const origin = await this._appOrigin(session.record.id);
      value = items.map((item) => this._libraryItem(/** @type {Record<string, unknown>} */ (/** @type {unknown} */ (item)), origin));
    } else if (method === "library.get") {
      const read = readLibraryGet(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await this._syncLibraryGrants(session.record.id);
      const item = "path" in read.value ? await backend().call.libraryLookup(read.value.path) : await backend().call.libraryGet(read.value.hash);
      const origin = await this._appOrigin(session.record.id);
      value = item === null ? null : this._libraryItem(/** @type {Record<string, unknown>} */ (/** @type {unknown} */ (item)), origin);
    } else if (method === "library.thumbs") {
      const read = readLibraryThumbs(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const thumbs = await backend().call.libraryThumbs(read.value.hashes);
      value = { thumbs: thumbs.map((thumb) => ({ hash: thumb.name, data: thumb.data })) };
    } else if (method === "library.update") {
      const read = readLibraryUpdate(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await this._syncLibraryGrants(session.record.id);
      const item = await backend().call.libraryUpdate(read.value.hash, read.value.fields);
      const origin = await this._appOrigin(session.record.id);
      value = this._libraryItem(/** @type {Record<string, unknown>} */ (/** @type {unknown} */ (item)), origin);
    } else if (method === "library.scan") {
      await this._syncLibraryGrants(session.record.id);
      value = await backend().call.libraryScan();
    } else if (method === "library.transcript") {
      const read = readLibraryTranscript(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      await this._syncLibraryGrants(session.record.id);
      value = await backend().call.libraryTranscript(read.value.hash);
    } else if (method === "library.transcribe") {
      const read = readLibraryTranscribe(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.transcribeItem(read.value.hash);
    } else if (method === "library.transcribeState") value = await backend().call.transcribeState();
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
    } else if (method === "workout.start") {
      const read = readWorkoutStart(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      if (windows.front.value !== windowId(session.record.id)) {
        const reason = session.record.name + " may only start a workout while it is in front";
        this._log(session, method, reason);
        throw new Error(reason);
      }
      value = await backend().call.workoutStart(session.record.id, /** @type {import("../../../backend/contract.ts").WorkoutKind} */ (read.value.kind), read.value.gps, read.value.heart);
    } else if (method === "workout.update") {
      const read = readWorkoutUpdate(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.workoutUpdate(session.record.id, read.value.id, read.value.title, read.value.figures);
    } else if (method === "workout.pause" || method === "workout.resume" || method === "workout.lap" || method === "workout.end") {
      const id = /** @type {{ id: string }} */ (args[0]).id;
      const action = /** @type {"pause" | "resume" | "lap" | "end"} */ (method.slice("workout.".length));
      value = await backend().call.workoutControl(session.record.id, id, action, "app");
    } else if (method === "workout.samples") {
      const read = readWorkoutSamples(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.workoutSamples(session.record.id, read.value.id, read.value.since);
    } else if (method === "workout.announce") {
      const read = readWorkoutAnnounce(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.workoutAnnounce(session.record.id, read.value.id, read.value.text);
    } else if (method === "workout.state") value = await backend().call.workoutState();
    else if (method === "activity.today") value = await backend().call.activityToday();
    else if (method === "activity.days") {
      const read = readActivityDays(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.activityDays(read.value.from, read.value.to);
    } else if (method === "heart.pick") value = await this.pickHeart(session.record.id, session.record.name);
    else if (method === "heart.connect") {
      const read = readHeartConnect(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.heartConnect(session.record.id, read.value.device);
    } else if (method === "heart.disconnect") {
      const read = readHeartDisconnect(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const owned = await backend().call.heartDevices(session.record.id);
      value = owned.some((device) => device.id === read.value.device) ? await backend().call.heartDisconnect(read.value.device) : false;
    } else if (method === "heart.devices") value = await backend().call.heartDevices(session.record.id);
    else if (method === "bluetooth.pick") {
      const read = readBluetoothPick(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const picked = await this.pickBluetooth(session.record.id, session.record.name, read.value);
      if (picked === null) value = { device: null };
      else {
        const services = [...new Set([...read.value.services, ...read.value.optionalServices])];
        const granted = await backend().call.bluetoothAppGrant(session.record.id, picked.id, picked.name, services);
        const device = granted.find((entry) => entry.id.toLowerCase() === picked.id.toLowerCase());
        value = { device: { id: picked.id, name: device?.name ?? picked.name, services: device?.services ?? services } };
      }
    } else if (method === "bluetooth.devices") {
      const read = readBluetoothDevices(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.bluetoothAppDevices(session.record.id);
    } else if (method === "bluetooth.connect") {
      const read = readBluetoothConnect(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.bluetoothAppConnect(session.record.id, read.value.device);
    } else if (method === "bluetooth.disconnect") {
      const read = readBluetoothDisconnect(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.bluetoothAppDisconnect(session.record.id, read.value.device);
    } else if (method === "bluetooth.forget") {
      const read = readBluetoothForget(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const ok = await backend().call.bluetoothAppForget(session.record.id, read.value.device);
      value = { ok, reason: ok ? "" : "not granted" };
    } else if (method === "bluetooth.read") {
      const read = readBluetoothRead(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.bluetoothAppRead(session.record.id, read.value.device, read.value.service, read.value.characteristic);
    } else if (method === "bluetooth.write") {
      const read = readBluetoothWrite(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.bluetoothAppWrite(session.record.id, read.value.device, read.value.service, read.value.characteristic, read.value.value, read.value.response);
    } else if (method === "bluetooth.notify") {
      const read = readBluetoothNotify(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await backend().call.bluetoothAppNotify(session.record.id, read.value.device, read.value.service, read.value.characteristic, read.value.on);
    } else if (method === "live.set") {
      const read = readLive(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      if (read.value === null) this._live.delete(session.record.id);
      else this._live.set(session.record.id, read.value);
      this._liveChanged.value += 1;
      value = true;
    } else if (method === "tasks.contribute") {
      const read = readContribute(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      const app = session.record.id;
      await contributedModel.removeAll({ app });
      if (read.value.length > 0) await contributedModel.addMany(read.value.map((task) => ({ ...task, app })));
      value = true;
    } else if (method === "tasks.contributed") {
      const rows = await contributedModel.getAll({ where: { app: session.record.id }, order: [{ field: "created", direction: "asc" }] });
      value = {
        tasks: rows.map((row) => ({
          id: String(row.ref),
          title: String(row.title),
          due: typeof row.due === "string" ? row.due : null,
          note: typeof row.note === "string" ? row.note : null,
          route: typeof row.route === "string" ? row.route : null,
          done: row.done === true,
        })),
      };
    } else if (method === "computer.computers") value = await computerSessions.listComputers();
    else if (method === "computer.sessions") {
      const read = readComputerSessions(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.sessions(read.value.computer);
    } else if (method === "computer.transcript") {
      const read = readComputerTranscript(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.transcript(read.value);
    } else if (method === "computer.send") {
      const read = readComputerSend(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.send(read.value);
    } else if (method === "computer.answer") {
      const read = readComputerAnswer(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.answer(read.value);
    } else if (method === "computer.approval") {
      const read = readComputerApproval(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.approval(read.value);
    } else if (method === "computer.suggest") {
      const read = readComputerSuggest(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.suggest(read.value);
    } else if (method === "computer.command") {
      const read = readComputerCommand(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.command(read.value);
    } else if (method === "computer.offers") {
      const read = readComputerOffers(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.offers(read.value);
    } else if (method === "computer.page") {
      const read = readComputerPage(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.page(read.value);
    } else if (method === "computer.item") {
      const read = readComputerItem(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.item(read.value);
    } else if (method === "computer.start") {
      const read = readComputerStart(args);
      if ("error" in read) {
        this._log(session, method, read.error);
        throw new Error(read.error);
      }
      value = await computerSessions.startOn(read.value);
    } else if (method === "page.open") {
      if (session.record.page === undefined) {
        const reason = session.record.name + " names no page in its record";
        this._log(session, method, reason);
        throw new Error(reason);
      }
      // null as it always was; false says this carlOS can never open one, so the app can say so.
      value = await companions.keep(session.record.id) ? null : false;
    } else if (method === "page.send") {
      const read = readPageSend(args);
      if ("error" in read) throw new Error(read.error);
      value = await companions.send(session.record.id, read.value);
    } else if (method === "page.close") {
      await companions.drop(session.record.id);
      value = null;
    } else if (method === "system.battery") value = device.now("battery");
    else if (method === "system.network") value = { online: device.online.value, wifi: device.wifi.value, cell: device.cell.value };
    else if (method === "window.setTitle") {
      windows.setTitle(windowId(session.record.id), /** @type {string} */ (args[0]).trim());
      value = null;
    } else if (method === "window.fullscreen") {
      const id = windowId(session.record.id);
      if (windows.front.value !== id) {
        const reason = session.record.name + " may only go fullscreen while it is in front";
        this._log(session, method, reason);
        throw new Error(reason);
      }
      windows.setFullscreen(id, /** @type {boolean} */ (args[0]));
      value = true;
    } else if (method === "window.keepAwake") {
      const on = /** @type {boolean} */ (args[0]);
      const id = session.record.id;
      if (on && windows.front.peek() === windowId(id)) {
        this._keepAwake.add(id);
        power.hold(true, "app:" + id);
      } else this._releaseKeepAwake(id);
      value = true;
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
      const fitness = fitnessModel(plan.model);
      const app = session.record.id;
      let payload = plan.payload;
      if (fitness !== null && plan.capability === "fitness:write") {
        const box = typeof payload === "object" && payload !== null ? /** @type {Record<string, unknown>} */ (payload) : {};
        const action = typeof box["action"] === "string" ? box["action"] : "";
        const inner = typeof box["payload"] === "object" && box["payload"] !== null ? /** @type {Record<string, unknown>} */ (box["payload"]) : null;
        if ((action === "MODEL:EDIT" || action === "MODEL:REMOVE") && inner !== null) {
          const existing = await worker.request(plan.name, { action: "MODEL:GET", model: plan.model, payload: { id: inner["id"] } });
          if (!rowOwned(existing, app)) {
            const reason = "an app changes only its own " + plan.model + " rows";
            this._log(session, "stores.request", reason);
            return frame(false, reason);
          }
        }
        if (action === "MODEL:REMOVE_MANY" && inner !== null) {
          const restricted = restrictRemove(inner, app);
          if ("error" in restricted) {
            this._log(session, "stores.request", restricted.error);
            return frame(false, restricted.error);
          }
          payload = { ...box, payload: restricted.value };
        } else if (inner !== null) {
          const stamped = stampWrite(plan.model, action, inner, app);
          if ("error" in stamped) {
            this._log(session, "stores.request", stamped.error);
            return frame(false, stamped.error);
          }
          payload = { ...box, payload: stamped.value };
        } else if (plan.name === "store.addMany" && Array.isArray(box["rows"])) {
          const rows = box["rows"].filter((row) => typeof row === "object" && row !== null).map((row) => ({ .../** @type {Record<string, unknown>} */ (row), app }));
          payload = { ...box, rows };
        }
      }
      let answer = await worker.request(plan.name, payload);
      if (fitness !== null && plan.capability === "fitness:read") answer = filterRows(plan.model, answer, scopeOf(apps.byId(app) ?? session.record, "fitness:read"));
      this._log(session, "stores.request", "");
      return frame(true, answer);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this._log(session, "stores.request", reason);
      return frame(false, reason);
    }
  }

  /**
   * A Light app frame's report of its own ground and any bars colours it declares. Kept on
   * `appBars` for the window to put on its frame; other frames' reports are ignored.
   * @param {HostSession} session
   * @param {Record<string, unknown>} frame
   * @returns {boolean} whether the frame was a bars report
   */
  _bars(session, frame) {
    if (frame.kind !== "bars") return false;
    if (session.record.kind === "light") {
      const clean = (/** @type {unknown} */ value) => (typeof value === "string" && value.length <= 128 && !/[;{}<>]/.test(value) ? value.trim() : "");
      const top = clean(frame.top);
      const end = clean(frame.end);
      const next = { ...this.appBars.peek() };
      if (top.length === 0 && end.length === 0) delete next[session.record.id];
      else next[session.record.id] = { top, end };
      this.appBars.value = next;
    }
    return true;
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
    if (this._bars(session, frame)) return;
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
    if (this._bars(session, /** @type {Record<string, unknown>} */ (frame))) return;
    session.deliver(frame);
  }

  /** The app's own origin (with a trailing slash), or "" when it has none. @param {string} id @returns {Promise<string>} */
  async _appOrigin(id) {
    try {
      const origin = await apps.originOf(id);
      return typeof origin === "string" && origin.length > 0 ? origin.replace(/\/?$/, "/") : "";
    } catch {
      return "";
    }
  }

  /**
   * An item with the address on the app's own origin that streams it.
   * @param {Record<string, unknown>} item
   * @param {string} origin
   * @returns {Record<string, unknown>}
   */
  _libraryItem(item, origin) {
    const hash = typeof item.hash === "string" ? item.hash : "";
    const base = origin.length > 0 ? origin : "/";
    return { ...item, url: base + ".carlos/media/" + hash };
  }

  /**
   * The folder a files call is scoped to, after the broker allowed it: the home with `files:all`,
   * else the folder the path's first part names with its permission. A path no granted folder
   * covers is refused as `<app> may not use <path>`.
   * @param {HostSession} session
   * @param {string} path
   * @param {string[]} granted
   * @returns {Promise<string>}
   */
  async _filesScope(session, path, granted) {
    const name = session.record.name;
    if (granted.includes("files:all")) {
      if (await permissions.request({ app: session.record.id, permission: "files:all" })) return "";
      throw new Error(name + " may not use " + path);
    }
    const permission = filePermissionOf(path);
    const scope = permission === null ? null : fileScopeOf(permission);
    if (permission === null || scope === null) throw new Error(name + " may not use " + path);
    if (!(await permissions.request({ app: session.record.id, permission }))) throw new Error(name + " may not use " + path);
    if (scope.length === 0) throw new Error(name + " may not use " + path);
    return scope;
  }

  /**
   * Tell the backend what an app may read now: any hash with `library:read` or `library:all`, and
   * the hashes `media.pick` shared with it.
   * @param {string} id
   * @returns {Promise<void>}
   */
  async _syncLibraryGrants(id) {
    const record = apps.byId(id);
    if (record === null) return;
    const media = Array.isArray(record.media) ? record.media : [];
    await backend().call.libraryGrants(id, libraryGrantHashes(record.granted, media));
  }

  /**
   * Pass a sessions-cache change to the apps that declare `computer:sessions` and hold it.
   * @param {unknown} value
   */
  _computerSessionsChanged(value) {
    for (const session of this._sessions.values()) {
      if (apiOf(session.record) < 9) continue;
      if (!session.record.uses.includes("computer:sessions")) continue;
      const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
      if (!granted.includes("computer:sessions")) continue;
      session.events?.computerSessions?.emit(value);
    }
  }

  /**
   * Pass a library scan to the apps that may read the library, and to no other.
   * @param {unknown} value
   */
  _libraryChanged(value) {
    for (const session of this._sessions.values()) {
      if (apiOf(session.record) < 6) continue;
      const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
      if (granted.includes("library:read") || granted.includes("library:all")) session.events?.libraryChanged?.emit(value);
    }
  }

  /**
   * Pass a transcription job's progress to the apps that may read the library, and to no other.
   * @param {unknown} value
   */
  _transcribeChanged(value) {
    for (const session of this._sessions.values()) {
      if (apiOf(session.record) < 6) continue;
      const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
      if (granted.includes("library:read") || granted.includes("library:all")) session.events?.transcribe?.emit(value);
    }
  }

  /**
   * Pass a screen recording's state to the apps allowed to record the screen, and no other.
   * @param {unknown} value
   */
  _captureChanged(value) {
    for (const session of this._sessions.values()) {
      if (apiOf(session.record) < 6) continue;
      const granted = apps.byId(session.record.id)?.granted ?? session.record.granted;
      if (granted.includes("screen")) session.events?.captureState?.emit(value);
    }
  }

  /**
   * Pass a transcode's progress to the app whose job it is, and to no other.
   * @param {unknown} value
   */
  _transcodeChanged(value) {
    const record = typeof value === "object" && value !== null ? /** @type {Record<string, unknown>} */ (value) : {};
    const output = typeof record["output"] === "string" ? record["output"] : "";
    if (output.length === 0) return;
    const app = this._transcodes.get(output);
    if (app === undefined) return;
    const session = this._sessions.get(app);
    if (session === undefined || apiOf(session.record) < 6) return;
    session.events?.transcodeState?.emit(value);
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
