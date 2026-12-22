/**
 * @file The paired computer's links in Links: reads the pairing, asks the computer's AI host for
 * its links and their covers when the screen opens and every five minutes while it is open, keeps
 * the last good answer and covers in the page's storage, sends changes while the computer answers,
 * and keeps its errors as short lines. Active only while a computer is paired.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { hostLinks } from "@carlos/ai";
import { isNative } from "../lib/backend/index.js";
import { relayFetch } from "../lib/carlos-relay.js";
import {
  cachedComputerCovers,
  cachedComputerLinks,
  pairedComputer,
  phoneKey,
  saveComputerCovers,
  saveComputerLinks,
} from "../lib/carlos-keys.js";
import { splitTags, tagCounts, filterLinks, linkGroups } from "../lib/links.js";
import { computerStateLine } from "../lib/computer-tasks.js";
import device from "./device.js";
import { effect } from "@lightstart/light/signals";
import journal from "./journal.js";
import { endpointsOf, localLinkUp, noteAppReturned, noteNetworkChanged, registerEndpoints, routeFetchFor } from "../lib/host-routes.js";
import windows from "./windows.js";

/** @import { HostLink } from "../lib/links.js" */
/** @import { PairedSessionOptions } from "@carlos/ai" */
/** @import { KeyPair } from "@carlos/pair" */
/** @import { PairingRecord } from "../lib/carlos-keys.js" */

/** @typedef {{ id: string, url?: string, title?: string, tags?: string[], list?: string, state?: HostLink["state"], addNote?: string, editNote?: { id: string, text: string }, removeNote?: string }} HostLinkUpdate */
/** @typedef {{ url: string, title?: string, note?: string, tags?: string[], list?: string }} HostLinkAdd */
/** @typedef {{ links: () => Promise<HostLink[]>, add: (change: HostLinkAdd) => Promise<HostLink>, update: (change: HostLinkUpdate) => Promise<HostLink>, remove: (id: string) => Promise<void>, cover: (id: string) => Promise<{ type: string, data: Uint8Array } | null>, close: () => Promise<void> }} LinksClient */
/** @typedef {(options: PairedSessionOptions) => LinksClient} LinksClientFactory */
/** @typedef {{ links: HostLink[], syncedAt: number }} LinkCache */
/** @typedef {Record<string, Blob>} CoverCache */
/** @typedef {{ read: () => Promise<LinkCache | null>, save: (value: LinkCache) => Promise<void> }} LinkCacheStore */
/** @typedef {{ read: () => Promise<CoverCache | null>, save: (value: CoverCache) => Promise<void> }} CoverCacheStore */
/** @typedef {{ kind: "add", url: string, title: string, tags: string, list: string, note: string }} AddSheet */
/** @typedef {{
 *   makeClient?: LinksClientFactory,
 *   pairing?: () => Promise<PairingRecord | null>,
 *   phoneKey?: () => Promise<KeyPair>,
 *   cache?: LinkCacheStore,
 *   covers?: CoverCacheStore,
 *   coversCache?: CoverCacheStore,
 * }} Options */

const REFRESH_MS = 5 * 60 * 1000;
const COVER_CONCURRENCY = 3;

/** @param {unknown} error @returns {string} */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** @returns {string} */
const unreachable = () => {
  const value = t("links.unreachable");
  return value === "links.unreachable" ? "The computer is not reachable." : value;
};

/** @param {string[]} tags @returns {string[]} */
const cleanTags = (tags) => {
  /** @type {string[]} */
  const out = [];
  for (const entry of tags) {
    const tag = entry.trim();
    if (tag.length > 0 && !out.includes(tag)) out.push(tag);
  }
  return out;
};

const defaultCache = () => ({
  read: () => cachedComputerLinks(),
  save: (/** @type {LinkCache} */ value) => saveComputerLinks(value),
});

const defaultCovers = () => ({
  read: () => cachedComputerCovers(),
  save: (/** @type {CoverCache} */ value) => saveComputerCovers(value),
});

