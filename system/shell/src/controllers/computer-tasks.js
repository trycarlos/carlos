/**
 * @file The paired computer's lightcode tasks in Tasks: reads the pairing, asks the computer's AI
 * host for its projects and tasks when the screen opens and every five minutes while it is open,
 * keeps the last good answer in the page's storage, sends ticks and new tasks while the computer
 * answers, and keeps its errors as short lines. Active only while a computer is paired.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { hostTasks } from "@carlos/ai";
import { isNative } from "../lib/backend/index.js";
import { relayFetch } from "../lib/carlos-relay.js";
import { cachedComputerTasks, pairedComputer, phoneKey, saveComputerTasks } from "../lib/carlos-keys.js";
import { computerProjects, computerStateLine } from "../lib/computer-tasks.js";
import device from "./device.js";
import { effect } from "@lightstart/light/signals";
import journal from "./journal.js";
import { endpointsOf, localLinkUp, noteAppReturned, noteNetworkChanged, registerEndpoints, routeFetchFor } from "../lib/host-routes.js";

/** @import { HostProject, HostTask, HostTaskAdd, HostTasks, PairedSessionOptions } from "@carlos/ai" */
/** @import { KeyPair } from "@carlos/pair" */
/** @import { PairingRecord } from "../lib/carlos-keys.js" */
/** @import { ComputerProject } from "../lib/computer-tasks.js" */

/** @typedef {(options: PairedSessionOptions) => HostTasks} TasksClientFactory */
/** @typedef {{ projects: HostProject[], tasks: HostTask[], syncedAt: number }} TaskCache */
/** @typedef {{ read: () => Promise<TaskCache | null>, save: (value: TaskCache) => Promise<void> }} TaskCacheStore */
/** @typedef {{
 *   makeClient?: TasksClientFactory,
 *   pairing?: () => Promise<PairingRecord | null>,
 *   phoneKey?: () => Promise<KeyPair>,
 *   cache?: TaskCacheStore,
 * }} Options */

const REFRESH_MS = 5 * 60 * 1000;

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** @returns {string} */
const unreachable = () => {
  const value = t("tasks.computer.unreachable");
  return value === "tasks.computer.unreachable" ? "The computer is not reachable." : value;
};

const defaultCache = () => ({
  read: () => cachedComputerTasks(),
  save: (/** @type {TaskCache} */ value) => saveComputerTasks(value),
});

