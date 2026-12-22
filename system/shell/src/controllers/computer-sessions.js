/**
 * @file The paired computers' lightcode sessions: one sealed `hostSessions` client per pairing,
 * foreground polling of each computer's snapshot and of the open session's transcript rows, a
 * per-computer cache in the page's storage for out-of-reach views, and the answers the
 * `computer.computers`, `computer.sessions` and `computer.transcript` host API calls return.
 */
import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import { hostSessions } from "@carlos/ai";
import { isNative } from "../lib/backend/index.js";
import { relayFetch } from "../lib/carlos-relay.js";
import apps from "./apps.js";
import carlosAi from "./carlos-ai.js";
import lock from "./lock.js";
import notifications from "./notifications.js";
import power from "./power.js";
import device from "./device.js";
import {
  NOTIFIED_STORAGE,
  NOTIFY_FINISHED_KEY,
  MAX_NOTIFIED,
  failedNotice,
  failedNoticeKey,
  finishedNotice,
  finishedNoticeKey,
  finishedTurnBetween,
  noticeRoute,
  requestNoticeKey,
  waitingNotice,
} from "../lib/computer-sessions.js";
import {
  cachedComputerSessionRows,
  cachedComputerSessions,
  pairedComputers,
  pairingIdOf,
  phoneKey,
  saveComputerSessionRows,
  saveComputerSessions,
} from "../lib/carlos-keys.js";
import journal from "./journal.js";
import { endpointsOf, localLinkUp, noteAppReturned, noteNetworkChanged, registerEndpoints, routeFetchFor } from "../lib/host-routes.js";

/** @import { HostNotices, HostRequest, HostRow, HostSessionLimit, HostSessionSummary, HostSessions } from "@carlos/ai" */
/** @import { KeyPair } from "@carlos/pair" */
/** @import { PairedSessionOptions } from "@carlos/ai" */
/** @import { ComputerRowsCache, ComputerRowsWindow, ComputerSessionsCache, PairingRecord } from "../lib/carlos-keys.js" */

/** @typedef {(options: PairedSessionOptions) => HostSessions} SessionsClientFactory */
/** @typedef {{ id: string, name: string, online: boolean, lastSeenMs: number, error: string, sessions: (HostSessionSummary & { computer: string })[], requests: (HostRequest & { computer: string })[], limits: HostSessionLimit[] }} ComputerView */
/** @typedef {{ read: (id: string) => Promise<ComputerSessionsCache | null>, save: (value: ComputerSessionsCache) => Promise<void>, touch?: (id: string, ms: number) => Promise<void> }} SessionsCache */
/** @typedef {{ read: (id: string) => Promise<ComputerRowsCache | null>, save: (id: string, rows: ComputerRowsCache) => Promise<void> }} RowsCache */
/** @typedef {{ sessions: SessionsCache, rows: RowsCache }} SessionStores */
/** @typedef {{ setTimeout: (fn: () => void, ms: number) => unknown, clearTimeout: (handle: unknown) => void, now: () => number }} Timers */
/** @typedef {{ target: string, revision: number, seq: number, window: (ComputerRowsWindow & { syncedAt: number }) | null, inFlight: Promise<unknown> | null, timer: unknown | null, ended: boolean, lastError: string }} RowWatcher */
/** @typedef {{
 *   id: string,
 *   pairing: PairingRecord,
 *   client: HostSessions | null,
 *   noticeSessions?: HostNotices["sessions"],
 *   timer: unknown | null,
 *   inFlight: Promise<boolean> | null,
 *   online: boolean,
 *   error: string,
 *   lastSeenMs: number,
 *   syncedAt: number,
 *   sessions: (HostSessionSummary & { computer?: string })[],
 *   requests: (HostRequest & { computer?: string })[],
 *   limits: HostSessionLimit[],
 *   rows: Map<string, ComputerRowsWindow & { syncedAt: number }>,
 *   watchers: Map<string, RowWatcher>,
 *   backoff: number,
 *   nextAttemptMs: number,
 *   savedKey: string,
 *   savedMs: number,
 *   closed: boolean,
 * }} ComputerState */
/** @typedef {{
 *   makeClient?: SessionsClientFactory,
 *   pairings?: () => Promise<PairingRecord[]>,
 *   phoneKey?: () => Promise<KeyPair>,
 *   stores?: SessionStores,
 *   timers?: Timers,
 * }} Options */
/** @typedef {{ app?: () => { id: string, name: string, uses: string[], granted: string[] } | null, finished?: () => boolean, notify?: (options: import("./notifications.js").NoticeOptions) => string, notified?: { read: () => string[], save: (keys: string[]) => void } }} NotifyOptions */
/** @typedef {Options & NotifyOptions} AllOptions */
/** @typedef {() => { id: string, name: string, uses: string[], granted: string[] } | null} AppRecordGetter */

const LIST_MS = 15000;
const SESSION_MS = 10000;
const BACKGROUND_MS = 30000;
const BACKGROUND_HIDDEN_MS = 120000;
const BACKOFF_MS = [5000, 15000, 30000];
const LIVE_ROWS_MS = 2500;
const IDLE_ROWS_MS = 10000;
const CACHE_SAVE_MS = 60000;
const ROWS_LIMIT = 200;

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** @returns {SessionStores} */
const defaultStores = () => ({
  sessions: {
    read: (id) => cachedComputerSessions(id),
    save: (value) => saveComputerSessions(value),
  },
  rows: {
    read: (id) => cachedComputerSessionRows(id),
    save: (id, rows) => saveComputerSessionRows(id, rows),
  },
});