class Links extends Controller {
  /** Whether a computer is paired. @type {import("@lightstart/light/signals").Signal<boolean>} */
  paired = signal(false);
  /** The paired computer's name. @type {import("@lightstart/light/signals").Signal<string>} */
  host = signal("");
  /** @type {import("@lightstart/light/signals").Signal<HostLink[]>} */
  links = signal(/** @type {HostLink[]} */ ([]));
  /** Cover object URLs by link id. @type {import("@lightstart/light/signals").Signal<Record<string, string>>} */
  covers = signal(/** @type {Record<string, string>} */ ({}));
  /** Whether the last fetch worked. @type {import("@lightstart/light/signals").Signal<boolean>} */
  online = signal(false);
  /** When the last good answer came, in epoch milliseconds; 0 when never. @type {import("@lightstart/light/signals").Signal<number>} */
  syncedAt = signal(0);
  /** The last failure, as a short line; "" when none. @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  selectedId = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  tag = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  query = signal("");
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  showArchived = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<AddSheet | null>} */
  sheet = signal(/** @type {AddSheet | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  sheetError = signal("");
  /** The link whose removal is waiting for confirmation. @type {import("@lightstart/light/signals").Signal<string | null>} */
  removeId = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  noteDraft = signal("");
  /** @type {import("@lightstart/light/signals").Signal<{ id: string, text: string } | null>} */
  editingNote = signal(/** @type {{ id: string, text: string } | null} */ (null));
  /** @type {import("@lightstart/light/signals").Computed<HostLink[]>} */
  visible = computed(() =>
    filterLinks(this.links.value, {
      tag: this.tag.value,
      query: this.query.value,
      showArchived: this.showArchived.value,
    }),
  );
  /** @type {import("@lightstart/light/signals").Computed<import("../lib/links.js").LinkGroup[]>} */
  groups = computed(() => linkGroups(this.visible.value, this.showArchived.value));
  /** @type {import("@lightstart/light/signals").Computed<import("../lib/links.js").LinkTag[]>} */
  tags = computed(() => tagCounts(this.links.value, this.showArchived.value));
  /** @type {import("@lightstart/light/signals").Computed<HostLink | null>} */
  selected = computed(() => this.links.value.find((link) => link.id === this.selectedId.value) ?? null);
  /** @type {import("@lightstart/light/signals").Computed<string>} */
  stateLine = computed(() => computerStateLine(this.online.value, this.syncedAt.value));

  _active = false;
  _token = 0;
  _fetchToken = 0;
  /** @type {LinksClient | null} */
  _client = null;
  /** @type {ReturnType<typeof setInterval> | null} */
  _timer = null;
  /** @type {LinksClientFactory} */
  _makeClient = (options) => /** @type {LinksClient} */ (/** @type {unknown} */ (hostLinks(options)));
  /** @type {(() => Promise<PairingRecord | null>) | null} */
  _pairingFn = null;
  /** @type {(() => Promise<KeyPair>) | null} */
  _phoneKeyFn = null;
  /** @type {LinkCacheStore} */
  _cache = defaultCache();
  /** @type {CoverCacheStore} */
  _covers = defaultCovers();
  /** @type {Map<string, Blob>} */
  _coverBlobs = new Map();
  /** @type {Map<string, string>} */
  _coverUrls = new Map();
  /** @type {Set<string>} */
  _coverRequested = new Set();

  constructor() {
    super("links");
  }

  /**
   * Replace how the controller finds the pairing, the phone's key, its links client and its
   * caches, for a test.
   * @param {Options} [options]
   * @returns {this}
   */
  use(options = {}) {
    if (options.makeClient !== undefined) this._makeClient = options.makeClient;
    if (options.pairing !== undefined) this._pairingFn = options.pairing;
    if (options.phoneKey !== undefined) this._phoneKeyFn = options.phoneKey;
    if (options.cache !== undefined) this._cache = options.cache;
    const covers = options.covers ?? options.coversCache;
    if (covers !== undefined) this._covers = covers;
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
      this._revokeCovers();
    });
    this.$own(windows.onBack("links", () => this.back()));
    this.$own(windows.onHome("links", () => this.home()));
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
    this.links.value = [];
    this.online.value = false;
    this.syncedAt.value = 0;
    this.error.value = "";
    this.selectedId.value = null;
    this.tag.value = null;
    this.query.value = "";
    this.showArchived.value = false;
    this.sheet.value = null;
    this.sheetError.value = "";
    this.removeId.value = null;
    this.noteDraft.value = "";
    this.editingNote.value = null;
    this._revokeCovers();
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

