import { errorKind } from "../lib/browser-errors.js";
import { paragraphsOf } from "../lib/reader.js";
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { computed, effect, signal } from "@lightstart/light/signals";
import device from "./device.js";
import windows from "./windows.js";
import apps from "./apps.js";
import hub from "./hub.js";
import permissions from "./permissions.js";
import preferences from "./preferences.js";
import system from "./system.js";
import { backend } from "../lib/backend/index.js";
import { resolveAddress } from "../lib/address.js";
import { WEB_PARTITION, clampZoom, hostForTab, hostOf, isBlockedHost, parseBlocklist, parseUnread, privatePartition, resolveIcon, shortcutFor, siteForHost } from "../lib/browser.js";
import { compileScriptlets, cosmeticScripts, emptyFilters, networkBlocked, parseFilters } from "../lib/filters.js";
import { fieldText, sentLogin } from "../lib/frame.js";
import { fieldTextOf } from "../lib/field-text.js";
import { PULL_THRESHOLD, pullBand, pullLine } from "../lib/pull.js";
import { heldLink } from "../lib/held-link.js";
import { rowsToTabs, rowSnapshot, tabChanges, tabToRow } from "../lib/browser-tabs.js";
import library from "./library.js";
import tab from "../models/tab.js";

/** @import { Signal } from "@lightstart/light/signals" */
/** @import { SiteNotificationEvent } from "../../../backend/contract.ts" */
/** @import { SiteState } from "../lib/hub.js" */
/** @import { TabSnapshot } from "../lib/browser-tabs.js" */

/**
 * One tab: what it shows, where it has been and whether it is loading.
 * @typedef {{
 *   id: string,
 *   url: string,
 *   title: string,
 *   pageTitle: string,
 *   loading: boolean,
 *   blocked: number,
 *   history: string[],
 *   historyAt: number,
 *   iconUrl: string,
 *   zoom: number,
 *   token: string,
 *   attachable: boolean,
 *   attached: boolean,
 *   partition: string,
 *   private?: boolean,
 *   opener?: string,
 * }} BrowserTab
 */

/**
 * A site title a tab reports, for the shell's pinned sites.
 * @typedef {{ url: string, title: string }} SiteTitle
 */

/** @typedef {{ granted: string[], refused: string[] }} Kept */

/** @param {number} now @returns {string} */
const localDay = (now) => {
  const date = new Date(now);
  return String(date.getFullYear()) + "-" + String(date.getMonth() + 1) + "-" + String(date.getDate());
};

/** Where the day's blocked count is kept on the phone: `day count`, as "2026-12-14 1284". */
const BLOCKED_KEY = "carlos.blockedToday";

/** The kept `{ day, count }`, or an empty day when there is none. @returns {{ day: string, count: number }} */
const storedBlocked = () => {
  let text = "";
  try {
    text = globalThis.localStorage?.getItem(BLOCKED_KEY) ?? "";
  } catch {
    text = "";
  }
  const [day = "", count = ""] = text.split(" ");
  const value = Number(count);
  return { day, count: Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0 };
};

/** @param {string} day @param {number} count */
const storeBlocked = (day, count) => {
  try {
    globalThis.localStorage?.setItem(BLOCKED_KEY, day + " " + String(count));
  } catch {
    // Nowhere to keep it: the count lasts until the page reloads.
  }
};

/** @param {number} now @returns {number} */
const untilMidnight = (now) => {
  const date = new Date(now);
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return Math.max(1, next.getTime() - now);
};

/** @typedef {{ [origin: string]: Kept }} SitePermissions */