/** @returns {Timers} */
const defaultTimers = () => ({
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (handle) => clearTimeout(/** @type {ReturnType<typeof setTimeout>} */ (handle)),
  now: () => Date.now(),
});

/** @returns {{ read: () => string[], save: (keys: string[]) => void }} */
const defaultNotified = () => ({
  read: () => {
    try {
      const raw = globalThis.localStorage?.getItem(NOTIFIED_STORAGE) ?? "";
      const parsed = raw.length > 0 ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((key) => typeof key === "string") : [];
    } catch {
      return [];
    }
  },
  save: (keys) => {
    try {
      globalThis.localStorage?.setItem(NOTIFIED_STORAGE, JSON.stringify(keys.slice(-MAX_NOTIFIED)));
    } catch {}
  },
});

/** @returns {boolean} */
const defaultFinished = () => {
  try {
    return globalThis.localStorage?.getItem(NOTIFY_FINISHED_KEY) === "on";
  } catch {
    return false;
  }
};

/** @param {unknown} value @returns {{ revision: number, seq: number, rows: HostRow[], hasMore: boolean, lastRowId: string }} */
const publicWindow = (value) => {
  const record = /** @type {Record<string, unknown>} */ (value);
  return {
    revision: Number(record["revision"]) || 0,
    seq: Number(record["seq"]) || 0,
    rows: Array.isArray(record["rows"]) ? /** @type {HostRow[]} */ (record["rows"]) : [],
    hasMore: record["hasMore"] === true,
    lastRowId: typeof record["lastRowId"] === "string" ? record["lastRowId"] : "",
  };
};

class ComputerSessions extends Controller {
  /** The cached computers with their sessions and requests, as the host API returns them. @type {import("@lightstart/light/signals").Signal<ComputerView[]>} */
  computers = signal(/** @type {ComputerView[]} */ ([]));
  /** Bumped whenever the cached sessions, requests, reachability or row windows change. @type {import("@lightstart/light/signals").Signal<number>} */
  changed = signal(0);

  _active = false;
  _visible = true;
  _frames = 0;
  _connected = false;
  /** @type {Map<string, ComputerState>} */
  _states = new Map();
  /** @type {Promise<void> | null} */
  _syncing = null;
  /** @type {SessionsClientFactory} */
  _makeClient = (options) => hostSessions(options);
  /** @type {(() => Promise<PairingRecord[]>) | null} */
  _pairingsFn = null;
  /** @type {(() => Promise<KeyPair>) | null} */
  _phoneKeyFn = null;
  /** @type {SessionStores} */
  _stores = defaultStores();
  /** @type {Timers} */
  _timers = defaultTimers();
  /** @type {AppRecordGetter} */
  _app = () => apps.byId("lightcode");
  /** @type {() => boolean} */
  _finished = defaultFinished;
  /** @type {(options: import("./notifications.js").NoticeOptions) => string} */
  _notifyFn = (options) => notifications.notify(options);
  /** @type {{ read: () => string[], save: (keys: string[]) => void }} */
  _notifiedStore = defaultNotified();
  /** @type {Set<string> | null} */
  _notified = null;
  /** @type {string[]} */
  _notifiedOrder = [];
  _background = false;
  /** @type {unknown | null} */
  _backgroundTimer = null;
  _backgroundBusy = false;

  constructor() {
    super("computer-sessions");
  }

  /**
   * Replace how the controller finds pairings, the phone's key, its sessions client, its caches,
   * its clock/timers, the installed app record, the finished-turn setting, its notifier and its
   * persisted deduplication keys, for a test.
   * @param {AllOptions} [options]
   * @returns {this}
   */
  use(options = {}) {
    if (options.makeClient !== undefined) this._makeClient = options.makeClient;
    if (options.pairings !== undefined) this._pairingsFn = options.pairings;
    if (options.phoneKey !== undefined) this._phoneKeyFn = options.phoneKey;
    if (options.stores !== undefined) this._stores = options.stores;
    if (options.timers !== undefined) this._timers = options.timers;
    if (options.app !== undefined) this._app = options.app;
    if (options.finished !== undefined) this._finished = options.finished;
    if (options.notify !== undefined) this._notifyFn = options.notify;
    if (options.notified !== undefined) {
      this._notifiedStore = options.notified;
      this._notified = null;
      this._notifiedOrder = [];
    }
    return this;
  }

