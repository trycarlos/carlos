/**
 * @file Lightcode's data controller: the paired computers and their sessions from the host API,
 * one open session's polled transcript, the waiting request merged from the snapshot, and the
 * table's small state (the selected row, open tool disclosures, composer text and panel).
 * It calls `computer.computers`, `computer.sessions`, `computer.transcript`, `computer.send` and
 * `computer.answer`, plus `apps.open` to reach Settings › AI.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import { navigate } from "@lightstart/app/web";
import { replaceRoute } from "../lib/router.js";
import { whenCarlos } from "@carlos/host";
import {
  LIST_POLL_MS,
  START_AGENTS,
  START_POLL_MS,
  START_TIMEOUT_MS,
  addSavedFolder,
  answerBody,
  findComputer,
  findSession,
  isAssistantSession,
  isEnded,
  isGrantRefusal,
  listOf,
  matchStartedSession,
  numberOf,
  parseAnswer,
  parseComputer,
  parseLimits,
  parseRequest,
  parseSavedFolders,
  parseSendAnswer,
  parseSession,
  parseStartAnswer,
  parseTranscriptWindow,
  recordOf,
  removeSavedFolder,
  requestFor as requestForSession,
  sessionRoute,
  sessionRouteKey,
  startBody,
  stringOf,
  transcriptAdvanced,
  transcriptPollMs,
} from "../lib/sessions.js";

/** @import { Computer, OpenRequest, PendingStart, SessionSummary, TranscriptWindow } from "../lib/sessions.js" */

/**
 * @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void }} HostClient
 */

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