export class Browser extends Controller {
  /** A tab's frame as the keyboard's target, as the Browser's view registers it. @type {((id: string) => import("./keyboard.js").KeyTarget | null) | null} */
  _targetOf = null;
  /** Fills a login in a tab's frames, as the Browser's view registers it. @type {((id: string, login: { origin: string, username: string, password: string }, options: { mode: "login" | "strong", fromUsername?: boolean }) => Promise<{ filled: boolean, username: string } | null>) | null} */
  _fillRunner = null;
  /** The last of what pages told the keyboard. @type {Promise<void>} */
  _told = Promise.resolve();
  /** Goes back or forward in a tab's frame's own history, as the Browser's view registers it. @type {((id: string, direction: "back" | "forward") => Promise<boolean>) | null} */
  _navRunner = null;
  /** @type {Signal<BrowserTab[]>} */
  tabs = signal(/** @type {BrowserTab[]} */ ([]));
  /** Whether the saved tabs were read at this start; the view waits for it before opening a blank tab. */
  restored = signal(false);
  activeId = signal("");
  addressFocused = signal(false);
  addressText = signal("");
  showTabs = signal(false);
  /** @type {Signal<"tabs" | "private" | "downloads">} */
  tabsView = signal(/** @type {"tabs" | "private" | "downloads"} */ ("tabs"));
  libraryOpen = signal(false);
  /** @type {Signal<"history" | "bookmarks" | "readLater">} */
  libraryView = signal(/** @type {"history" | "bookmarks" | "readLater"} */ ("history"));
  moreOpen = signal(false);
  /** The link whose sheet is open, with the tab it was held in; null when closed. @type {Signal<{ url: string, title: string, tabId: string } | null>} */
  heldLink = signal(/** @type {{ url: string, title: string, tabId: string } | null} */ (null));
  shareOpen = signal(false);
  /** A link Share is sharing instead of the active tab's page; null for the page. @type {Signal<{ url: string, title: string } | null>} */
  sharing = signal(/** @type {{ url: string, title: string } | null} */ (null));
  /** What Share says after Save as PDF: the file's name, or why it failed; null before. @type {Signal<{ kind: "saved", name: string } | { kind: "error", text: string } | null>} */
  pdfNotice = signal(/** @type {{ kind: "saved", name: string } | { kind: "error", text: string } | null} */ (null));
  siteOpen = signal(false);
  sitePermissionsOpen = signal(false);
  /** An origin the site permissions sheet shows instead of the active tab's; "" for the tab's own. */
  sitePermissionsUrl = signal("");
  downloadsOpen = signal(false);
  reloadTick = signal(0);
  /** The pull's distance in px after the rubber band; 0 at rest. */
  pull = signal(0);
  /** Whether a pulled refresh is waiting for its tab to finish loading. */
  pullRefreshing = signal(false);
  /** Find in page: whether its bar is open, what is typed and what the page answered. */
  findOpen = signal(false);
  findQuery = signal("");
  /** @type {Signal<{ count: number, active: number }>} */
  findResult = signal({ count: 0, active: -1 });
  /** The article Reader shows, for the tab it was read from; null when Reader is closed. @type {Signal<{ tabId: string, host: string, url: string, article: import("../lib/reader.js").ReaderArticle } | null>} */
  reader = signal(/** @type {{ tabId: string, host: string, url: string, article: import("../lib/reader.js").ReaderArticle } | null} */ (null));
  readerSize = signal(2);
  readerSpeaking = signal(false);
  /** The tabs whose page reads as an article, by tab id. @type {Signal<ReadonlySet<string>>} */
  readerTabs = signal(/** @type {ReadonlySet<string>} */ (new Set()));
  /** Whether the active tab's page can be shown in Reader. */
  readerAvailable = computed(() => this.readerTabs.value.has(this.activeId.value));
  /** A tab's page that could not load, by tab id: the error page shown in its place. @type {Signal<ReadonlyMap<string, { kind: string, reason: string, host: string }>>} */
  pageErrors = signal(/** @type {ReadonlyMap<string, { kind: string, reason: string, host: string }>} */ (new Map()));
  /** @type {Signal<import("../lib/browser.js").DownloadItem[]>} */
  downloads = signal(/** @type {import("../lib/browser.js").DownloadItem[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Computed<number>} */
  tabCount = computed(() => this.tabs.value.length);
  /** @type {import("@lightstart/light/signals").Computed<number>} */
  blockedCount = computed(() => this.activeTab()?.blocked ?? 0);
  /** Requests blocked today, reset at local midnight and kept on the phone (localStorage). @type {Signal<number>} */
  blockedToday = signal(0);
  /** @type {import("@lightstart/light/signals").Computed<string>} */
  activeTitle = computed(() => {
    const tab = this.activeTab();
    if (tab === null) return t("browser.noTabs");
    if (tab.pageTitle.length > 0) return tab.pageTitle;
    return tab.url.length > 0 ? tab.url : t("browser.newTab");
  });

  /** @type {Set<(event: SiteNotificationEvent) => void>} */
  _notificationListeners = new Set();
  /** @type {Set<(value: SiteTitle) => void>} */
  _titleListeners = new Set();
  /** @type {ReadonlySet<string>} */
  _blockedHosts = new Set();
  /** @type {import("../lib/filters.js").Filters} */
  _filters = emptyFilters();
  /** Whether the Privacy switch blocks ads and trackers now; null until it was read. @type {boolean | null} */
  _blocking = null;
  /** @type {Map<string, SiteState>} */
  _siteStates = new Map();
  _next = 0;
  _privateSession = 0;

  /** The tab a pulled refresh is waiting on; "" when none. */
  _pullTab = "";

  _identityReported = false;
  _blockedDay = "";
  /** @type {ReturnType<typeof setTimeout> | null} */
  _blockedSaveTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _blockedMidnightTimer = null;
  /** @type {Map<string, string>} runtime tab id to the `tab` model row id. */
  _tabRowIds = new Map();
  /** @type {Map<string, TabSnapshot>} row id to the fields last written. */
  _savedTabRows = new Map();
  /** @type {Promise<void>} */
  _tabWrites = Promise.resolve();
  /** @type {ReturnType<typeof setTimeout> | null} */
  _tabSaveTimer = null;

  constructor() {
    super("browser");
  }

  async connected() {
    this.$own(windows.onBack("browser", () => this.back()));
    this.$own(this._listen());
    this._blockedDay = localDay(Date.now());
    const kept = storedBlocked();
    if (kept.day === this._blockedDay) this.blockedToday.value = kept.count;
    this._scheduleBlockedMidnight();
    this.$own(() => {
      if (this._blockedSaveTimer !== null) clearTimeout(this._blockedSaveTimer);
      if (this._blockedMidnightTimer !== null) clearTimeout(this._blockedMidnightTimer);
      if (this._tabSaveTimer !== null) clearTimeout(this._tabSaveTimer);
    });
    // The Privacy switch applies to the next request, without a session restart
    // (trycarlos/carlos#14): off drops the list, on reads it again.
    const following = effect(() => {
      const on = device.now("privacy")?.blocking !== false;
      if (on === this._blocking) return;
      this._blocking = on;
      if (on) { void this._loadBlocklist(); void this._loadFilters(); }
      else {
        this._blockedHosts = new Set();
        this._filters = emptyFilters();
        void Promise.resolve(backend().call.setPageScripts([])).catch(() => {});
      }
    });
    this.$own(() => following.dispose());
    await this._restoreTabs();
  }

  /** @returns {Promise<void>} */
  disconnected() {
    if (this._tabSaveTimer !== null) {
      clearTimeout(this._tabSaveTimer);
      this._tabSaveTimer = null;
    }
    this._syncTabs();
    return this._tabWrites;
  }

  /**
   * Read the saved tabs and rebuild them before the Browser draws its first tab: fresh runtime ids
   * and tokens, the web partition, and the saved active tab; when no saved rows are kept the tabs
   * stay empty for the view to open a blank one.
   * @returns {Promise<void>}
   */
  async _restoreTabs() {
    this.restored.value = false;
    try {
      await this._tabWrites.catch(() => {});
      const rows = await tab.getAll({});
      const restored = rowsToTabs(rows);
      this._tabRowIds = new Map();
      this._savedTabRows = new Map();
      if (restored.tabs.length > 0) {
        const kept = new Set(restored.tabs.map((row) => row.id));
        for (const row of rows) {
          const snapshot = rowSnapshot(row);
          if (kept.has(snapshot.id)) this._savedTabRows.set(snapshot.id, snapshot);
        }
        const built = restored.tabs.map((row) => {
          const id = "tab-" + String(++this._next);
          this._tabRowIds.set(id, row.id);
          return /** @type {BrowserTab} */ ({
            id,
            url: row.url,
            title: row.title.length > 0 ? row.title : hostForTab(row.url),
            pageTitle: row.pageTitle,
            loading: row.url.length > 0,
            blocked: 0,
            history: [...row.history],
            historyAt: row.historyAt,
            iconUrl: row.iconUrl,
            zoom: row.zoom,
            token: this._token(),
            attachable: false,
            attached: false,
            partition: WEB_PARTITION,
          });
        });
        this.tabs.value = built;
        const at = restored.tabs.findIndex((row) => row.id === restored.activeId);
        this.activeId.value = built[at >= 0 ? at : 0]?.id ?? "";
      } else {
        this.tabs.value = [];
        this.activeId.value = "";
      }
    } catch {
      this.tabs.value = [];
      this.activeId.value = "";
    } finally {
      this.restored.value = true;
    }
  }

  /** @returns {string} */
  _rowId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return "tab-" + crypto.randomUUID();
    return "tab-" + String(Date.now()) + "-" + String(Math.random()).slice(2, 10);
  }