  connected() {
    this._connected = true;
    const installed = effect(() => {
      apps.installed.value;
      void this._updateBackground();
    });
    const pairings = effect(() => {
      carlosAi.pairingsVersion.value;
      void this._updateBackground();
    });
    let screenOn = power.screenOn.peek();
    let locked = lock.locked.peek();
    const screenChanges = effect(() => {
      const nowOn = power.screenOn.value;
      const nowLocked = lock.locked.value;
      if (nowOn === screenOn && nowLocked === locked) return;
      const woke = (nowOn && !screenOn) || (locked && !nowLocked);
      screenOn = nowOn;
      locked = nowLocked;
      if (woke) this._backgroundNow();
      else this._rescheduleBackground();
    });
    let network = device.readings.network.value;
    const networkChanges = effect(() => {
      const next = device.readings.network.value;
      if (next === network) return;
      network = next;
      noteNetworkChanged();
    });
    this.$own(() => {
      this._connected = false;
      this._active = false;
      this._visible = true;
      installed.dispose();
      pairings.dispose();
      screenChanges.dispose();
      networkChanges.dispose();
      this._stopBackground();
      for (const state of this._states.values()) this._stopState(state);
    });
    void this._updateBackground();
    return null;
  }

  /** @returns {{ id: string, name: string, uses: string[], granted: string[] } | null} */
  _appRecord() {
    try {
      return this._app();
    } catch {
      return null;
    }
  }

  /** Whether the installed lightcode app declares and holds `computer:sessions`. @returns {boolean} */
  _granted() {
    const record = this._appRecord();
    return record !== null && record.uses.includes("computer:sessions") && record.granted.includes("computer:sessions");
  }

  /** @returns {void} */
  _stopBackground() {
    this._background = false;
    if (this._backgroundTimer !== null) this._timers.clearTimeout(this._backgroundTimer);
    this._backgroundTimer = null;
  }

  /** Poll only while an app has access to a paired computer. @returns {Promise<void>} */
  async _updateBackground() {
    const listed = await this._readPairings();
    if (!this._granted() || listed.length === 0) {
      this._stopBackground();
      return;
    }
    if (!this._background) {
      this._background = true;
      await this._sync();
      if (!this._granted()) {
        this._stopBackground();
        return;
      }
      void this._backgroundTick();
      return;
    }
    if (this._backgroundTimer === null && !this._backgroundBusy) this._scheduleBackground();
  }

  /** @returns {void} */
  _scheduleBackground() {
    if (!this._background || this._backgroundTimer !== null) return;
    this._backgroundTimer = this._timers.setTimeout(() => {
      this._backgroundTimer = null;
      void this._backgroundTick();
    }, this._backgroundDelay());
  }

  /** The background poll's gap: 30 s with the screen on, 120 s when it is off or locked. @returns {number} */
  _backgroundDelay() {
    return power.screenOn.value && !lock.locked.value ? BACKGROUND_MS : BACKGROUND_HIDDEN_MS;
  }

  /** Move the background timer to the current cadence without an extra pass. @returns {void} */
  _rescheduleBackground() {
    if (!this._background) return;
    if (this._backgroundTimer !== null) {
      this._timers.clearTimeout(this._backgroundTimer);
      this._backgroundTimer = null;
    }
    if (!this._backgroundBusy) this._scheduleBackground();
  }

  /** One background pass now, on screen-on or unlock. @returns {void} */
  _backgroundNow() {
    if (!this._background) return;
    if (this._backgroundTimer !== null) {
      this._timers.clearTimeout(this._backgroundTimer);
      this._backgroundTimer = null;
    }
    if (!this._backgroundBusy) void this._backgroundTick();
  }

  /** Read only notices while locked. @returns {Promise<void>} */
  async _backgroundTick() {
    if (!this._background || this._backgroundBusy) return;
    if (!this._granted()) {
      this._stopBackground();
      return;
    }
    const locked = lock.locked.peek();
    this._backgroundBusy = true;
    try {
      if (!locked) await this._sync();
      if (this._states.size === 0) {
        this._stopBackground();
        return;
      }
      for (const state of this._states.values()) {
        if (!this._granted() || lock.locked.peek() !== locked) break;
        if (state.closed) continue;
        if (locked) await this._checkNotices(state);
        else await this._refreshSnapshot(state, false);
      }
    } finally {
      this._backgroundBusy = false;
    }
    if (locked && !lock.locked.peek()) this._backgroundNow();
    else this._scheduleBackground();
  }

  /** @param {ComputerState} state */
  async _checkNotices(state) {
    const client = state.client;
    if (client?.notices === undefined || state.inFlight !== null) return;
    let notices;
    try {
      notices = await client.notices();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return;
    }
    if (notices === null || state.closed || !lock.locked.peek()) return;
    this._announce(state, state.noticeSessions ?? state.sessions, notices.sessions, notices.requests);
    state.noticeSessions = notices.sessions;
  }

  /** Start foreground polling for an app frame that declares `computer:sessions`. @param {boolean} [visible] @returns {void} */
  frameOpened(visible = true) {
    this._frames += 1;
    this.setVisible(visible);
    this.activate();
  }

  /** Stop foreground polling when the last app frame closes. @returns {void} */
  frameClosed() {
    this._frames = Math.max(0, this._frames - 1);
    if (this._frames === 0) {
      this._visible = true;
      this.deactivate();
    }
  }