class Sessions extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Computer[]>} */
  computers = signal(/** @type {Computer[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<SessionSummary[]>} */
  sessions = signal(/** @type {SessionSummary[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<OpenRequest[]>} */
  requests = signal(/** @type {OpenRequest[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  generatedMs = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<"loading" | "ready" | "empty" | "error" | "grant">} */
  status = signal(/** @type {"loading" | "ready" | "empty" | "error" | "grant"} */ ("loading"));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  errorText = signal("");
  /** @type {import("@lightstart/light/signals").Signal<TranscriptWindow | null>} */
  transcript = signal(/** @type {TranscriptWindow | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  transcriptLoading = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  transcriptError = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  transcriptKey = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  composerText = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Set<string>>} */
  openRows = signal(/** @type {Set<string>} */ (new Set()));
  /** @type {import("@lightstart/light/signals").Signal<Set<string>>} */
  openEarlier = signal(/** @type {Set<string>} */ (new Set()));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  dismissedRequest = signal("");
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  sending = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  sendError = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  sendNotice = signal("");
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  answering = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  answerError = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  answerErrorId = signal("");
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  approvalBusy = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  approvalError = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  approvalErrorKey = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  confirmApprovalKey = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Record<string, string[]>>} */
  savedFolders = signal(/** @type {Record<string, string[]>} */ ({}));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  lastAgent = signal("claude");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  startComputer = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  startFolder = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  startAgent = signal("claude");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  startPrompt = signal("");
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  starting = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  startError = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Map<string, PendingStart>>} */
  pendingStarts = signal(/** @type {Map<string, PendingStart>} */ (new Map()));
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  snapshotAt = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  editingFolders = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);

  /** @type {HostClient | null} */
  _host = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _listTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _transcriptTimer = null;
  /** @type {(() => void) | null} */
  _stopEvents = null;
  /** @type {Map<string, TranscriptWindow>} */
  _cache = new Map();
  _listBusy = false;
  _transcriptBusy = false;
  _paused = false;
  _documentHidden = false;
  _connected = false;
  _startCounter = 0;

  constructor() {
    super("sessions");
  }

  connected() {
    this.status.value = "loading";
    this.errorText.value = "";
    this.computers.value = [];
    this.sessions.value = [];
    this.requests.value = [];
    this.generatedMs.value = 0;
    this.transcript.value = null;
    this.transcriptLoading.value = false;
    this.transcriptError.value = "";
    this.transcriptKey.value = "";
    this.composerText.value = "";
    this.openRows.value = new Set();
    this.openEarlier.value = new Set();
    this.dismissedRequest.value = "";
    this.sending.value = false;
    this.sendError.value = "";
    this.sendNotice.value = "";
    this.answering.value = false;
    this.answerError.value = "";
    this.answerErrorId.value = "";
    this.approvalBusy.value = false;
    this.approvalError.value = "";
    this.approvalErrorKey.value = "";
    this.confirmApprovalKey.value = "";
    this.startComputer.value = "";
    this.startFolder.value = "";
    this.startAgent.value = "claude";
    this.startPrompt.value = "";
    this.starting.value = false;
    this.startError.value = "";
    this.pendingStarts.value = new Map();
    this.snapshotAt.value = 0;
    this._startCounter = 0;
    this.editingFolders.value = false;
    this.savedFolders.value = this._readSavedFolders();
    this.lastAgent.value = this._readLastAgent();
    this._cache.clear();
    this._listBusy = false;
    this._transcriptBusy = false;
    this._paused = false;
    this._documentHidden = false;
    this._connected = true;
    this._stopEvents = null;
    this._clearListTimer();
    this._clearTranscriptTimer();
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    void this._start();
    return null;
  }

  disconnected() {
    this._connected = false;
    this.pendingStarts.value = new Map();
    this._paused = false;
    this._documentHidden = false;
    this._clearListTimer();
    this._clearTranscriptTimer();
    if (this._stopEvents !== null) this._stopEvents();
    this._stopEvents = null;
    return null;
  }

  pause() {
    if (this._paused) return;
    this._paused = true;
    this._clearListTimer();
    this._clearTranscriptTimer();
  }

  resume() {
    if (!this._paused) return;
    this._paused = false;
    this._resumePolling();
  }

  /** Pause or resume polling as the document goes hidden and visible. @param {boolean} hidden */
  setDocumentHidden(hidden) {
    if (this._documentHidden === hidden) return;
    this._documentHidden = hidden;
    if (hidden) {
      this._clearListTimer();
      this._clearTranscriptTimer();
      return;
    }
    this._resumePolling();
  }

  /** @returns {boolean} */
  _isPaused() {
    return this._paused || this._documentHidden;
  }

  _resumePolling() {
    if (!this._connected || this._isPaused()) return;
    if (this.transcriptKey.value.length > 0) void this._pollTranscript();
    void this.refresh().finally(() => {
      if (!this._connected || this._isPaused()) return;
      this._scheduleList();
      this._scheduleTranscript();
    });
  }

  _clearListTimer() {
    if (this._listTimer !== null) clearTimeout(this._listTimer);
    this._listTimer = null;
  }

  _clearTranscriptTimer() {
    if (this._transcriptTimer !== null) clearTimeout(this._transcriptTimer);
    this._transcriptTimer = null;
  }

  /** @returns {boolean} */
  _hasPendingPoll() {
    for (const pending of this.pendingStarts.value.values()) {
      if (pending.resolvedId || pending.timedOut) continue;
      if (pending.appeared && pending.prompt.trim().length === 0 && Date.now() - pending.startedAt >= START_TIMEOUT_MS) continue;
      return true;
    }
    return false;
  }

  /** @returns {number} */
  _listDelay() {
    return this._hasPendingPoll() ? START_POLL_MS : LIST_POLL_MS;
  }

  _rescheduleList() {
    this._clearListTimer();
    this._scheduleList();
  }

  _scheduleList() {
    this._clearListTimer();
    if (!this._connected || this._isPaused()) return;
    this._listTimer = setTimeout(() => {
      this._listTimer = null;
      if (!this._connected || this._isPaused()) return;
      void this.refresh().finally(() => {
        if (this._listTimer === null && this._connected && !this._isPaused()) this._scheduleList();
      });
    }, this._listDelay());
  }

  /** @returns {number | null} */
  _transcriptDelay() {
    const id = this.transcriptKey.value;
    if (id.length === 0) return null;
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined || computer.length === 0 || key.length === 0) return null;
    const session = this.findSession(computer, key);
    return transcriptPollMs(session, session === null ? null : this.requestFor(session));
  }

  _scheduleTranscript() {
    this._clearTranscriptTimer();
    if (!this._connected || this._isPaused()) return;
    const delay = this._transcriptDelay();
    if (delay === null) return;
    this._transcriptTimer = setTimeout(() => {
      this._transcriptTimer = null;
      if (!this._connected || this._isPaused()) return;
      void this._pollTranscript().finally(() => {
        if (this._transcriptTimer === null && this._connected && !this._isPaused()) this._scheduleTranscript();
      });
    }, delay);
  }

  /** @returns {Promise<void>} */
  async _start() {
    const host = await this.host();
    if (host === null) {
      this.status.value = "error";
      this.errorText.value = "No carlOS host is on this page.";
      return;
    }
    if (!this._connected) return;
    const stops = [
      host.on("computer.sessions", () => {
        void this.refresh();
        this._scheduleList();
      }),
      host.on("app.paused", () => this.pause()),
      host.on("app.resumed", () => this.resume()),
    ];
    this._stopEvents = () => {
      for (const stop of stops) try { stop(); } catch {}
    };
    await this.refresh(true);
    if (!this._connected) return;
    this._scheduleList();
    this._scheduleTranscript();
  }

  /**
   * carlOS's client, or the development stand-in in a tab opened on its own.
   * @returns {Promise<HostClient | null>}
   */
  async host() {
    if (this._host !== null) return this._host;
    const dev = Reflect.get(globalThis, "__lightcodeDev");
    if (dev !== null && typeof dev === "object") {
      this._host = /** @type {HostClient} */ (dev);
      return this._host;
    }
    const carlos = await whenCarlos();
    if (carlos === null) return null;
    this._host = /** @type {HostClient} */ (/** @type {unknown} */ (carlos));
    return this._host;
  }

  /**
   * Read one computer list from the host, or set the status and return null when it refuses or fails.
   * @param {HostClient} host
   * @returns {Promise<Computer[] | null>}
   */
  async _fetchComputers(host) {
    /** @type {unknown} */
    let rawComputers;
    try {
      rawComputers = await host.request("computer.computers", []);
    } catch (error) {
      if (isGrantRefusal(error)) {
        this.status.value = "grant";
        this.errorText.value = "";
        return null;
      }
      this.status.value = "error";
      this.errorText.value = messageOf(error);
      return null;
    }
    const listed = [];
    for (const raw of listOf(rawComputers)) {
      const computer = parseComputer(raw);
      if (computer !== null) listed.push(computer);
    }
    return listed;
  }

  /** Refresh the computers, sessions and open requests from the host. @param {boolean} [initial] @returns {Promise<void>} */
  async refresh(initial = false) {
    if (this._listBusy) return;
    this._listBusy = true;
    try {
      const host = await this.host();
      if (host === null) {
        this.status.value = "error";
        this.errorText.value = "No carlOS host is on this page.";
        return;
      }
      let listed = this.computers.value;
      if (initial) {
        const fetched = await this._fetchComputers(host);
        if (fetched === null) return;
        listed = fetched;
        this.computers.value = listed;
        if (listed.length === 0) {
          this.computers.value = [];
          this.sessions.value = [];
          this.requests.value = [];
          this.generatedMs.value = 0;
          this.status.value = "empty";
          this.errorText.value = "";
          return;
        }
      }
      /** @type {unknown} */
      let rawSnapshot;
      try {
        rawSnapshot = await host.request("computer.sessions", [{}]);
      } catch (error) {
        if (isGrantRefusal(error)) {
          this.status.value = "grant";
          this.errorText.value = "";
          return;
        }
        this.status.value = "error";
        this.errorText.value = messageOf(error);
        return;
      }
      const snapshot = recordOf(rawSnapshot);
      if (snapshot === null) {
        this.status.value = "error";
        this.errorText.value = "The AI host answered no snapshot.";
        return;
      }
      const snapshotComputers = [];
      for (const raw of listOf(snapshot["computers"])) {
        const record = recordOf(raw);
        if (record !== null) snapshotComputers.push(record);
      }
      const snapshotIds = snapshotComputers.map((record) => stringOf(record["id"])).filter((id) => id.length > 0);
      const listedIds = listed.map((computer) => computer.id);
      const pairingChanged = snapshotIds.length !== listedIds.length || snapshotIds.some((id) => !listedIds.includes(id));
      if (pairingChanged) {
        const fetched = await this._fetchComputers(host);
        if (fetched === null) return;
        listed = fetched;
        this.computers.value = listed;
      }
      if (listed.length === 0 && snapshotComputers.length === 0) {
        this.computers.value = [];
        this.sessions.value = [];
        this.requests.value = [];
        this.generatedMs.value = 0;
        this.status.value = "empty";
        this.errorText.value = "";
        return;
      }
      /** @type {Computer[]} */
      const mergedComputers = [];
      /** @type {SessionSummary[]} */
      const mergedSessions = [];
      /** @type {OpenRequest[]} */
      const mergedRequests = [];
      const seen = new Set();
      /**
       * @param {Computer} computer
       * @param {Record<string, unknown> | null} fromSnapshot
       */
      const collect = (computer, fromSnapshot) => {
        seen.add(computer.id);
        const online = computer.online && (fromSnapshot === null ? true : fromSnapshot["online"] !== false);
        const lastSeenMs = numberOf(fromSnapshot?.["lastSeenMs"]) || computer.lastSeenMs;
        const error = stringOf(fromSnapshot?.["error"]) || computer.error;
        const previousComputer = this.computers.value.find((entry) => entry.id === computer.id);
        const limits = fromSnapshot === null ? previousComputer?.limits ?? [] : parseLimits(fromSnapshot["limits"]);
        mergedComputers.push({ ...computer, online, lastSeenMs, error, limits });
        const previousSessions = this.sessions.value.filter((entry) => entry.computer === computer.id);
        const previousRequests = this.requests.value.filter((entry) => entry.computer === computer.id);
        if (fromSnapshot === null && !online) {
          mergedSessions.push(...previousSessions);
          mergedRequests.push(...previousRequests);
          return;
        }
        const rawSessions = fromSnapshot === null ? [] : listOf(fromSnapshot["sessions"]);
        for (const raw of rawSessions) {
          const parsed = parseSession(raw);
          if (parsed === null) continue;
          mergedSessions.push({ ...parsed, computer: parsed.computer || computer.id });
        }
        const rawRequests = fromSnapshot === null ? [] : listOf(fromSnapshot["requests"]);
        for (const raw of rawRequests) {
          const parsed = parseRequest(raw, computer.id);
          if (parsed !== null) mergedRequests.push(parsed);
        }
      };
      for (const computer of listed) {
        const fromSnapshot = snapshotComputers.find((record) => stringOf(record["id"]) === computer.id) ?? null;
        collect(computer, fromSnapshot);
      }
      for (const record of snapshotComputers) {
        const id = stringOf(record["id"]);
        if (id.length === 0 || seen.has(id)) continue;
        const computer = parseComputer(record);
        if (computer !== null) collect(computer, record);
      }
      this.computers.value = mergedComputers;
      this.sessions.value = mergedSessions;
      this.requests.value = mergedRequests;
      this.generatedMs.value = numberOf(snapshot["generatedMs"]) || Date.now();
      this.status.value = "ready";
      this.errorText.value = "";
      this.snapshotAt.value = Date.now();
      this._resolveOpenRoute();
      this._resolvePending();
    } catch (error) {
      this.status.value = "error";
      this.errorText.value = messageOf(error);
    } finally {
      this._listBusy = false;
      if (this._connected && !this._isPaused()) this._scheduleTranscript();
    }
  }

  /**
   * @param {string} computer
   * @param {string} key
   * @returns {SessionSummary | null}
   */
  findSession(computer, key) {
    return findSession(this.sessions.value, computer, key);
  }

  /**
   * @param {string} id
   * @returns {Computer | null}
   */
  findComputer(id) {
    return findComputer(this.computers.value, id);
  }

  /**
   * The open request on `session`, when there is one.
   * @param {SessionSummary} session
   * @returns {OpenRequest | null}
   */
  requestFor(session) {
    return requestForSession(session, this.requests.value);
  }

  /**
   * @param {string} computer
   * @param {string} key
   */
  showSession(computer, key) {
    let targetKey = key;
    const session = this.findSession(computer, key);
    if (session !== null) {
      const resolved = sessionRouteKey(session);
      if (resolved !== key) targetKey = resolved;
    }
    const id = computer + "\n" + targetKey;
    if (this.transcriptKey.value === id) {
      if (this.transcript.value === null) void this._loadTranscript(computer, targetKey, "", true);
      return;
    }
    this.transcriptKey.value = id;
    this.dismissedRequest.value = "";
    this.transcriptError.value = "";
    this.sendError.value = "";
    this.sendNotice.value = "";
    this.answerError.value = "";
    this.answerErrorId.value = "";
    const cached = this._cache.get(id);
    this.transcript.value = cached === undefined ? null : cached;
    this.transcriptLoading.value = cached === undefined;
    if (targetKey !== key) {
      this._movePendingKey(computer, key, targetKey);
      replaceRoute(sessionRoute(computer, targetKey));
    }
    this._scheduleTranscript();
    void this._loadTranscript(computer, targetKey, "", true);
  }

  leaveSession() {
    const id = this.transcriptKey.value;
    this.transcriptKey.value = "";
    this.transcript.value = null;
    this.transcriptLoading.value = false;
    this.transcriptError.value = "";
    this._clearTranscriptTimer();
    if (id.length > 0) this._removePending(id);
  }

  /** @param {string} computer @param {string} key @returns {PendingStart | null} */
  pendingFor(computer, key) {
    return this.pendingStarts.value.get(computer + "\n" + key) ?? null;
  }

  /** @param {string} computer @param {string} oldKey @param {string} newKey */
  _movePendingKey(computer, oldKey, newKey) {
    const oldId = computer + "\n" + oldKey;
    const newId = computer + "\n" + newKey;
    const pending = this.pendingStarts.value.get(oldId);
    if (pending === undefined) return;
    const next = new Map(this.pendingStarts.value);
    next.delete(oldId);
    next.set(newId, { ...pending, key: newKey });
    this.pendingStarts.value = next;
  }

  /** @param {string} id */
  _removePending(id) {
    if (!this.pendingStarts.value.has(id)) return;
    const next = new Map(this.pendingStarts.value);
    next.delete(id);
    this.pendingStarts.value = next;
    this._rescheduleList();
  }

  /**
   * Carry the open session's transcript and per-session state from a pid route to its real key.
   * @param {string} computer
   * @param {string} oldKey
   * @param {string} newKey
   */
  _carryOpenSession(computer, oldKey, newKey) {
    const oldId = computer + "\n" + oldKey;
    const newId = computer + "\n" + newKey;
    const cached = this._cache.get(oldId);
    if (cached !== undefined) {
      this._cache.set(newId, cached);
      this._cache.delete(oldId);
    }
    if (this.transcriptKey.value === oldId) {
      this.transcriptKey.value = newId;
      if (this.approvalErrorKey.value === oldId) this.approvalErrorKey.value = newId;
      if (this.confirmApprovalKey.value === oldId) this.confirmApprovalKey.value = newId;
      this._scheduleTranscript();
    }
  }

  _resolveOpenRoute() {
    const id = this.transcriptKey.value;
    if (id.length === 0) return;
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined || computer.length === 0 || key.length === 0) return;
    const session = this.findSession(computer, key);
    if (session === null) return;
    const targetKey = sessionRouteKey(session);
    if (targetKey === key) return;
    this._carryOpenSession(computer, key, targetKey);
    this._movePendingKey(computer, key, targetKey);
    replaceRoute(sessionRoute(computer, targetKey));
  }

  /** @param {PendingStart} input */
  _addPending(input) {
    const next = new Map(this.pendingStarts.value);
    next.set(input.computer + "\n" + input.key, input);
    this.pendingStarts.value = next;
    this._rescheduleList();
  }

  _prunePending() {
    const map = this.pendingStarts.value;
    if (map.size === 0) return;
    let changed = false;
    const next = new Map(map);
    for (const [id, pending] of map) {
      if (!pending.resolvedId) continue;
      const [computer, key] = id.split("\n");
      const openId = this.transcriptKey.value;
      const win = openId === id ? this.transcript.value : this._cache.get(computer + "\n" + key) ?? null;
      const advanced = pending.prompt.trim().length === 0 ? true : transcriptAdvanced(win, pending.baselineLastRowId);
      if (advanced) {
        next.delete(id);
        changed = true;
      }
    }
    if (changed) {
      this.pendingStarts.value = next;
      this._rescheduleList();
    }
  }

  _resolvePending() {
    const map = this.pendingStarts.value;
    if (map.size === 0) return;
    const next = new Map(map);
    let changed = false;
    const now = Date.now();
    for (const [originalId, original] of map) {
      let id = originalId;
      const pending = next.get(id) ?? original;
      const found = matchStartedSession(this.sessions.value, pending.computer, {
        pid: pending.pid,
        assistant: pending.assistant,
        folder: pending.folder,
        agent: pending.agent,
        resume: pending.resume,
        key: pending.key,
        existing: pending.existing,
      });
      if (found === null) {
        if (pending.appeared) {
          next.delete(id);
          changed = true;
        } else if (!pending.timedOut && now - pending.startedAt >= START_TIMEOUT_MS) {
          next.set(id, { ...pending, timedOut: true });
          changed = true;
        }
        continue;
      }
      let updated = pending;
      if (!updated.appeared) updated = { ...updated, appeared: true, timedOut: false };
      if (pending.resume.length === 0 && isEnded(found)) {
        next.delete(id);
        changed = true;
        continue;
      }
      const settled = !isEnded(found) && found.session.trim().length > 0;
      if (settled && !updated.resolvedId) updated = { ...updated, resolvedId: true };
      const targetKey = pending.resume.length > 0 ? (settled ? found.key : pending.key) : sessionRouteKey(found);
      if (targetKey !== updated.key) {
        const oldId = updated.computer + "\n" + updated.key;
        updated = { ...updated, key: targetKey };
        next.delete(oldId);
        id = updated.computer + "\n" + targetKey;
        const wasOpen = this.transcriptKey.value === oldId;
        this._carryOpenSession(updated.computer, pending.key, targetKey);
        if (wasOpen) replaceRoute(sessionRoute(updated.computer, targetKey));
        changed = true;
      }
      const openId = this.transcriptKey.value;
      const isOpen = openId === id;
      const win = isOpen ? this.transcript.value : this._cache.get(id) ?? null;
      const advanced = updated.prompt.trim().length === 0 ? true : transcriptAdvanced(win, updated.baselineLastRowId);
      if (updated.resolvedId && advanced) {
        next.delete(id);
        changed = true;
      } else {
        next.set(id, updated);
        if (JSON.stringify(updated) !== JSON.stringify(pending)) changed = true;
        if (isOpen && !advanced && this._connected) void this._loadTranscript(updated.computer, updated.key, "", true);
      }
    }
    if (changed) {
      this.pendingStarts.value = next;
      this._rescheduleList();
    }
  }

  retryPendingStart() {
    const id = this.transcriptKey.value;
    if (id.length === 0) return;
    const pending = this.pendingStarts.value.get(id);
    if (pending === undefined) return;
    const next = new Map(this.pendingStarts.value);
    next.set(id, { ...pending, timedOut: false, startedAt: Date.now() });
    this.pendingStarts.value = next;
    this._rescheduleList();
    void this.refresh();
  }

  goToList() {
    navigate("/");
  }

  /** @returns {Promise<void>} */
  async _pollTranscript() {
    const id = this.transcriptKey.value;
    if (id.length === 0) return;
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined || computer.length === 0 || key.length === 0) return;
    const computerRow = this.findComputer(computer);
    if (computerRow !== null && !computerRow.online) return;
    const session = this.findSession(computer, key);
    if (session !== null && isEnded(session)) return;
    await this._loadTranscript(computer, key, "", true);
  }

  /**
   * @param {string} computer
   * @param {string} key
   * @param {string} before
   * @param {boolean} replace
   * @returns {Promise<void>}
   */
  async _loadTranscript(computer, key, before, replace) {
    const id = computer + "\n" + key;
    if (!replace && this._transcriptBusy) return;
    if (replace) {
      while (this._transcriptBusy) await new Promise((resolve) => setTimeout(resolve, 10));
      this._transcriptBusy = true;
    }
    try {
      const host = await this.host();
      if (host === null) {
        if (this.transcriptKey.value === id && this.transcript.value === null)
          this.transcriptError.value = "No carlOS host is on this page.";
        this.transcriptLoading.value = false;
        return;
      }
      /** @type {Record<string, unknown>} */
      const request = { computer, target: key, limit: 80 };
      if (before.length > 0) request["before"] = before;
      /** @type {unknown} */
      let answer;
      try {
        answer = await host.request("computer.transcript", [request]);
      } catch (error) {
        if (this.transcriptKey.value !== id) return;
        if (this.transcript.value === null) this.transcriptError.value = messageOf(error);
        this.transcriptLoading.value = false;
        return;
      }
      if (this.transcriptKey.value !== id) return;
      const window = parseTranscriptWindow(answer);
      if (window === null) {
        if (this.transcript.value === null) this.transcriptError.value = "The transcript answer was malformed.";
        this.transcriptLoading.value = false;
        return;
      }
      if (!replace) {
        const current = this.transcript.value;
        if (current === null) this.transcript.value = window;
        else
          this.transcript.value = {
            revision: current.revision,
            seq: current.seq,
            rows: [...window.rows, ...current.rows],
            hasMore: window.hasMore,
            lastRowId: current.lastRowId,
          };
      } else {
        const current = this.transcript.value;
        const same =
          current !== null &&
          current.revision === window.revision &&
          current.seq === window.seq &&
          current.lastRowId === window.lastRowId &&
          current.rows.length === window.rows.length;
        if (!same) this.transcript.value = window;
        if (window.rows.length > 0) {
          this._cache.set(id, { ...window, rows: window.rows.slice(-200) });
          if (this._cache.size > 20) {
            const oldest = this._cache.keys().next().value;
            if (typeof oldest === "string") this._cache.delete(oldest);
          }
        }
      }
      this.transcriptError.value = "";
      this.transcriptLoading.value = false;
      this._prunePending();
    } finally {
      if (replace) this._transcriptBusy = false;
    }
  }

  /** Load the page before the oldest row currently shown. @returns {Promise<void>} */
  async loadOlder() {
    const id = this.transcriptKey.value;
    if (id.length === 0) return;
    const current = this.transcript.value;
    if (current === null || !current.hasMore || current.rows.length === 0) return;
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined) return;
    await this._loadTranscript(computer, key, current.rows[0].id, false);
  }

  /** @param {string} id */
  toggleRow(id) {
    const next = new Set(this.openRows.value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.openRows.value = next;
  }

  /** @param {string} id @returns {boolean} */
  isRowOpen(id) {
    return this.openRows.value.has(id);
  }

  /** @param {string} computer */
  toggleEarlier(computer) {
    const next = new Set(this.openEarlier.value);
    if (next.has(computer)) next.delete(computer);
    else next.add(computer);
    this.openEarlier.value = next;
  }

  /** @param {string} computer @returns {boolean} */
  isEarlierOpen(computer) {
    return this.openEarlier.value.has(computer);
  }

  /** @param {string} value */
  setComposerText(value) {
    this.composerText.value = value;
  }

  /** Send the composer's text to the open session. @returns {Promise<void>} */
  async send() {
    if (this.sending.value) return;
    const id = this.transcriptKey.value;
    if (id.length === 0) return;
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined || computer.length === 0 || key.length === 0) return;
    const text = this.composerText.value.trim();
    if (text.length === 0) {
      this.sendError.value = "Type a message first.";
      return;
    }
    this.sending.value = true;
    this.sendError.value = "";
    this.sendNotice.value = "";
    try {
      const host = await this.host();
      if (host === null) {
        this.sendError.value = "No carlOS host is on this page.";
        return;
      }
      /** @type {unknown} */
      let raw;
      try {
        raw = await host.request("computer.send", [{ computer, target: key, text }]);
      } catch (error) {
        this.sendError.value = messageOf(error) || "The message was not sent.";
        return;
      }
      const answer = parseSendAnswer(raw);
      if (!answer.delivered && !answer.queued) {
        this.sendError.value = answer.why || "The message was not sent.";
        return;
      }
      this.composerText.value = "";
      if (answer.queued) this.sendNotice.value = "Message queued.";
      const pending = this.pendingStarts.value.get(id);
      if (pending !== undefined && pending.prompt.trim().length === 0) {
        const next = new Map(this.pendingStarts.value);
        next.set(id, { ...pending, prompt: text });
        this.pendingStarts.value = next;
        this._rescheduleList();
      }
      await this._loadTranscript(computer, key, "", true);
      void this.refresh();
    } finally {
      this.sending.value = false;
    }
  }

  /**
   * Answer an open request with one panel action.
   * @param {OpenRequest} request
   * @param {{ state?: string, choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }} action
   * @returns {Promise<void>}
   */
  async answer(request, action) {
    if (this.answering.value) return;
    if (action.answers !== undefined) {
      const has = action.answers.some(
        (entry) => entry.labels.length > 0 || entry.text.trim().length > 0,
      );
      if (!has) {
        this.answerErrorId.value = request.id;
        this.answerError.value = "Choose an option or type an answer.";
        return;
      }
    }
    this.answering.value = true;
    this.answerError.value = "";
    this.answerErrorId.value = "";
    try {
      const host = await this.host();
      if (host === null) {
        this._setAnswerError(request.id, "No carlOS host is on this page.");
        return;
      }
      /** @type {unknown} */
      let raw;
      try {
        raw = await host.request("computer.answer", [{ computer: request.computer, ...answerBody(request, action) }]);
      } catch (error) {
        this._setAnswerError(request.id, messageOf(error) || "The answer was not sent.");
        return;
      }
      const answer = parseAnswer(raw);
      if (!answer.ok) {
        this._setAnswerError(request.id, answer.why || "The answer was not sent.");
        return;
      }
      this.dismissedRequest.value = "";
      await this.refresh();
      const id = this.transcriptKey.value;
      if (id === request.computer + "\n" + request.session)
        await this._loadTranscript(request.computer, request.session, "", true);
    } finally {
      this.answering.value = false;
    }
  }

  /**
   * Ask to change a session's approval mode; "full" asks once for confirmation first.
   * @param {string} computer
   * @param {string} key
   * @param {string} mode
   */
  requestApproval(computer, key, mode) {
    if (mode === "full") {
      this.confirmApprovalKey.value = computer + "\n" + key;
      return;
    }
    void this.setApproval(computer, key, mode);
  }

  /** Confirm changing the open session to allow everything and apply it. @returns {Promise<void>} */
  async confirmApproval() {
    const id = this.confirmApprovalKey.value;
    this.confirmApprovalKey.value = "";
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined || computer.length === 0 || key.length === 0) return;
    await this.setApproval(computer, key, "full");
  }

  cancelApproval() {
    this.confirmApprovalKey.value = "";
  }

  /**
   * Change a session's approval mode on its computer and refresh the snapshot so the new mode shows.
   * @param {string} computer
   * @param {string} key
   * @param {string} mode
   * @returns {Promise<void>}
   */
  async setApproval(computer, key, mode) {
    if (this.approvalBusy.value) return;
    const id = computer + "\n" + key;
    this.approvalBusy.value = true;
    this.approvalError.value = "";
    this.approvalErrorKey.value = "";
    try {
      const host = await this.host();
      if (host === null) {
        this.approvalErrorKey.value = id;
        this.approvalError.value = "No carlOS host is on this page.";
        return;
      }
      /** @type {unknown} */
      let raw;
      try {
        raw = await host.request("computer.approval", [{ computer, target: key, mode }]);
      } catch (error) {
        this.approvalErrorKey.value = id;
        this.approvalError.value = messageOf(error) || "The mode was not changed.";
        return;
      }
      const answer = parseAnswer(raw);
      if (!answer.ok) {
        this.approvalErrorKey.value = id;
        this.approvalError.value = answer.why || "The mode was not changed.";
        return;
      }
      await this.refresh();
    } finally {
      this.approvalBusy.value = false;
    }
  }

  /** @param {string} id @param {string} text */
  _setAnswerError(id, text) {
    this.answerErrorId.value = id;
    this.answerError.value = text;
  }

  /** @returns {Record<string, string[]>} */
  _readSavedFolders() {
    try {
      const raw = globalThis.localStorage?.getItem("lightcode.savedFolders") ?? "";
      return raw.length > 0 ? parseSavedFolders(JSON.parse(raw)) : {};
    } catch {
      return {};
    }
  }

  /** @returns {string} */
  _readLastAgent() {
    try {
      const raw = globalThis.localStorage?.getItem("lightcode.lastAgent") ?? "";
      return START_AGENTS.includes(raw) ? raw : "claude";
    } catch {
      return "claude";
    }
  }

  /** @param {Record<string, string[]>} value */
  _writeSavedFolders(value) {
    this.savedFolders.value = value;
    try {
      globalThis.localStorage?.setItem("lightcode.savedFolders", JSON.stringify(value));
    } catch {}
  }

  /** @param {string} agent */
  _writeLastAgent(agent) {
    if (!START_AGENTS.includes(agent)) return;
    this.lastAgent.value = agent;
    try {
      globalThis.localStorage?.setItem("lightcode.lastAgent", agent);
    } catch {}
  }

  /** @param {string} computer */
  openStart(computer) {
    this.startComputer.value = computer;
    this.startFolder.value = "";
    this.startAgent.value = START_AGENTS.includes(this.lastAgent.value) ? this.lastAgent.value : "claude";
    this.startPrompt.value = "";
    this.startError.value = "";
    this.editingFolders.value = false;
  }

  closeStart() {
    if (this.starting.value) return;
    this.startComputer.value = "";
    this.startError.value = "";
    this.editingFolders.value = false;
  }

  /** @param {string} value */
  setStartFolder(value) {
    this.startFolder.value = value;
    this.startError.value = "";
  }

  /** @param {string} value */
  setStartAgent(value) {
    if (!START_AGENTS.includes(value)) return;
    this.startAgent.value = value;
  }

  /** @param {string} value */
  setStartPrompt(value) {
    this.startPrompt.value = value;
  }

  /** @param {string} computer @param {string} folder */
  saveFolder(computer, folder) {
    if (computer.length === 0 || folder.trim().length === 0) return;
    this._writeSavedFolders(addSavedFolder(this.savedFolders.value, computer, folder));
  }

  /** @param {string} computer @param {string} folder */
  removeFolder(computer, folder) {
    this._writeSavedFolders(removeSavedFolder(this.savedFolders.value, computer, folder));
  }

  /** @param {string} computer @param {string} folder @returns {boolean} */
  isFolderSaved(computer, folder) {
    return (this.savedFolders.value[computer] ?? []).includes(folder.trim());
  }

  /** Start a new session from the New session sheet. @returns {Promise<void>} */
  async startSession() {
    if (this.starting.value) return;
    const computer = this.startComputer.value;
    const folder = this.startFolder.value.trim();
    if (computer.length === 0) return;
    if (folder.length === 0) {
      this.startError.value = "Choose or type a folder first.";
      return;
    }
    const agent = START_AGENTS.includes(this.startAgent.value) ? this.startAgent.value : "claude";
    const prompt = this.startPrompt.value;
    this._writeLastAgent(agent);
    const existing = this.sessions.value
      .filter((session) => session.computer === computer)
      .map((session) => session.key);
    await this._performStart(
      startBody({ computer, folder, prompt, agent }),
      { computer, folder, agent, prompt, existing },
      true,
    );
  }

  /** Start (or open the live) assistant on a computer. @param {string} computer @returns {Promise<void>} */
  async startAssistant(computer) {
    if (this.starting.value) return;
    const live = this.sessions.value.find(
      (session) => session.computer === computer && isAssistantSession(session) && !isEnded(session),
    );
    if (live !== undefined) {
      navigate(sessionRoute(computer, sessionRouteKey(live)));
      return;
    }
    await this._performStart(startBody({ computer, assistant: true }), { computer, assistant: true, agent: "claude", prompt: "" }, false);
  }

  /**
   * @param {Record<string, unknown>} body
   * @param {{ computer: string, assistant?: boolean, folder?: string, agent?: string, resume?: string, key?: string, existing?: string[], prompt?: string, baselineLastRowId?: string }} pending
   * @param {boolean} closeSheet
   * @returns {Promise<void>}
   */
  async _performStart(body, pending, closeSheet) {
    this.starting.value = true;
    this.startError.value = "";
    try {
      const host = await this.host();
      if (host === null) {
        this.startError.value = "No carlOS host is on this page.";
        return;
      }
      /** @type {unknown} */
      let raw;
      try {
        raw = await host.request("computer.start", [body]);
      } catch (error) {
        if (isGrantRefusal(error)) {
          this.startError.value = "Lightcode is not allowed to start sessions on your computers.";
          return;
        }
        this.startError.value = messageOf(error) || "The session was not started.";
        return;
      }
      const answer = parseStartAnswer(raw);
      if (!answer.started) {
        this.startError.value = answer.why || "The session was not started.";
        return;
      }
      if (closeSheet) {
        this.startComputer.value = "";
        this.startPrompt.value = "";
      }
      const pid = answer.pid;
      const routeKey =
        pending.resume !== undefined && pending.resume.length > 0 && pending.key !== undefined && pending.key.length > 0
          ? pending.key
          : pid > 0
            ? String(pid)
            : "starting-" + String(++this._startCounter);
      this._addPending({
        computer: pending.computer,
        key: routeKey,
        pid,
        folder: pending.folder ?? "",
        agent: pending.agent ?? "claude",
        prompt: pending.prompt ?? "",
        assistant: pending.assistant === true,
        resume: pending.resume ?? "",
        baselineLastRowId: pending.baselineLastRowId ?? "",
        startedAt: Date.now(),
        appeared: false,
        resolvedId: false,
        timedOut: false,
        existing: pending.existing ?? [],
      });
      if (!(pending.resume !== undefined && pending.resume.length > 0))
        navigate(sessionRoute(pending.computer, routeKey));
      this._rescheduleList();
      void this.refresh();
    } finally {
      this.starting.value = false;
    }
  }

  /** Continue an ended session by resuming its agent session with a first prompt. @returns {Promise<void>} */
  async continueSession() {
    if (this.starting.value) return;
    const id = this.transcriptKey.value;
    if (id.length === 0) return;
    const [computer, key] = id.split("\n");
    if (computer === undefined || key === undefined || computer.length === 0 || key.length === 0) return;
    const session = this.findSession(computer, key);
    if (session === null || !isEnded(session)) return;
    const prompt = this.composerText.value;
    this.startError.value = "";
    this.sending.value = false;
    await this._performStart(
      startBody({
        computer,
        folder: session.folder,
        agent: session.agent,
        resume: session.session,
        prompt,
      }),
      {
        computer,
        folder: session.folder,
        agent: session.agent,
        resume: session.session,
        key,
        prompt,
        baselineLastRowId: this.transcript.value?.lastRowId ?? "",
      },
      false,
    );
    if (this.startError.value.length === 0) this.composerText.value = "";
  }

  /** Open Settings › AI to pair a computer or check the AI host. @returns {Promise<void>} */
  async openSettings() {
    const host = await this.host();
    if (host === null) return;
    try {
      await host.request("apps.open", ["settings", "/ai"]);
    } catch {}
  }
}

export default new Sessions();