  /** @returns {import("../lib/browser-tabs.js").TabRecord[]} */
  _persistedRows() {
    const activeTab = this.activeTab();
    const activeNormal = activeTab !== null && activeTab.private !== true ? activeTab.id : "";
    const rows = [];
    let order = 0;
    for (const current of this.tabs.value) {
      if (current.private === true) continue;
      let id = this._tabRowIds.get(current.id);
      if (id === undefined) {
        id = this._rowId();
        this._tabRowIds.set(current.id, id);
      }
      const saved = this._savedTabRows.get(id);
      const active = activeNormal.length > 0 ? activeTab?.id === current.id : saved?.active === true;
      rows.push(tabToRow(current, { id, order, active, now: Date.now() }));
      order += 1;
    }
    return rows;
  }

  _syncTabs() {
    const run = async () => {
      const desired = this._persistedRows();
      const changes = tabChanges([...this._savedTabRows.values()], desired);
      for (const id of changes.removed) {
        try {
          await tab.remove(id);
          this._savedTabRows.delete(id);
        } catch {}
      }
      for (const row of changes.added) {
        try {
          const { id, ...fields } = row;
          await tab.add({ id, ...fields });
          this._savedTabRows.set(id, rowSnapshot(row));
        } catch {}
      }
      for (const row of changes.edited) {
        try {
          const { id, ...fields } = row;
          await tab.edit(id, fields);
          this._savedTabRows.set(id, rowSnapshot(row));
        } catch {}
      }
    };
    this._tabWrites = this._tabWrites.then(run, run);
  }

  _writeTabsNow() {
    if (this._tabSaveTimer !== null) {
      clearTimeout(this._tabSaveTimer);
      this._tabSaveTimer = null;
    }
    this._syncTabs();
  }

  _scheduleTabsSave() {
    if (this._tabSaveTimer !== null) clearTimeout(this._tabSaveTimer);
    this._tabSaveTimer = setTimeout(() => {
      this._tabSaveTimer = null;
      this._syncTabs();
    }, 1000);
  }

  _scheduleBlockedMidnight() {
    this._blockedMidnightTimer = setTimeout(() => {
      this._blockedMidnightTimer = null;
      if (this._rollBlockedDay()) this._scheduleBlockedSave();
      this._scheduleBlockedMidnight();
    }, untilMidnight(Date.now()));
  }

  _rollBlockedDay() {
    const today = localDay(Date.now());
    if (today === this._blockedDay) return false;
    this._blockedDay = today;
    this.blockedToday.value = 0;
    return true;
  }

  _countBlocked() {
    this._rollBlockedDay();
    this.blockedToday.value += 1;
    this._scheduleBlockedSave();
  }

  _scheduleBlockedSave() {
    if (this._blockedSaveTimer !== null) return;
    this._blockedSaveTimer = setTimeout(() => {
      this._blockedSaveTimer = null;
      this._saveBlockedToday();
    }, 1000);
  }

  _saveBlockedToday() {
    if (this._blockedDay === localDay(Date.now())) storeBlocked(this._blockedDay, this.blockedToday.value);
  }


  /**
   * A key the page heard (carlos-root): the browser's shortcut for it, if it has one.
   * @param {{ key: string, ctrlKey: boolean, shiftKey: boolean, altKey: boolean, metaKey: boolean }} keys
   * @returns {boolean} whether it was one
   */
  shortcut(keys) {
    const action = shortcutFor(keys);
    if (action.length === 0) return false;
    this.perform(action);
    return true;
  }

  /** @returns {() => void} */
  _listen() {
    const on = backend().on;
    const stops = [
      on("siteNotification", (event) => {
        this._noteSiteNotification(event);
        for (const fn of [...this._notificationListeners]) fn(event);
      }),
      on("open", (value) => {
        if (typeof value === "string" && value.length > 0) this.openUrl(value);
      }),
      on("download", (value) => this._receiveDownload(value)),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }

  /** @returns {Promise<void>} */
  async _loadBlocklist() {
    try {
      const utf8 = new TextEncoder();
      /** @type {string[]} */
      const pieces = [];
      let from = 0;
      for (;;) {
        const piece = await backend().call.blocklist(from);
        if (typeof piece !== "string" || piece.length === 0) break;
        pieces.push(piece);
        from += utf8.encode(piece).length;
      }
      this._blockedHosts = parseBlocklist(pieces.join(""));
    } catch {
      this._blockedHosts = new Set();
    }
  }

  /** @returns {Promise<void>} */
  async _loadFilters() {
    try {
      const utf8 = new TextEncoder();
      /** @type {string[]} */
      const pieces = [];
      let from = 0;
      for (;;) {
        const piece = await backend().call.filters(from);
        if (typeof piece !== "string" || piece.length === 0) break;
        pieces.push(piece);
        from += utf8.encode(piece).length;
      }
      // The Privacy switch went off while the list was read: it stays off.
      if (!this._blocking) return;
      this._filters = parseFilters(pieces.join(""));
      try {
        await backend().call.setPageScripts(compileScriptlets(this._filters));
      } catch {
        // A backend without the method (the demo) still gets the network/cosmetic rules.
      }
    } catch {
      this._filters = emptyFilters();
    }
  }

  /** @param {unknown} value */
  _receiveDownload(value) {
    const event = /** @type {Record<string, unknown> | null} */ (value);
    if (event === null || typeof event !== "object") return;
    const id = typeof event.id === "string" ? event.id : "";
    if (id.length === 0) return;
    const item = {
      id,
      url: typeof event.url === "string" ? event.url : "",
      file: typeof event.file === "string" ? event.file : "",
      state: typeof event.state === "string" ? event.state : "started",
      received: typeof event.received === "number" ? event.received : 0,
      total: typeof event.total === "number" ? event.total : 0,
    };
    this.downloads.value = [...this.downloads.value.filter((entry) => entry.id !== id), item];
  }

  /** @param {string} level @param {string} text */
  log(level, text) {
    void Promise.resolve(backend().log(level, "browser: " + text)).catch(() => {});
  }

  /**
   * Set a tab's frame origin's web permission for the broker.
   * @param {string} origin
   * @param {string} permission
   * @param {string} setting
   * @returns {Promise<void>}
   */
  framePermission(origin, permission, setting) {
    return backend().call.framePermission(origin, /** @type {"location" | "clipboard-read" | "notifications"} */ (permission), /** @type {"granted" | "denied"} */ (setting));
  }

  /**
   * Tell the backend a frame started or stopped using location, so the GPS runs only while one does.
   * @param {boolean} on
   * @returns {Promise<void>}
   */
  locationInUse(on) {
    return Promise.resolve(backend().call.locationInUse(on)).catch((error) => this.log("warn", "could not tell the backend about location: " + String(error))).then(() => undefined);
  }

  /** Forget what a tab allowed only this time on an origin it has left. @param {string} origin */
  forgetSite(origin) {
    if (origin.length > 0) permissions.forgetOnce("site:" + origin);
  }

  /** Open the current tab's site information sheet, leaving the More sheet. */
  openSiteInfo() {
    this.moreOpen.value = false;
    this.siteOpen.value = true;
  }

  closeSite() {
    this.siteOpen.value = false;
  }

  /** Open the active tab's Share sheet, leaving the More sheet. */
  openShare() {
    this.moreOpen.value = false;
    this.pdfNotice.value = null;
    this.sharing.value = null;
    this.shareOpen.value = true;
  }

  closeShare() {
    this.shareOpen.value = false;
    this.pdfNotice.value = null;
    this.sharing.value = null;
  }

  closeHeldLink() {
    this.heldLink.value = null;
  }

  /**
   * Open a held link in a new tab next to the one it came from, in the background or in private;
   * a link held in a private tab stays in its private session.
   * @param {"new-tab" | "background" | "private"} where
   */
  openHeldLink(where) {
    const held = this.heldLink.peek();
    if (held === null) return;
    this.closeHeldLink();
    const from = this.get(held.tabId);
    const isPrivate = where === "private" || from?.private === true;
    this.createTab(held.url, false, isPrivate, { opener: held.tabId, background: where === "background", after: held.tabId });
  }

  /** Share the held link, leaving its sheet. */
  shareHeldLink() {
    const held = this.heldLink.peek();
    if (held === null) return;
    this.closeHeldLink();
    this.openShare();
    this.sharing.value = { url: held.url, title: held.title };
  }

  /**
   * Print the active tab's page (its frame's marker) to a PDF in Documents, and note the answer in
   * Share: the file's name, or the error in plain words.
   * @param {string} tag
   * @param {string} title
   * @returns {Promise<void>}
   */
  async printPage(tag, title) {
    this.pdfNotice.value = null;
    try {
      const path = await backend().call.printPage(tag, title);
      const text = typeof path === "string" ? path : "";
      const name = text.slice(Math.max(text.lastIndexOf("/"), text.lastIndexOf("\\")) + 1);
      this.pdfNotice.value = { kind: "saved", name: name.length > 0 ? name : text };
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error ?? "");
      const text = raw.includes("no frame has that tag")
        ? t("browserShare.pdfNoFrame")
        : t("browserShare.pdfError", { reason: raw.length > 0 ? raw : t("browserShare.pdfUnknown") });
      this.pdfNotice.value = { kind: "error", text };
    }
  }