  /**
   * The app frame that sees the sessions is visible or hidden: while hidden, no foreground
   * snapshot or row timers run; when it returns, refresh at once and resume.
   * @param {boolean} visible
   * @returns {void}
   */
  setVisible(visible) {
    if (this._visible === visible) return;
    this._visible = visible;
    if (!visible) {
      for (const state of this._states.values()) {
        this._clearSnapshotTimer(state);
        for (const watcher of state.watchers.values()) this._clearRowTimer(watcher);
      }
      return;
    }
    if (!this._active) return;
    for (const id of this._states.keys()) noteAppReturned(id);
    void this._sync().then(() => {
      if (!this._active || !this._visible) return;
      for (const state of this._states.values()) {
        if (state.closed) continue;
        noteAppReturned(state.id);
        void this._refreshSnapshot(state, false).finally(() => {
          if (this._active && this._visible) this._scheduleSnapshot(state);
        });
        this._resumeRows(state);
      }
    });
  }

  /** Start foreground polling now (also called by the host API methods). @returns {void} */
  activate() {
    if (this._active) return;
    this._active = true;
    if (!this._visible) return;
    void this._sync().then(() => {
      if (!this._active || !this._visible) return;
      for (const state of this._states.values()) {
        this._scheduleSnapshot(state);
        this._resumeRows(state);
      }
    });
  }

  /** Stop all polling timers; cached data stays for the next release. @returns {void} */
  deactivate() {
    this._active = false;
    for (const state of this._states.values()) {
      this._clearSnapshotTimer(state);
      for (const watcher of state.watchers.values()) this._clearRowTimer(watcher);
    }
  }

  /**
   * The paired computers known to the shell, with their reachability and last seen time.
   * @returns {Promise<Array<{ id: string, name: string, online: boolean, lastSeenMs: number, error: string }>>}
   */
  async listComputers() {
    await this._sync();
    return [...this._states.values()].map((state) => ({
      id: state.id,
      name: state.pairing.hostName,
      online: state.online,
      lastSeenMs: state.lastSeenMs,
      error: state.error,
    }));
  }

  /**
   * The cached computers' sessions and requests, refreshed when a computer answers.
   * @param {string} [computer]
   * @returns {Promise<{ computers: ComputerView[], generatedMs: number }>}
   */
  async sessions(computer) {
    await this._sync();
    if (!this._active) this._active = true;
    const states =
      computer === undefined
        ? [...this._states.values()]
        : [...this._states.values()].filter((state) => state.id === computer);
    await Promise.all(states.map((state) => this._refreshSnapshot(state, false)));
    for (const state of states) this._scheduleSnapshot(state);
    return { computers: states.map((state) => this._view(state)), generatedMs: this._timers.now() };
  }

  /**
   * One page of a session's transcript rows, fetched from the host or read from cache when the
   * computer is out of reach; live sessions are watched and polled while the view is open.
   * @param {{ computer: string, target: string, before?: string, limit?: number }} request
   * @returns {Promise<{ revision: number, seq: number, rows: HostRow[], hasMore: boolean, lastRowId: string }>}
   */
  async transcript(request) {
    const { computer, target, before, limit } = request;
    await this._sync();
    const state = this._states.get(computer);
    if (state === undefined) throw new Error("no paired computer " + computer);
    if (!this._active) this._active = true;
    const now = this._timers.now();
    if (state.syncedAt === 0 || now - state.syncedAt >= LIST_MS) await this._refreshSnapshot(state, false);
    if (before !== undefined) {
      if (!state.online) throw new Error(state.error.length > 0 ? state.error : "The computer is not reachable.");
      const client = await this._clientFor(state);
      const page = await client.rows(target, { before, limit });
      return publicWindow(page);
    }
    const watcher = this._watcherFor(state, target);
    const cached = watcher.window ?? state.rows.get(target) ?? null;
    if (!state.online) {
      if (cached !== null) return publicWindow(cached);
      throw new Error(state.error.length > 0 ? state.error : "The computer is not reachable.");
    }
    try {
      await this._refreshRows(state, watcher);
    } catch (error) {
      if (cached !== null) return publicWindow(cached);
      throw error;
    }
    this._scheduleRows(state, watcher);
    const current = watcher.window;
    if (current === null) throw new Error("The computer sent no rows.");
    return publicWindow(current);
  }

  /**
   * Send the person's message to a session, then refresh that computer's snapshot and the
   * session's rows. A computer that is out of reach refuses with its name and "is out of reach".
   * @param {{ computer: string, target: string, text: string }} request
   * @returns {Promise<{ delivered: boolean, queued: boolean, why: string }>}
   */
  async send(request) {
    const { computer, target, text } = request;
    return this._act(computer, target, async (client) => {
      const answer = await client.send(target, text);
      return { delivered: answer.delivered === true, queued: answer.queued === true, why: answer.why };
    });
  }

  /**
   * Answer an open request on a session, then refresh that computer's snapshot and the session's
   * rows. A computer that is out of reach refuses with its name and "is out of reach".
   * @param {{ computer: string, target: string, id: string, state?: "answered" | "cancelled", choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }} request
   * @returns {Promise<{ ok: boolean, why: string }>}
   */
  async answer(request) {
    const { computer, target, id, state, choice, answers, message } = request;
    return this._act(computer, target, async (client) => {
      /** @type {import("@carlos/ai").HostSessionAnswerRequest} */
      const input = { id };
      if (state !== undefined) input.state = state;
      if (choice !== undefined) input.choice = choice;
      if (answers !== undefined) input.answers = answers;
      if (message !== undefined) input.message = message;
      const answer = await client.answer(target, input);
      return { ok: answer.ok === true, why: answer.why };
    });
  }