  _revokeCovers() {
    for (const url of this._coverUrls.values()) URL.revokeObjectURL(url);
    this._coverUrls.clear();
    this._coverBlobs.clear();
    this._coverRequested.clear();
    this.covers.value = {};
  }

  _publishCovers() {
    /** @type {Record<string, string>} */
    const next = {};
    for (const [id, url] of this._coverUrls) next[id] = url;
    this.covers.value = next;
  }

  /** @param {string} id @param {Blob} blob */
  _setCoverBlob(id, blob) {
    const old = this._coverUrls.get(id);
    if (old !== undefined) URL.revokeObjectURL(old);
    this._coverBlobs.set(id, blob);
    this._coverUrls.set(id, URL.createObjectURL(blob));
    this._publishCovers();
  }

  /** @param {HostLink[]} links @param {CoverCache | null} covers */
  _loadCachedCovers(links, covers) {
    if (covers === null) return;
    for (const link of links) {
      if (!link.hasCover) continue;
      const blob = covers[link.id];
      if (blob instanceof Blob) this._setCoverBlob(link.id, blob);
    }
  }

  /** @param {HostLink[]} links */
  _pruneCovers(links) {
    const keep = new Set(links.filter((link) => link.hasCover).map((link) => link.id));
    let removed = false;
    for (const id of [...this._coverBlobs.keys()]) {
      if (keep.has(id)) continue;
      const url = this._coverUrls.get(id);
      if (url !== undefined) URL.revokeObjectURL(url);
      this._coverUrls.delete(id);
      this._coverBlobs.delete(id);
      this._coverRequested.delete(id);
      removed = true;
    }
    if (removed) {
      this._publishCovers();
      void this._writeCovers();
    }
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

  /** @returns {Promise<LinkCache | null>} */
  async _readCache() {
    try {
      return await this._cache.read();
    } catch {
      return null;
    }
  }

  /** @param {LinkCache} value @returns {Promise<void>} */
  async _writeCache(value) {
    try {
      await this._cache.save(value);
    } catch {}
  }

  /** @returns {Promise<CoverCache | null>} */
  async _readCovers() {
    try {
      return await this._covers.read();
    } catch {
      return null;
    }
  }

  async _writeCovers() {
    try {
      await this._covers.save(Object.fromEntries(this._coverBlobs));
    } catch {}
  }

  /** @param {PairingRecord} pairing @returns {Promise<LinksClient>} */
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
      this.links.value = cached.links;
      this.syncedAt.value = cached.syncedAt;
    }
    const cachedCovers = await this._readCovers();
    if (!this._active || token !== this._token) return;
    this._loadCachedCovers(this.links.value, cachedCovers);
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
      const links = await client.links();
      if (!this._active || token !== this._fetchToken || this._client !== client) return;
      const syncedAt = Date.now();
      this.links.value = links;
      if (this.selectedId.value !== null && !links.some((link) => link.id === this.selectedId.value)) this.selectedId.value = null;
      this._pruneCovers(links);
      this.syncedAt.value = syncedAt;
      this.online.value = true;
      this.error.value = "";
      await this._writeCache({ links, syncedAt });
      await this._loadCovers(client, token);
    } catch (error) {
      if (!this._active || token !== this._fetchToken || this._client !== client) return;
      this.online.value = false;
      this.error.value = messageOf(error);
    }
  }

  /** @param {LinksClient} client @param {number} token */
  async _loadCovers(client, token) {
    const pending = this.links.value.filter((link) => link.hasCover && !this._coverBlobs.has(link.id) && !this._coverRequested.has(link.id));
    if (pending.length === 0) return;
    let index = 0;
    const worker = async () => {
      while (index < pending.length) {
        const link = pending[index++];
        if (!this._active || token !== this._token || this._client !== client) return;
        this._coverRequested.add(link.id);
        try {
          const answer = await client.cover(link.id);
          if (answer === null) continue;
          if (!this._active || token !== this._fetchToken || this._client !== client) return;
          const blob = new Blob([/** @type {BlobPart} */ (/** @type {unknown} */ (answer.data))], {
            type: answer.type.length > 0 ? answer.type : "application/octet-stream",
          });
          this._setCoverBlob(link.id, blob);
          await this._writeCovers();
        } catch {}
      }
    };
    const workers = Array.from({ length: Math.min(COVER_CONCURRENCY, pending.length) }, () => worker());
    await Promise.all(workers);
  }

  /** @param {HostLinkUpdate} change @param {boolean} [rethrow] @returns {Promise<boolean>} */
  async _apply(change, rethrow = false) {
    const client = this._client;
    if (client === null || !this.online.value) {
      const message = unreachable();
      this.error.value = message;
      if (rethrow) throw new Error(message);
      return false;
    }
    try {
      await client.update(change);
    } catch (error) {
      const message = messageOf(error);
      await this.refresh();
      this.error.value = message;
      if (rethrow) throw new Error(message);
      return false;
    }
    this.error.value = "";
    await this.refresh();
    return true;
  }

  /** @param {HostLinkAdd} change @returns {Promise<void>} */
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

  /** @param {string} id */
  openRemove(id) {
    const link = this.links.value.find((entry) => entry.id === id);
    if (link === undefined) return;
    this.removeId.value = id;
  }

  closeRemove() {
    this.removeId.value = null;
  }

  /** @param {string} id @returns {Promise<void>} */
  async _forgetLink(id) {
    const links = this.links.value.filter((link) => link.id !== id);
    this.links.value = links;
    const url = this._coverUrls.get(id);
    if (url !== undefined) URL.revokeObjectURL(url);
    this._coverUrls.delete(id);
    this._coverBlobs.delete(id);
    this._coverRequested.delete(id);
    this._publishCovers();
    if (this.selectedId.value === id) this.clearSelection();
    await this._writeCache({ links, syncedAt: this.syncedAt.value });
    await this._writeCovers();
  }

  /** @returns {Promise<void>} */
  async confirmRemove() {
    const id = this.removeId.value;
    if (id === null) return;
    const link = this.links.value.find((entry) => entry.id === id);
    if (link === undefined) {
      this.closeRemove();
      return;
    }
    const client = this._client;
    if (client === null || !this.online.value) {
      this.error.value = unreachable();
      this.closeRemove();
      return;
    }
    try {
      await client.remove(id);
    } catch (error) {
      await this.refresh();
      this.error.value = messageOf(error);
      this.closeRemove();
      return;
    }
    this.closeRemove();
    this.error.value = "";
    await this._forgetLink(id);
    await this.refresh();
  }

  /** @param {string} id @param {HostLink["state"]} state */
  async setState(id, state) {
    const link = this.links.value.find((entry) => entry.id === id);
    if (link === undefined || link.state === state) return;
    await this._apply({ id, state });
  }

  /** @param {string} id */
  async markRead(id) {
    await this.setState(id, "read");
  }

  /** @param {string} id */
  async markUnread(id) {
    await this.setState(id, "unread");
  }

  /** @param {string} id */
  async toggleRead(id) {
    const link = this.links.value.find((entry) => entry.id === id);
    if (link === undefined) return;
    await this.setState(id, link.state === "unread" ? "read" : "unread");
  }

  /** @param {string} id */
  async archive(id) {
    const link = this.links.value.find((entry) => entry.id === id);
    if (link === undefined) return;
    await this.setState(id, link.state === "archived" ? "read" : "archived");
  }

  /** @param {string} id */
  async open(id) {
    const link = this.links.value.find((entry) => entry.id === id);
    if (link === undefined) return;
    if (link.state === "unread" && this.online.value) await this.setState(id, "read");
    this.openLink(link.url);
  }

  /** @param {string} id @param {string[]} tags */
  async setTags(id, tags) {
    await this._apply({ id, tags: cleanTags(tags) });
  }

  /** @param {string} id @param {string} list */
  async setList(id, list) {
    await this._apply({ id, list: list.trim() });
  }

  /** @param {string} id @param {string} text @returns {Promise<boolean>} */
  async addNote(id, text) {
    const clean = text.trim();
    if (clean.length === 0) return false;
    const ok = await this._apply({ id, addNote: clean });
    if (ok) this.noteDraft.value = "";
    return ok;
  }

  /** @param {string} id @param {string} noteId @param {string} text @returns {Promise<boolean>} */
  async editNote(id, noteId, text) {
    const clean = text.trim();
    if (clean.length === 0) return false;
    const ok = await this._apply({ id, editNote: { id: noteId, text: clean } });
    if (ok) this.editingNote.value = null;
    return ok;
  }

  /** @param {string} id @param {string} noteId @returns {Promise<boolean>} */
  async removeNote(id, noteId) {
    return this._apply({ id, removeNote: noteId });
  }

  /** @param {string} id */
  select(id) {
    this.selectedId.value = id;
    this.noteDraft.value = "";
    this.editingNote.value = null;
  }

  clearSelection() {
    this.selectedId.value = null;
    this.noteDraft.value = "";
    this.editingNote.value = null;
  }

  /** @param {string | null} tag */
  setTag(tag) {
    this.tag.value = tag !== null && this.tag.value === tag ? null : tag;
  }

  /** @param {string} query */
  setQuery(query) {
    this.query.value = query;
  }

  /** @param {boolean} show */
  setShowArchived(show) {
    this.showArchived.value = show;
  }

  toggleArchived() {
    this.showArchived.value = !this.showArchived.value;
  }

  openAddSheet() {
    this.sheetError.value = "";
    this.sheet.value = { kind: "add", url: "", title: "", tags: "", list: "", note: "" };
  }

  closeSheet() {
    this.sheet.value = null;
    this.sheetError.value = "";
  }

  /** @param {Partial<AddSheet>} patch */
  setSheet(patch) {
    const sheet = this.sheet.value;
    if (sheet !== null) this.sheet.value = { ...sheet, ...patch };
  }

  async submitAdd() {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const url = sheet.url.trim();
    if (url.length === 0) return;
    /** @type {HostLinkAdd} */
    const change = { url };
    const title = sheet.title.trim();
    if (title.length > 0) change.title = title;
    const note = sheet.note.trim();
    if (note.length > 0) change.note = note;
    const tags = splitTags(sheet.tags);
    change.tags = tags;
    const list = sheet.list.trim();
    if (list.length > 0) change.list = list;
    try {
      await this.add(change);
      this.closeSheet();
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }

  home() {
    this.closeSheet();
    this.closeRemove();
    this.selectedId.value = null;
    this.noteDraft.value = "";
    this.editingNote.value = null;
  }

  /** @returns {boolean} */
  back() {
    if (!this._active) return false;
    if (this.sheet.value !== null) {
      this.closeSheet();
      return true;
    }
    if (this.removeId.value !== null) {
      this.closeRemove();
      return true;
    }
    if (this.selectedId.value !== null) {
      this.clearSelection();
      return true;
    }
    return false;
  }

  /** @param {string} link */
  openLink(link) {
    const target = link.trim();
    if (target.length === 0) return;
    void import("./browser.js").then(({ default: browser }) => browser.openUrl(target));
  }
}

export default new Links();