  /** Open the current tab's site permissions sheet, leaving the More and site sheets. */
  openSitePermissions() {
    this.moreOpen.value = false;
    this.siteOpen.value = false;
    this.sitePermissionsUrl.value = "";
    this.sitePermissionsOpen.value = true;
  }

  /**
   * Open a Browser site's permissions sheet for an origin from elsewhere (Settings › Location).
   * @param {string} origin
   */
  openSitePermissionsFor(origin) {
    this.moreOpen.value = false;
    this.siteOpen.value = false;
    this.sitePermissionsUrl.value = origin;
    this.sitePermissionsOpen.value = true;
    windows.open("browser");
  }

  closeSitePermissions() {
    this.sitePermissionsOpen.value = false;
    this.sitePermissionsUrl.value = "";
  }

  /**
   * Forget what a Browser site was allowed and refused: every kept permission goes back to asking,
   * and the origin's row leaves the settings when nothing is left.
   * @param {string} origin
   * @returns {Promise<void>}
   */
  async forgetSitePermissions(origin) {
    if (origin.length === 0) return;
    const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
    const kept = all[origin];
    if (kept === undefined) return;
    for (const permission of [...new Set([...kept.granted, ...kept.refused])])
      await permissions.set("site:" + origin, permission, "ask");
    const next = { ...all };
    delete next[origin];
    await preferences.save({ sitePermissions: next });
  }

  /**
   * Whether a request is blocked by the hosts list or the filter list.
   * @param {string} host
   * @param {string} [url]
   * @param {string} [type]
   * @param {string} [pageHost]
   * @returns {boolean}
   */
  isBlocked(host, url, type, pageHost) {
    if (!this._blocking) return false;
    if (host.length > 0 && isBlockedHost(host, this._blockedHosts)) return true;
    if (typeof url === "string" && url.length > 0) return networkBlocked(this._filters, url, type ?? "", pageHost ?? "");
    return false;
  }

  /**
   * The filter rules a frame's cosmetic layer reads; empty while blocking is off.
   * @returns {import("../lib/filters.js").Filters}
   */
  frameFilters() {
    return this._blocking ? this._filters : emptyFilters();
  }

  /**
   * The cosmetic rules' content scripts for a frame.
   * @returns {unknown[]}
   */
  cosmeticScripts() {
    if (!this._blocking) return [];
    return cosmeticScripts(this._filters);
  }

  /** @param {string} id @param {string} host */
  blockRequest(id, host) {
    this._countBlocked();
    const tab = this.get(id);
    if (tab === null) return;
    const blocked = tab.blocked + 1;
    this._update(id, { blocked });
    if (blocked === 1) this.log("info", "blocked on " + hostForTab(tab.url) + ": " + host);
  }

  /** @param {string} id @returns {SiteState} */
  _siteState(id) {
    return this._siteStates.get(id) ?? { unread: 0, title: "", text: "", at: 0 };
  }

  /** @param {string} id @param {SiteState} state */
  _applySite(id, state) {
    this._siteStates.set(id, state);
    hub.setSite(id, { ...state });
  }

  /** @param {SiteNotificationEvent} value */
  _noteSiteNotification(value) {
    if (typeof value !== "object" || value === null || (value.app ?? "").length > 0) return;
    const site = siteForHost(hostOf(value.origin), apps.installed.value);
    if (site === null) return;
    const title = typeof value.title === "string" ? value.title : "";
    const text = typeof value.body === "string" ? value.body : "";
    const before = this._siteState(site.id);
    // The tile's line only: the notification itself is shown by site-notifications, through the broker.
    this._applySite(site.id, { unread: before.unread, title: title.trim(), text, at: Date.now() });
  }

  /** @param {string} url @param {string} title */
  _noteSiteTitle(url, title) {
    const site = siteForHost(hostOf(url), apps.installed.value);
    if (site === null) return;
    const before = this._siteState(site.id);
    const unread = parseUnread(title);
    this._applySite(site.id, unread === 0 ? { unread: 0, title: "", text: "", at: 0 } : { ...before, unread });
  }

  /** @param {SiteNotificationEvent} value */
  siteNotification(value) {
    this._noteSiteNotification(value);
  }

  /** @param {string} url @param {string} title */
  siteTitle(url, title) {
    this._noteSiteTitle(url, title);
  }