  /**
   * Change a session's approval mode on a computer, then refresh that computer's snapshot and the
   * session's rows. A computer that is out of reach refuses with its name and "is out of reach".
   * @param {{ computer: string, target: string, mode: string }} request
   * @returns {Promise<{ ok: boolean, why: string }>}
   */
  async approval(request) {
    const { computer, target, mode } = request;
    return this._act(computer, target, async (client) => {
      const answer = await client.approval(target, mode);
      return { ok: answer.ok === true, why: answer.why };
    });
  }

  /**
   * Start a new or resumed session, or the assistant, on a computer, then refresh that computer's
   * snapshot so the new session appears in the list.
   * @param {{ computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean }} request
   * @returns {Promise<{ started: boolean, pid: number, why: string }>}
   */
  async startOn(request) {
    const { computer, folder, prompt, agent, resume, assistant } = request;
    await this._sync();
    const state = this._states.get(computer);
    if (state === undefined) throw new Error("no paired computer " + computer);
    if (!state.online) {
      const name = state.pairing.hostName.length > 0 ? state.pairing.hostName : computer;
      throw new Error(name + " is out of reach");
    }
    if (!this._active) this._active = true;
    const client = await this._clientFor(state);
    /** @type {import("@carlos/ai").HostStartRequest} */
    const input = {};
    if (assistant === true) input.assistant = true;
    else if (folder !== undefined) input.folder = folder;
    if (prompt !== undefined) input.prompt = prompt;
    if (agent !== undefined) input.agent = agent;
    if (resume !== undefined) input.resume = resume;
    let result;
    try {
      result = await client.start(input);
    } catch (error) {
      try {
        await this._refreshSnapshotFresh(state);
      } catch {}
      throw error;
    }
    await this._refreshSnapshotFresh(state);
    return { started: result.started === true, pid: result.pid, why: result.why };
  }

  /**
   * Run one action against a reachable computer's client, then refresh its snapshot and the
   * session's rows. A failure refreshes the snapshot so the computer is marked out of reach, then
   * rethrows the action's error.
   * @template T
   * @param {string} computer
   * @param {string} target
   * @param {(client: HostSessions) => Promise<T>} action
   * @returns {Promise<T>}
   */
  async _act(computer, target, action) {
    await this._sync();
    const state = this._states.get(computer);
    if (state === undefined) throw new Error("no paired computer " + computer);
    if (!state.online) {
      const name = state.pairing.hostName.length > 0 ? state.pairing.hostName : computer;
      throw new Error(name + " is out of reach");
    }
    if (!this._active) this._active = true;
    const client = await this._clientFor(state);
    let result;
    try {
      result = await action(client);
    } catch (error) {
      try {
        await this._refreshSnapshotFresh(state);
      } catch {}
      throw error;
    }
    await this._afterAction(state, target);
    return result;
  }

  /** @param {ComputerState} state */
  async _refreshSnapshotFresh(state) {
    if (state.closed) return;
    while (state.inFlight !== null) await state.inFlight;
    if (state.closed) return;
    await this._refreshSnapshot(state, true);
  }

  /** @param {ComputerState} state @param {string} target */
  async _afterAction(state, target) {
    if (state.closed) return;
    const existing = state.watchers.get(target);
    const watcher = existing ?? this._watcherFor(state, target);
    watcher.revision = -1;
    watcher.seq = -1;
    await this._refreshSnapshotFresh(state);
    if (state.closed || !state.online) return;
    try {
      await this._refreshRows(state, watcher);
    } catch {}
    if (existing !== undefined && state.online) this._scheduleRows(state, watcher);
  }

  /** @returns {{ keys: Set<string>, order: string[] }} */
  _notifiedKeys() {
    if (this._notified === null) {
      /** @type {Set<string>} */
      const keys = new Set();
      /** @type {string[]} */
      const order = [];
      /** @type {string[]} */
      let stored = [];
      try {
        stored = this._notifiedStore.read();
      } catch {
        stored = [];
      }
      for (const key of stored) {
        if (typeof key !== "string" || key.length === 0 || keys.has(key)) continue;
        keys.add(key);
        order.push(key);
      }
      while (order.length > MAX_NOTIFIED) {
        const gone = order.shift();
        if (gone !== undefined) keys.delete(gone);
      }
      this._notified = keys;
      this._notifiedOrder = order;
    }
    return { keys: this._notified, order: this._notifiedOrder };
  }

  /** @param {string} key @returns {boolean} */
  _isNotified(key) {
    return this._notifiedKeys().keys.has(key);
  }

  /** @param {string} key @returns {void} */
  _markNotified(key) {
    const { keys, order } = this._notifiedKeys();
    if (keys.has(key)) return;
    keys.add(key);
    order.push(key);
    while (order.length > MAX_NOTIFIED) {
      const gone = order.shift();
      if (gone !== undefined) keys.delete(gone);
    }
    try {
      this._notifiedStore.save([...order]);
    } catch {}
  }