class ComputerTasks extends Controller {
  /** Whether a computer is paired. @type {import("@lightstart/light/signals").Signal<boolean>} */
  paired = signal(false);
  /** The paired computer's name. @type {import("@lightstart/light/signals").Signal<string>} */
  host = signal("");
  /** @type {import("@lightstart/light/signals").Signal<HostProject[]>} */
  projects = signal(/** @type {HostProject[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<HostTask[]>} */
  tasks = signal(/** @type {HostTask[]} */ ([]));
  /** Whether the last fetch worked. @type {import("@lightstart/light/signals").Signal<boolean>} */
  online = signal(false);
  /** When the last good answer came, in epoch milliseconds; 0 when never. @type {import("@lightstart/light/signals").Signal<number>} */
  syncedAt = signal(0);
  /** The last failure, as a short line; "" when none. @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** @type {import("@lightstart/light/signals").Computed<ComputerProject[]>} */
  groups = computed(() => computerProjects(this.projects.value, this.tasks.value));
  /** @type {import("@lightstart/light/signals").Computed<string>} */
  stateLine = computed(() => computerStateLine(this.online.value, this.syncedAt.value));

  _active = false;
  _token = 0;
  _fetchToken = 0;
  /** @type {HostTasks | null} */
  _client = null;
  /** @type {ReturnType<typeof setInterval> | null} */
  _timer = null;
  /** @type {TasksClientFactory} */
  _makeClient = (options) => hostTasks(options);
  /** @type {(() => Promise<PairingRecord | null>) | null} */
  _pairingFn = null;
  /** @type {(() => Promise<KeyPair>) | null} */
  _phoneKeyFn = null;
  /** @type {TaskCacheStore} */
  _cache = defaultCache();

  constructor() {
    super("computer-tasks");
  }

  /**
   * Replace how the controller finds the pairing, the phone's key, its tasks client and its cache,
   * for a test.
   * @param {Options} [options]
   * @returns {this}
   */
  use(options = {}) {
    if (options.makeClient !== undefined) this._makeClient = options.makeClient;
    if (options.pairing !== undefined) this._pairingFn = options.pairing;
    if (options.phoneKey !== undefined) this._phoneKeyFn = options.phoneKey;
    if (options.cache !== undefined) this._cache = options.cache;
    return this;
  }

  connected() {
    let network = device.readings.network.value;
    const watch = effect(() => {
      const next = device.readings.network.value;
      if (next === network) return;
      network = next;
      noteNetworkChanged();
    });
    this.$own(() => {
      watch.dispose();
      this._stopTimer();
      this._closeClient();
    });
    return null;
  }

  attach() {
    if (this._active) return;
    this._active = true;
    this.error.value = "";
    void this._open();
  }

  detach() {
    this._active = false;
    this._token += 1;
    this._stopTimer();
    this._closeClient();
    this._reset();
  }

  _reset() {
    this.paired.value = false;
    this.host.value = "";
    this.projects.value = [];
    this.tasks.value = [];
    this.online.value = false;
    this.syncedAt.value = 0;
    this.error.value = "";
  }

  _stopTimer() {
    if (this._timer !== null) clearInterval(this._timer);
    this._timer = null;
  }

  _closeClient() {
    const client = this._client;
    this._client = null;
    if (client === null) return;
    void client.close().catch(() => undefined);
  }

  /** @returns {Promise<PairingRecord | null>} */
  async _readPairing() {
    try {
      return this._pairingFn !== null ? await this._pairingFn() : await pairedComputer();
    } catch {
      return null;
    }
  }

  /** @returns {Promise<KeyPair>} */
  async _readKey() {
    return this._phoneKeyFn !== null ? await this._phoneKeyFn() : await phoneKey();
  }

  /** @returns {Promise<TaskCache | null>} */
  async _readCache() {
    try {
      return await this._cache.read();
    } catch {
      return null;
    }
  }

  /** @param {TaskCache} value @returns {Promise<void>} */
  async _writeCache(value) {
    try {
      await this._cache.save(value);
    } catch {}
  }

  /** @param {PairingRecord} pairing @returns {Promise<HostTasks>} */
  async _buildClient(pairing) {
    const key = await this._readKey();
    const baseFetch = /** @type {(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>} */ (isNative()
      ? relayFetch
      : (/** @type {RequestInfo | URL} */ input, /** @type {RequestInit | undefined} */ init) => fetch(input, init));
    const fetchRoute = routeFetchFor(pairing, baseFetch, { readKey: () => this._readKey(), log: (text) => journal.write("warn", text), onWifi: () => localLinkUp(device.readings.network.value.value) });
    return this._makeClient({
      url: endpointsOf(pairing).home,
      phoneId: pairing.phoneId,
      staticKey: key,
      hostKey: pairing.hostKey,
      fetch: fetchRoute,
    });
  }

  async _open() {
    const token = ++this._token;
    const pairing = await this._readPairing();
    if (!this._active || token !== this._token) return;
    if (pairing === null) {
      this._reset();
      return;
    }
    noteAppReturned(pairing.id);
    void registerEndpoints([pairing]);
    this.paired.value = true;
    this.host.value = pairing.hostName;
    this.online.value = false;
    const cached = await this._readCache();
    if (!this._active || token !== this._token) return;
    if (cached !== null) {
      this.projects.value = cached.projects;
      this.tasks.value = cached.tasks;
      this.syncedAt.value = cached.syncedAt;
    }
    let client;
    try {
      client = await this._buildClient(pairing);
    } catch (error) {
      if (!this._active || token !== this._token) return;
      this.error.value = messageOf(error);
      return;
    }
    if (!this._active || token !== this._token) {
      void client.close().catch(() => undefined);
      return;
    }
    this._client = client;
    await this.refresh();
    if (!this._active || token !== this._token) return;
    this._timer = setInterval(() => void this.refresh(), REFRESH_MS);
  }

  async refresh() {
    if (!this._active) return;
    const client = this._client;
    if (client === null) return;
    const token = ++this._fetchToken;
    try {
      const projects = await client.projects();
      const tasks = await client.tasks();
      if (!this._active || token !== this._fetchToken || this._client !== client) return;
      const syncedAt = Date.now();
      this.projects.value = projects;
      this.tasks.value = tasks;
      this.syncedAt.value = syncedAt;
      this.online.value = true;
      this.error.value = "";
      await this._writeCache({ projects, tasks, syncedAt });
    } catch (error) {
      if (!this._active || token !== this._fetchToken || this._client !== client) return;
      this.online.value = false;
      this.error.value = messageOf(error);
    }
  }

  /** @param {string} id */
  async toggle(id) {
    const row = this.tasks.value.find((entry) => entry.id === id);
    if (row === undefined) return;
    const client = this._client;
    if (client === null || !this.online.value) {
      this.error.value = unreachable();
      return;
    }
    const state = row.state === "done" ? "todo" : "done";
    try {
      await client.update({ project: row.project, id: row.id, state });
    } catch (error) {
      const message = messageOf(error);
      await this.refresh();
      this.error.value = message;
      return;
    }
    await this.refresh();
  }

  /** @param {HostTaskAdd} change @returns {Promise<void>} */
  async add(change) {
    const client = this._client;
    if (client === null || !this.online.value) {
      const message = unreachable();
      this.error.value = message;
      throw new Error(message);
    }
    try {
      await client.add(change);
    } catch (error) {
      const message = messageOf(error);
      await this.refresh();
      this.error.value = message;
      throw new Error(message);
    }
    this.error.value = "";
    await this.refresh();
  }

  /** @param {string} link */
  openLink(link) {
    const target = link.trim();
    if (target.length === 0) return;
    void import("./browser.js").then(({ default: browser }) => browser.openUrl(target));
  }
}

export default new ComputerTasks();