  /**
   * The page's own title and icon, read from its frame.
   * @param {string} id
   * @param {string} title
   * @param {string} icon
   */
  setMeta(id, title, icon) {
    const tab = this.get(id);
    if (tab === null) return;
    const raw = typeof title === "string" ? title.trim() : "";
    const host = hostOf(tab.url).replace(/^www\./, "");
    const label = raw.length > 0 ? raw : host.length > 0 ? host : t("browser.newTab");
    const iconUrl = resolveIcon(icon, tab.url);
    if (tab.title === label && tab.pageTitle === raw && tab.iconUrl === iconUrl) return;
    const changed = raw !== tab.pageTitle;
    this._update(id, { title: label, pageTitle: raw, iconUrl });
    this._scheduleTabsSave();
    if (changed) {
      this._emitTitle({ url: tab.url, title: raw });
      this._noteSiteTitle(tab.url, raw);
      void library.titled(tab.url, raw);
    }
  }

  /** @returns {BrowserTab | null} */
  activeTab() {
    return this.tabs.value.find((tab) => tab.id === this.activeId.value) ?? null;
  }

  /** @param {string} id @returns {BrowserTab | null} */
  get(id) {
    return this.tabs.value.find((tab) => tab.id === id) ?? null;
  }

  /**
   * What an address field would open, searching on the engine the person chose.
   * @param {string} input
   * @returns {string}
   */
  _resolve(input) {
    return resolveAddress(String(input), preferences.saved.peek()?.searchEngine ?? "duckduckgo");
  }

  /**
   * @param {string} id
   * @param {Partial<BrowserTab>} changes
   */
  _update(id, changes) {
    this.tabs.value = this.tabs.value.map((tab) => (tab.id === id ? { ...tab, ...changes } : tab));
  }

  /**
   * Whatever was typed in an address field: a URL, a host or words to search the web for.
   * Opens it in the active tab when that tab is still blank, else in a new one.
   * @param {string} text
   * @returns {void}
   */
  openUrl(text) {
    const value = this._resolve(text);
    if (value.length === 0) return;
    windows.open("browser");
    this.openTab(value);
  }

  /**
   * @param {string} input
   * @returns {BrowserTab}
   */
  openTab(input) {
    const value = this._resolve(input);
    const current = this.activeTab();
    if (value.length === 0) return this.createTab("");
    if (current !== null && current.url.length === 0) {
      this.navigateTo(current.id, value);
      return this.get(current.id) ?? current;
    }
    return this.createTab(value);
  }

  /**
   * A site opened from its Start tile: the tab already showing its host comes forward. With no
   * address, open the active tab's site information sheet.
   * @param {string} [input]
   * @returns {BrowserTab | null}
   */
  openSite(input) {
    if (input === undefined) {
      this.openSiteInfo();
      return null;
    }
    const value = this._resolve(input);
    if (value.length === 0) return null;
    const host = hostOf(value).replace(/^www\./, "");
    if (host.length > 0) {
      const found = this.tabs.value.find((tab) => hostOf(tab.url).replace(/^www\./, "") === host);
      if (found !== undefined) {
        windows.open("browser");
        this.activeId.value = found.id;
        this._writeTabsNow();
        return found;
      }
    }
    windows.open("browser");
    return this.openTab(value);
  }