  /**
   * Raise notices for the new open requests and failed turns in a fresh snapshot, and for
   * finished turns when the person turned that on. Never on an out-of-reach computer (its
   * refresh throws before this) and never twice for the same request id or turn.
   * @param {ComputerState} state
   * @param {HostNotices["sessions"]} previousSessions
   * @param {Array<HostSessionSummary | HostNotices["sessions"][number]>} sessions
   * @param {Array<HostRequest | HostNotices["requests"][number]>} requests
   * @returns {void}
   */
  _announce(state, previousSessions, sessions, requests) {
    if (!this._granted()) return;
    const record = this._appRecord();
    if (record === null) return;
    for (const request of requests) {
      if (request.session.length === 0 || request.id.length === 0) continue;
      const key = requestNoticeKey(state.id, request);
      if (this._isNotified(key)) continue;
      const session = sessions.find((entry) => entry.key === request.session);
      if (session === undefined) continue;
      this._markNotified(key);
      const content = "agent" in session && "summary" in request
        ? waitingNotice(session, request)
        : { title: record.name, text: "Needs your answer" };
      this._raise(record, state, session.key, content);
    }
    for (const session of sessions) {
      const word = session.state.trim().toLowerCase();
      if (word === "failed") {
        const key = failedNoticeKey(state.id, session);
        if (this._isNotified(key)) continue;
        this._markNotified(key);
        const content = "agent" in session ? failedNotice(session) : { title: record.name, text: "The turn failed." };
        this._raise(record, state, session.key, content);
        continue;
      }
      if (!this._finishedOn()) continue;
      const previous = previousSessions.find((entry) => entry.key === session.key);
      if (previous === undefined || !finishedTurnBetween(previous, session)) continue;
      const key = finishedNoticeKey(state.id, session);
      if (this._isNotified(key)) continue;
      this._markNotified(key);
      const content = "agent" in session ? finishedNotice(session) : { title: record.name, text: "The turn finished." };
      this._raise(record, state, session.key, content);
    }
  }

  /** @returns {boolean} */
  _finishedOn() {
    try {
      return this._finished();
    } catch {
      return false;
    }
  }

  /**
   * @param {{ id: string, name: string }} record
   * @param {ComputerState} state
   * @param {string} key
   * @param {{ title: string, text: string }} content
   * @returns {void}
   */
  _raise(record, state, key, content) {
    const open = () => {
      apps.open("lightcode", noticeRoute(state.id, key));
    };
    this._notifyFn({
      app: "lightcode",
      appName: record.name.length > 0 ? record.name : "Lightcode",
      title: content.title,
      text: content.text,
      record: /** @type {import("../../../backend/contract.ts").App | null} */ (/** @type {unknown} */ (record)),
      onOpen: open,
      actions: [{ label: "Open", run: open, primary: true }],
    });
  }

  /** @param {string} id @returns {Promise<void>} */
  async forgetComputer(id) {
    const state = this._states.get(id);
    if (state !== undefined) {
      this._stopState(state);
      this._states.delete(id);
      this._publish();
    }
  }

  /** @param {ComputerState} state @returns {ComputerView} */
  _view(state) {
    return {
      id: state.id,
      name: state.pairing.hostName,
      online: state.online,
      lastSeenMs: state.lastSeenMs,
      error: state.error,
      sessions: state.sessions.map((session) => ({ ...session, computer: session.computer ?? state.id })),
      requests: state.requests.map((request) => ({ ...request, computer: request.computer ?? state.id })),
      limits: state.limits,
    };
  }

  _publish() {
    this.computers.value = [...this._states.values()].map((state) => this._view(state));
  }

  _notifyChanged() {
    this._publish();
    this.changed.value += 1;
  }

  /** @returns {Promise<PairingRecord[]>} */
  async _readPairings() {
    try {
      return this._pairingsFn !== null ? await this._pairingsFn() : await pairedComputers();
    } catch {
      return [];
    }
  }

  /** @returns {Promise<KeyPair>} */
  async _readKey() {
    return this._phoneKeyFn !== null ? await this._phoneKeyFn() : await phoneKey();
  }

  /** @returns {Promise<void>} */
  async _sync() {
    if (this._syncing !== null) return this._syncing;
    this._syncing = this._syncOnce().finally(() => {
      this._syncing = null;
    });
    return this._syncing;
  }

  async _syncOnce() {
    const records = await this._readPairings();
    const seen = new Set();
    let changed = false;
    for (const record of records) {
      const id = typeof record.id === "string" && record.id.length > 0 ? record.id : await pairingIdOf(record);
      seen.add(id);
      const existing = this._states.get(id);
      if (
        existing !== undefined &&
        (existing.pairing.url !== record.url ||
          existing.pairing.hostKey !== record.hostKey ||
          existing.pairing.phoneId !== record.phoneId ||
          existing.pairing.hostName !== record.hostName)
      ) {
        this._stopState(existing);
        this._states.delete(id);
        changed = true;
      }
      if (this._states.has(id)) continue;
      const cached = await this._readSessionsCache(id);
      const rows = await this._readRowsCache(id);
      /** @type {Map<string, ComputerRowsWindow & { syncedAt: number }>} */
      const rowMap = new Map();
      if (rows !== null)
        for (const [target, entry] of Object.entries(rows)) {
          if (entry === null || typeof entry !== "object" || !Array.isArray(entry.rows)) continue;
          rowMap.set(target, entry);
        }
      /** @type {ComputerState} */
      const state = {
        id,
        pairing: { ...record, id },
        client: null,
        timer: null,
        inFlight: null,
        online: false,
        error: "",
        lastSeenMs: cached?.lastSeenMs ?? 0,
        syncedAt: cached?.syncedAt ?? 0,
        sessions: cached?.sessions ?? [],
        requests: cached?.requests ?? [],
        limits: Array.isArray(cached?.limits) ? cached.limits : [],
        rows: rowMap,
        watchers: new Map(),
        backoff: 0,
        nextAttemptMs: 0,
        savedKey: cached === null
          ? ""
          : JSON.stringify({ sessions: cached.sessions, requests: cached.requests, limits: Array.isArray(cached.limits) ? cached.limits : [] }),
        savedMs: cached?.syncedAt ?? 0,
        closed: false,
      };
      this._states.set(id, state);
      changed = true;
    }
    for (const [id, state] of [...this._states.entries()]) {
      if (seen.has(id)) continue;
      this._stopState(state);
      this._states.delete(id);
      changed = true;
    }
    void registerEndpoints(records);
    if (changed) this._publish();
  }

  /** @param {string} id @returns {Promise<ComputerSessionsCache | null>} */
  async _readSessionsCache(id) {
    try {
      return await this._stores.sessions.read(id);
    } catch {
      return null;
    }
  }

  /** @param {string} id @returns {Promise<ComputerRowsCache | null>} */
  async _readRowsCache(id) {
    try {
      return await this._stores.rows.read(id);
    } catch {
      return null;
    }
  }

  /** @param {ComputerState} state @returns {Promise<HostSessions>} */
  async _clientFor(state) {
    if (state.client !== null) return state.client;
    const key = await this._readKey();
    const baseFetch = /** @type {(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>} */ (isNative()
      ? relayFetch
      : (/** @type {RequestInfo | URL} */ input, /** @type {RequestInit | undefined} */ init) => fetch(input, init));
    const fetchRoute = routeFetchFor(state.pairing, baseFetch, { readKey: () => this._readKey(), log: (text) => journal.write("warn", text), onWifi: () => localLinkUp(device.readings.network.value.value) });
    const client = this._makeClient({
      url: endpointsOf(state.pairing).home,
      phoneId: state.pairing.phoneId,
      staticKey: key,
      hostKey: state.pairing.hostKey,
      fetch: fetchRoute,
    });
    state.client = client;
    return client;
  }

  /** @param {ComputerState} state */
  _stopState(state) {
    state.closed = true;
    this._clearSnapshotTimer(state);
    for (const watcher of state.watchers.values()) this._clearRowTimer(watcher);
    state.watchers.clear();
    const client = state.client;
    state.client = null;
    if (client !== null) void client.close().catch(() => undefined);
  }

  /** @param {ComputerState} state */
  _clearSnapshotTimer(state) {
    if (state.timer !== null) this._timers.clearTimeout(state.timer);
    state.timer = null;
  }

  /** @param {RowWatcher} watcher */
  _clearRowTimer(watcher) {
    if (watcher.timer !== null) this._timers.clearTimeout(watcher.timer);
    watcher.timer = null;
  }

  /** @param {ComputerState} state @param {boolean} force @returns {Promise<boolean>} */
  _refreshSnapshot(state, force) {
    if (state.closed) return Promise.resolve(false);
    if (state.inFlight !== null) return state.inFlight;
    if (!force && !state.online && state.backoff > 0 && this._timers.now() < state.nextAttemptMs)
      return Promise.resolve(false);
    const work = (async () => {
      try {
        const client = await this._clientFor(state);
        if (state.closed) return false;
        const snapshot = await client.snapshot();
        if (state.closed || lock.locked.peek()) return false;
        const now = this._timers.now();
        const previousSessions = state.noticeSessions ?? state.sessions;
        delete state.noticeSessions;
        const previousContent = JSON.stringify({ sessions: state.sessions, requests: state.requests, limits: state.limits });
        const sessions = snapshot.sessions.map((session) => ({ ...session, computer: state.id }));
        const requests = snapshot.requests.map((request) => ({ ...request, computer: state.id }));
        const limits = Array.isArray(snapshot.limits) ? snapshot.limits : [];
        const content = JSON.stringify({ sessions, requests, limits });
        state.sessions = sessions;
        state.requests = requests;
        state.limits = limits;
        for (const watcher of state.watchers.values()) {
          const summary = sessions.find((session) => session.key === watcher.target);
          const wasEnded = watcher.ended;
          watcher.ended = summary !== undefined && (summary.ended || !summary.live);
          if (watcher.ended && !wasEnded) this._clearRowTimer(watcher);
        }
        state.online = true;
        state.error = "";
        state.lastSeenMs = now;
        state.syncedAt = now;
        state.backoff = 0;
        state.nextAttemptMs = 0;
        if (content !== state.savedKey || state.savedMs === 0 || now - state.savedMs >= CACHE_SAVE_MS) {
          try {
            await this._stores.sessions.save({
              pairingId: state.id,
              sessions,
              requests,
              limits,
              lastSeenMs: now,
              syncedAt: now,
            });
            state.savedKey = content;
            state.savedMs = now;
          } catch {}
        }
        if (content !== previousContent) this._notifyChanged();
        else this._publish();
        this._announce(state, previousSessions, sessions, requests);
        this._resumeRows(state);
        return true;
      } catch (error) {
        if (state.closed || lock.locked.peek()) return false;
        const message = messageOf(error);
        state.online = false;
        state.error = message;
        state.backoff = Math.min(state.backoff + 1, BACKOFF_MS.length);
        state.nextAttemptMs = this._timers.now() + (BACKOFF_MS[state.backoff - 1] ?? BACKOFF_MS[BACKOFF_MS.length - 1]);
        for (const watcher of state.watchers.values()) this._clearRowTimer(watcher);
        this._publish();
        return false;
      }
    })();
    state.inFlight = work;
    void work.finally(() => {
      if (state.inFlight === work) state.inFlight = null;
    });
    return work;
  }