  /** @returns {string} */
  _token() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    return "tab-" + String(++this._next) + "-" + String(Date.now());
  }

  /**
   * @param {string} url
   * @param {boolean} [attachable] a frame a new window attaches to: it starts without a document.
   * @param {boolean} [isPrivate] a tab of a private session, with its own in-memory frame partition.
   * @param {{ opener?: string, background?: boolean, after?: string }} [options] the tab it came from, whether it opens behind the active one, and where it sits.
   * @returns {BrowserTab}
   */
  createTab(url = "", attachable = false, isPrivate = false, options = {}) {
    const resolved = url.length > 0 ? this._resolve(url) : "";
    const tab = {
      id: "tab-" + String(++this._next),
      url: resolved,
      title: resolved.length > 0 ? hostForTab(resolved) : t("browser.newTab"),
      pageTitle: "",
      loading: resolved.length > 0 && !attachable,
      blocked: 0,
      history: /** @type {string[]} */ ([]),
      historyAt: -1,
      iconUrl: "",
      zoom: 1,
      token: this._token(),
      attachable,
      attached: false,
      partition: isPrivate ? privatePartition(this._privateSession) : WEB_PARTITION,
      ...(isPrivate ? { private: true } : {}),
      ...(options.opener !== undefined ? { opener: options.opener } : {}),
    };
    const after = options.after === undefined ? -1 : this.tabs.value.findIndex((entry) => entry.id === options.after);
    if (after >= 0) {
      const next = [...this.tabs.value];
      next.splice(after + 1, 0, tab);
      this.tabs.value = next;
    } else {
      this.tabs.value = [...this.tabs.value, tab];
    }
    if (options.background !== true) this.activeId.value = tab.id;
    if (!isPrivate) {
      this._tabRowIds.set(tab.id, this._rowId());
      this._writeTabsNow();
    }
    return tab;
  }

  /** @returns {BrowserTab} an empty tab whose frame a page's new window attaches to */
  createAttachedTab() {
    return this.createTab("", true);
  }

  /** @param {string} id @param {string} url */
  adoptWindow(id, url) {
    const tab = this.get(id);
    if (tab === null) return;
    const value = this._resolve(url);
    if (value.length === 0) return;
    this._update(id, { url: value, title: hostForTab(value), pageTitle: "", iconUrl: "", attached: true, loading: true });
    this._writeTabsNow();
  }

  /** @param {string} id */
  activate(id) {
    if (this.get(id) === null) return;
    if (this.activeId.value !== id) this.closeHeldLink();
    if (this._pullTab.length > 0 && this._pullTab !== id) this._pullDone(this._pullTab);
    this.addressFocused.value = false;
    this.activeId.value = id;
    this._writeTabsNow();
  }

  /** @param {string} id */
  closeTab(id) {
    const index = this.tabs.value.findIndex((tab) => tab.id === id);
    if (index < 0) return;
    const closing = this.tabs.value[index];
    if (this.heldLink.peek()?.tabId === id) this.closeHeldLink();
    if (this._pullTab === id) this._pullDone(id);
    const rest = this.tabs.value.filter((tab) => tab.id !== id);
    if (closing?.private === true && !rest.some((tab) => tab.private === true)) this._privateSession += 1;
    this.tabs.value = rest;
    this._tabRowIds.delete(id);
    if (rest.length === 0) {
      this.createTab("");
      return;
    }
    if (this.activeId.value === id) this.activeId.value = rest[Math.min(index, rest.length - 1)].id;
    this._writeTabsNow();
  }

  /**
   * Move a tab to a position in the strip, and keep the new order.
   * @param {string} id
   * @param {number} toIndex
   */
  moveTab(id, toIndex) {
    const from = this.tabs.value.findIndex((tab) => tab.id === id);
    if (from < 0) return;
    const to = Math.max(0, Math.min(this.tabs.value.length - 1, Math.trunc(toIndex)));
    if (to === from) return;
    const next = [...this.tabs.value];
    const [moved] = next.splice(from, 1);
    if (moved === undefined) return;
    next.splice(to, 0, moved);
    this.tabs.value = next;
    this._writeTabsNow();
  }

  newTab() {
    this.createTab("");
    this.focusAddress();
  }

  /** @returns {BrowserTab} */
  newPrivateTab() {
    const tab = this.createTab("", false, true);
    this.focusAddress();
    return tab;
  }

  /** @param {string} id @param {string} input */
  navigateTo(id, input) {
    const next = this._resolve(input);
    if (next.length === 0) return;
    this._update(id, { url: next, title: hostForTab(next), pageTitle: "", loading: true, iconUrl: "" });
    this._writeTabsNow();
  }

  /** @param {string} input */
  navigate(input) {
    const tab = this.activeTab();
    if (tab !== null) this.navigateTo(tab.id, input);
  }

  focusAddress() {
    const tab = this.activeTab();
    this.addressText.value = tab === null ? "" : tab.url;
    this.addressFocused.value = true;
  }

  blurAddress() {
    this.addressFocused.value = false;
  }

  submitAddress() {
    const text = this.addressText.value;
    this.addressFocused.value = false;
    const tab = this.activeTab();
    if (tab === null) {
      this.createTab(text);
      return;
    }
    this.navigateTo(tab.id, text);
  }

  /** @param {BrowserTab | null} tab @param {"back" | "forward"} direction */
  canGo(tab, direction) {
    if (tab === null) return false;
    return direction === "back" ? tab.historyAt > 0 : tab.historyAt < tab.history.length - 1;
  }

  canGoBack() {
    return this.canGo(this.activeTab(), "back");
  }

  canGoForward() {
    return this.canGo(this.activeTab(), "forward");
  }

  /**
   * Back in the active tab: its frame's own history first (which holds a site's in-page moves),
   * then the loads the tab remembers. Answers whether it went.
   * @returns {Promise<boolean>}
   */
  async goBack() {
    return this._go("back");
  }

  /**
   * @param {"back" | "forward"} direction
   * @returns {Promise<boolean>}
   */
  async _go(direction) {
    const tab = this.activeTab();
    if (tab === null) return false;
    if (this._navRunner !== null && (await this._navRunner(tab.id, direction))) return true;
    if (!this.canGo(this.activeTab(), direction)) return false;
    if (direction === "back") this._loadBack();
    else this._loadForward();
    return true;
  }

  _loadBack() {
    const tab = this.activeTab();
    if (tab === null || tab.historyAt <= 0) return;
    const target = tab.history[tab.historyAt - 1];
    this._update(tab.id, { url: target, title: hostForTab(target), pageTitle: "", loading: true, historyAt: tab.historyAt - 1 });
    this._writeTabsNow();
  }

  /** @returns {Promise<boolean>} */
  async goForward() {
    return this._go("forward");
  }

  _loadForward() {
    const tab = this.activeTab();
    if (tab === null || tab.historyAt >= tab.history.length - 1) return;
    const target = tab.history[tab.historyAt + 1];
    this._update(tab.id, { url: target, title: hostForTab(target), pageTitle: "", loading: true, historyAt: tab.historyAt + 1 });
    this._writeTabsNow();
  }

  reload() {
    const tab = this.activeTab();
    if (tab === null) return;
    if (tab.loading) {
      this._update(tab.id, { loading: false });
      return;
    }
    if (tab.url.length === 0) return;
    this.reloadTick.value += 1;
  }

  /** @param {"tabs" | "private" | "downloads"} view */
  setTabsView(view) {
    this.tabsView.value = view;
  }

  /**
   * Opens the library page on one of its pivots.
   * @param {"history" | "bookmarks" | "readLater"} [view]
   */
  openLibrary(view = "history") {
    this.moreOpen.value = false;
    this.showTabs.value = false;
    this.libraryView.value = view;
    this.libraryOpen.value = true;
  }

  closeLibrary() {
    this.libraryOpen.value = false;
  }

  toggleTabs() {
    this.showTabs.value = !this.showTabs.value;
  }

  /**
   * A tab whose site refuses to be framed in a plain browser tab, shown as the page that opens it in
   * a new tab: it has finished loading, and the journal says so once.
   * @param {string} id
   */
  shownOutside(id) {
    const tab = this.get(id);
    if (tab === null || !tab.loading) return;
    this.log("info", "tab outside " + hostForTab(tab.url));
    this._update(id, { loading: false, title: hostForTab(tab.url) });
    this._scheduleTabsSave();
    this._pullDone(id);
  }

  /** @param {string} id */
  started(id) {
    const tab = this.get(id);
    if (tab === null) return;
    if (tab.blocked > 0) this.log("info", "blocked " + String(tab.blocked) + " on " + (tab.url.length > 0 ? hostForTab(tab.url) : "a page"));
    this._update(id, { loading: true, blocked: 0 });
    this.setPageError(id, null);
    this.setReadable(id, false);
    if (this.activeId.peek() === id) this.closeFind();
  }

  /**
   * Show a tab's error page in place of its frame, or take it away (null).
   * @param {string} id
   * @param {{ kind: string, reason: string, host: string } | null} error
   */
  setPageError(id, error) {
    const current = this.pageErrors.peek();
    if (error === null && !current.has(id)) return;
    const next = new Map(current);
    if (error === null) next.delete(id);
    else next.set(id, error);
    this.pageErrors.value = next;
  }

  /** Whether a tab's page reads as an article. @param {string} id @param {boolean} readable */
  setReadable(id, readable) {
    const current = this.readerTabs.peek();
    if (current.has(id) === readable) return;
    const next = new Set(current);
    if (readable) next.add(id);
    else next.delete(id);
    this.readerTabs.value = next;
  }

  /** Open find in page. */
  openFind() {
    this.moreOpen.value = false;
    this.findOpen.value = true;
  }

  /** Close find in page; the view clears the page's highlights. */
  closeFind() {
    this.findOpen.value = false;
    this.findQuery.value = "";
    this.findResult.value = { count: 0, active: -1 };
  }

  /** Close Reader, stopping Listen. */
  closeReader() {
    this.stopListening();
    this.reader.value = null;
  }

  /** Read Reader's article aloud in Carlos's voice, a paragraph at a time, until it ends or stops. */
  async listen() {
    const reading = this.reader.peek();
    if (reading === null) return;
    this.readerSpeaking.value = true;
    const call = /** @type {{ say: (text: string) => Promise<unknown> }} */ (/** @type {unknown} */ (backend().call));
    for (const paragraph of paragraphsOf(reading.article.textContent)) {
      if (!this.readerSpeaking.peek() || this.reader.peek() !== reading) return;
      try {
        await call.say(paragraph);
      } catch {
        break;
      }
    }
    if (this.reader.peek() === reading) this.readerSpeaking.value = false;
  }

  /** Stop reading aloud. */
  stopListening() {
    if (!this.readerSpeaking.peek()) return;
    this.readerSpeaking.value = false;
    const call = /** @type {{ sayStop: () => Promise<unknown> }} */ (/** @type {unknown} */ (backend().call));
    void Promise.resolve().then(() => call.sayStop()).catch(() => undefined);
  }

  /** @param {string} id @param {string} href where the tab's frame says it is ("" when it cannot) */
  loaded(id, href) {
    const tab = this.get(id);
    if (tab === null) return;
    const url = href.length > 0 && href !== "about:blank" ? href : tab.url;
    if (url.length === 0) {
      this._update(id, { loading: false });
      this._pullDone(id);
      return;
    }
    const history = [...tab.history];
    let at = tab.historyAt;
    const unchanged = at >= 0 && history[at] === url;
    if (!unchanged && at > 0 && history[at - 1] === url) at -= 1;
    else if (!unchanged && history[at + 1] === url) at += 1;
    else if (!unchanged) {
      const trail = history.slice(0, at + 1);
      trail.push(url);
      history.length = 0;
      history.push(...trail);
      at = history.length - 1;
    }
    this._update(id, { url, title: hostForTab(url), loading: false, history, historyAt: at });
    this._scheduleTabsSave();
    if (tab.private !== true) void library.recordVisit(tab, url);
    this._pullDone(id);
    this.log("info", "tab loaded " + hostForTab(url));
  }

  /**
   * What a website sees of this browser, logged once at the first page that loads (the journal's
   * "web identity": navigator.webdriver, the brands and the user agent).
   * @param {(code: string) => unknown} run runs code in the page's frame and answers its result
   */
  reportIdentity(run) {
    if (this._identityReported) return;
    this._identityReported = true;
    const probe = "JSON.stringify({ webdriver: navigator.webdriver, brands: navigator.userAgentData && navigator.userAgentData.brands, ua: navigator.userAgent })";
    Promise.resolve()
      .then(() => run(probe))
      .then(
        (value) => this.log("info", "web identity " + String(Array.isArray(value) ? value[0] : value)),
        (error) => this.log("warn", "web identity unknown: " + String(error)),
      );
  }

  /** @param {string} id @param {Event} [event] */
  failed(id, event) {
    const tab = this.get(id);
    if (tab === null) return;
    const detail = /** @type {{ url?: unknown, reason?: unknown } | undefined} */ (event);
    const url = typeof detail?.url === "string" && detail.url.length > 0 ? detail.url : tab.url;
    const reason = typeof detail?.reason === "string" && detail.reason.length > 0 ? " " + detail.reason : "";
    this.log("info", "tab failed " + hostForTab(url) + reason);
    const kind = errorKind(typeof detail?.reason === "string" ? detail.reason : "");
    if (kind !== null) this.setPageError(id, { kind, reason: typeof detail?.reason === "string" ? detail.reason : "", host: hostForTab(url) });
    this._update(id, { loading: false });
    this._pullDone(id);
  }

  /** @param {string} id */
  iconFailed(id) {
    if (this.get(id) === null) return;
    this._update(id, { iconUrl: "" });
    this._scheduleTabsSave();
  }

  /** @param {string} id @param {number} value */
  setZoomFor(id, value) {
    if (this.get(id) === null) return;
    this._update(id, { zoom: clampZoom(value) });
    this._writeTabsNow();
  }

  /** @param {number} delta */
  zoomBy(delta) {
    const tab = this.activeTab();
    if (tab !== null) this.setZoomFor(tab.id, tab.zoom + delta);
  }

  resetZoom() {
    const tab = this.activeTab();
    if (tab !== null) this.setZoomFor(tab.id, 1);
  }

  /**
   * What a page said of its field, told to the keyboard in the order it was said: two imports begun
   * one after the other do not always answer in that order, and a field's text means nothing before
   * the field itself.
   * @param {(keyboard: typeof import("./keyboard.js").default) => void} tell
   * @returns {Promise<void>}
   */
  _tellKeyboard(tell) {
    const told = this._told.then(async () => tell((await import("./keyboard.js")).default));
    this._told = told.catch(() => undefined);
    return told;
  }

  /**
   * A field in a tab's page took or lost focus: the keyboard follows, its keys going to the tab's
   * field and the tab's frame given its focus back before each one.
   * @param {string} id
   * @param {boolean} editing
   * @param {import("../lib/keyboard.js").FieldAttrs | null} field the field's attributes, when one took the focus
   * @param {string} origin the frame's real origin
   * @param {import("../lib/passwords.js").LoginRole} role the field's login role
   * @param {import("../lib/field-text.js").FieldText | null} text the field's text, when the script read it
   */
  async _pageEdit(id, editing, field, origin, role, text) {
    const target = this._targetOf?.(id) ?? null;
    if (target === null) return;
    await this._tellKeyboard((keyboard) => keyboard.frameField(editing, target, field, text));
    const { default: passwords } = await import("./passwords.js");
    void passwords.field(editing, origin, role, { fill: async (login, options) => (this._fillRunner === null ? null : this._fillRunner(id, login, options)) });
  }

  /**
   * How the keyboard reaches a tab's frame, from the view that holds it; null when it goes.
   * @param {((id: string) => import("./keyboard.js").KeyTarget | null) | null} targetOf
   */
  useTargets(targetOf) {
    this._targetOf = targetOf;
  }

  /**
   * How Back and Forward reach a tab's frame, from the view that holds them; null when it goes.
   * @param {((id: string, direction: "back" | "forward") => Promise<boolean>) | null} runner
   */
  useNavRunner(runner) {
    this._navRunner = runner;
  }

  /**
   * How a login reaches a tab's frames (a password fill), from the view that holds them; null when
   * it goes.
   * @param {((id: string, login: { origin: string, username: string, password: string }, options: { mode: "login" | "strong", fromUsername?: boolean }) => Promise<{ filled: boolean, username: string } | null>) | null} runner
   */
  useFillRunner(runner) {
    this._fillRunner = runner;
  }

  /**
   * A line a frame's content script logged, when it carries this tab's token.
   * @param {string} id
   * @param {string} message
   */
  frameMessage(id, message) {
    const tab = this.get(id);
    if (tab === null || typeof message !== "string" || !message.startsWith(tab.token)) return;
    let data;
    try {
      data = JSON.parse(message.slice(tab.token.length));
    } catch {
      return;
    }
    if (typeof data !== "object" || data === null || Array.isArray(data)) return;
    const value = /** @type {Record<string, unknown>} */ (data);
    const pull = pullLine(tab.token, message);
    if (pull !== null) {
      this._onPull(id, pull);
      return;
    }
    const held = heldLink(tab.token, message);
    if (held !== null) {
      if (system.mode.value !== "phone" || id !== this.activeId.value) return;
      this.heldLink.value = { url: held.url, title: held.title, tabId: id };
      void import("./device.js").then(({ default: device }) => typeof device.vibrate === "function" ? device.vibrate("tap") : false).catch(() => false);
      return;
    }
    const sent = sentLogin(tab.token, message);
    if (sent !== null) {
      void import("./passwords.js").then(({ default: passwords }) => passwords.sentLogin(sent.origin, sent.login));
      return;
    }
    if (typeof value.edit === "boolean") {
      const field = typeof value.field === "object" && value.field !== null ? /** @type {import("../lib/keyboard.js").FieldAttrs} */ (value.field) : null;
      const origin = typeof value.origin === "string" ? value.origin : "";
      const roles = ["password", "new-password", "username"];
      const role = typeof value.role === "string" && roles.includes(value.role) ? /** @type {import("../lib/passwords.js").LoginRole} */ (value.role) : "";
      const text = fieldTextOf(value.text);
      void this._pageEdit(id, value.edit, field, origin, role, text);
      return;
    }
    const typed = fieldText(tab.token, message);
    if (typed !== null) {
      void this._tellKeyboard((keyboard) => keyboard.frameText(typed.text));
      return;
    }
    if (value.key === "Power") {
      void import("./power.js").then(({ default: power }) => power.powerKey());
      return;
    }
    const action = shortcutFor({
      key: typeof value.key === "string" ? value.key : "",
      ctrlKey: value.ctrlKey === true,
      shiftKey: value.shiftKey === true,
      altKey: value.altKey === true,
      metaKey: value.metaKey === true,
    });
    if (action.length > 0) this.perform(action);
  }

  /**
   * @param {string} id
   * @param {import("../lib/pull.js").PullAction} action
   */
  _onPull(id, action) {
    if (system.mode.value !== "phone" || id !== this.activeId.value) return;
    if (action.type === "pull") {
      this.pull.value = pullBand(action.distance, system.reducedMotion.value);
      return;
    }
    const ready = this.pull.value >= PULL_THRESHOLD;
    this.pull.value = 0;
    if (action.type === "cancel") return;
    const tab = this.get(id);
    if (!ready || tab === null || tab.loading || tab.url.length === 0 || this.pullRefreshing.value) return;
    this.pullRefreshing.value = true;
    this._pullTab = id;
    void import("./device.js").then(({ default: device }) => typeof device.vibrate === "function" ? device.vibrate("tap") : false).catch(() => false);
    this.reload();
  }

  /** @param {string} id */
  _pullDone(id) {
    if (this._pullTab !== id) return;
    this._pullTab = "";
    this.pullRefreshing.value = false;
    this.pull.value = 0;
  }

  /** @param {string} action */
  perform(action) {
    if (action.startsWith("tab-")) {
      const number = Number(action.slice(4));
      const tab = this.tabs.value[number - 1];
      if (number >= 1 && number <= 8 && tab !== undefined) this.activate(tab.id);
      return;
    }
    if (action === "last-tab") {
      const last = this.tabs.value[this.tabs.value.length - 1];
      if (last !== undefined) this.activate(last.id);
    } else if (action === "next-tab") this._step(1);
    else if (action === "previous-tab") this._step(-1);
    else if (action === "address") this.focusAddress();
    else if (action === "new-tab") this.newTab();
    else if (action === "new-private-tab") this.newPrivateTab();
    else if (action === "close-tab") {
      const tab = this.activeTab();
      if (tab !== null) this.closeTab(tab.id);
    } else if (action === "reload") this.reload();
    else if (action === "back") void this.goBack();
    else if (action === "forward") void this.goForward();
    else if (action === "zoom-in") this.zoomBy(0.1);
    else if (action === "zoom-out") this.zoomBy(-0.1);
    else if (action === "zoom-reset") this.resetZoom();
    else if (action === "find") this.openFind();
  }

  /** @param {number} delta */
  _step(delta) {
    const tabs = this.tabs.value;
    if (tabs.length < 2) return;
    const at = tabs.findIndex((tab) => tab.id === this.activeId.value);
    const next = tabs[(at + delta + tabs.length) % tabs.length];
    if (next !== undefined) this.activate(next.id);
  }

  async openDownloadsFolder() {
    const places = await backend().call.places();
    const place = places.find((entry) => entry.id === "downloads");
    void apps.open("files", "/folder/" + encodeURIComponent(place?.path ?? "Downloads"));
  }

  /** @param {SiteTitle} value */
  _emitTitle(value) {
    for (const fn of [...this._titleListeners]) fn(value);
  }

  /** @param {(event: SiteNotificationEvent) => void} fn @returns {() => void} */
  onSiteNotification(fn) {
    this._notificationListeners.add(fn);
    return () => {
      this._notificationListeners.delete(fn);
    };
  }

  /** @param {(value: SiteTitle) => void} fn @returns {() => void} */
  onSiteTitle(fn) {
    this._titleListeners.add(fn);
    return () => {
      this._titleListeners.delete(fn);
    };
  }

  /** @returns {boolean} */
  back() {
    if (this.heldLink.value !== null) {
      this.closeHeldLink();
      return true;
    }
    if (this.sitePermissionsOpen.value) {
      this.closeSitePermissions();
      return true;
    }
    if (this.siteOpen.value) {
      this.closeSite();
      return true;
    }
    if (this.findOpen.value) {
      this.closeFind();
      return true;
    }
    if (this.reader.value !== null) {
      this.closeReader();
      return true;
    }
    if (this.libraryOpen.value) {
      this.libraryOpen.value = false;
      return true;
    }
    if (this.shareOpen.value) {
      this.closeShare();
      return true;
    }
    if (this.moreOpen.value) {
      this.moreOpen.value = false;
      return true;
    }
    if (this.showTabs.value) {
      this.showTabs.value = false;
      return true;
    }
    const active = this.activeTab();
    if (active === null) return false;
    void this.goBack().then((went) => {
      if (went) return;
      const current = this.get(active.id);
      if (current !== null && this.activeId.peek() === current.id && current.opener !== undefined && this.get(current.opener) !== null) {
        this.closeTab(current.id);
        this.activate(current.opener);
        return;
      }
      windows.home();
    });
    return true;
  }
}

export default new Browser();