  /** @param {ComputerState} state */
  _scheduleSnapshot(state) {
    this._clearSnapshotTimer(state);
    if (!this._active || !this._visible || state.closed) return;
    const delay = !state.online && state.backoff > 0
      ? BACKOFF_MS[Math.min(state.backoff, BACKOFF_MS.length) - 1] ?? LIST_MS
      : this._hasLiveWatcher(state)
        ? SESSION_MS
        : LIST_MS;
    state.timer = this._timers.setTimeout(() => {
      state.timer = null;
      void this._refreshSnapshot(state, false).finally(() => this._scheduleSnapshot(state));
    }, delay);
  }

  /** @param {ComputerState} state @returns {boolean} */
  _hasLiveWatcher(state) {
    for (const watcher of state.watchers.values()) if (!watcher.ended) return true;
    return false;
  }

  /** @param {ComputerState} state @param {string} target @returns {RowWatcher} */
  _watcherFor(state, target) {
    const existing = state.watchers.get(target);
    if (existing !== undefined) return existing;
    const summary = state.sessions.find((session) => session.key === target);
    const ended = summary !== undefined && (summary.ended || !summary.live);
    const cached = state.rows.get(target) ?? null;
    /** @type {RowWatcher} */
    const watcher = {
      target,
      revision: cached?.revision ?? 0,
      seq: cached?.seq ?? 0,
      window: cached,
      inFlight: null,
      timer: null,
      ended,
      lastError: "",
    };
    state.watchers.set(target, watcher);
    return watcher;
  }

  /** @param {ComputerState} state @param {RowWatcher} watcher @returns {Promise<ComputerRowsWindow & { syncedAt: number }>} */
  _refreshRows(state, watcher) {
    if (state.closed) return Promise.reject(new Error("The computer was forgotten."));
    if (watcher.inFlight !== null) return /** @type {Promise<ComputerRowsWindow & { syncedAt: number }>} */ (watcher.inFlight);
    const work = (async () => {
      try {
        const client = await this._clientFor(state);
        if (state.closed) throw new Error("The computer was forgotten.");
        const answer = await client.rows(watcher.target, { limit: ROWS_LIMIT });
        if (state.closed) throw new Error("The computer was forgotten.");
        const now = this._timers.now();
        const same =
          watcher.window !== null &&
          answer.revision === watcher.revision &&
          answer.seq === watcher.seq;
        watcher.lastError = "";
        if (same && watcher.window !== null) return watcher.window;
        watcher.revision = answer.revision;
        watcher.seq = answer.seq;
        const next = { ...answer, syncedAt: now };
        watcher.window = next;
        state.rows.set(watcher.target, next);
        try {
          await this._stores.rows.save(state.id, Object.fromEntries(state.rows));
        } catch {}
        return next;
      } catch (error) {
        watcher.lastError = messageOf(error);
        throw error;
      }
    })();
    watcher.inFlight = work;
    void work.finally(() => {
      if (watcher.inFlight === work) watcher.inFlight = null;
    });
    return work;
  }

  /** @param {ComputerState} state */
  _resumeRows(state) {
    if (!this._active || !this._visible || state.closed || !state.online) return;
    for (const watcher of state.watchers.values())
      if (!watcher.ended && watcher.timer === null) this._scheduleRows(state, watcher);
  }

  /** @param {ComputerState} state @param {RowWatcher} watcher */
  _scheduleRows(state, watcher) {
    this._clearRowTimer(watcher);
    if (!this._active || !this._visible || state.closed || watcher.ended) return;
    const summary = state.sessions.find((session) => session.key === watcher.target);
    const wait = summary?.state === "working" || summary?.state === "waiting" || summary?.state === "running";
    watcher.timer = this._timers.setTimeout(() => {
      watcher.timer = null;
      if (!this._active || !this._visible || state.closed || watcher.ended) return;
      if (!state.online) return;
      void this._refreshRows(state, watcher)
        .catch(() => undefined)
        .finally(() => {
          if (watcher.timer === null) this._scheduleRows(state, watcher);
        });
    }, wait ? LIVE_ROWS_MS : IDLE_ROWS_MS);
  }
}

export default new ComputerSessions();
