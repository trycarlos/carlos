/**
 * @file The permission broker: the one place a request is answered (`docs/permissions.md`). It
 * builds the subject from the current record, runs `decide()`, shows the prompt when the person
 * must choose, keeps the answer, holds *only this time* in memory, writes one journal line, and
 * tracks what is in use for the status bar's sign. Requests for the same subject and permission
 * share an open prompt; other prompts queue, one on screen at a time.
 */
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { computed, effect, signal } from "@lightstart/light/signals";
import { windowId } from "../lib/installed.js";
import { SYSTEM_FEATURES, decide, journalLine, keptAfter, permissionOf } from "../lib/permissions.js";
import apps from "./apps.js";
import journal from "./journal.js";
import lock from "./lock.js";
import navigation, { LAYER } from "./navigation.js";
import preferences from "./preferences.js";
import store from "./store.js";
import windows from "./windows.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { Permission, Subject } from "../lib/permissions.js" */

/**
 * A request: the subject (an installed app's id, a Browser site's origin, or carlOS's own feature),
 * the permission, and where it came from. `front` is the caller's word for a site or a feature;
 * for an app the broker works it out.
 * @typedef {{
 *   app?: string,
 *   site?: string,
 *   system?: string,
 *   permission: string,
 *   origin?: string,
 *   appOrigin?: string,
 *   front?: boolean,
 * }} Ask
 */

/**
 * A prompt waiting for its answer: the requests that share it, its subject, the app for its icon
 * (null for a site or a feature), and carlOS's feature when there is one.
 * @typedef {{
 *   key: string,
 *   permission: string,
 *   who: string,
 *   app: Installed | null,
 *   system: string | null,
 *   waiters: Array<(allowed: boolean) => void>,
 * }} Pending
 */

/**
 * What the prompt view draws.
 * @typedef {{
 *   key: string,
 *   permission: Permission,
 *   who: string,
 *   app: Installed | null,
 *   system: string | null,
 * }} Prompt
 */

/** @typedef {{ key: string, who: string, permission: string }} InUse */

/** @typedef {{ key: string, who: string, permission: string, at: number }} Recent */

/** @typedef {{ granted: string[], refused: string[] }} Kept */

/** @typedef {{ [origin: string]: Kept }} SitePermissions */

/** @typedef {{ [feature: string]: Kept }} SystemPermissions */

/** @type {number} */
const LINGER_MS = 3000;

/** How long a use is remembered for the permissions page. */
const RECENT_MS = 24 * 60 * 60 * 1000;
/** The most uses remembered, newest first. */
const RECENT_MAX = 50;

/**
 * A site's host for the prompt, never a name the site chose; the origin itself when it does not
 * parse.
 * @param {string} origin
 * @returns {string}
 */
const hostOf = (origin) => {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
};

class Permissions extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Prompt | null>} */
  prompt = signal(/** @type {Prompt | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<InUse[]>} */
  inUse = signal(/** @type {InUse[]} */ ([]));

  /** Every use started in the last day, newest first, at most 50; what Settings reads. */
  _recent = signal(/** @type {Recent[]} */ ([]));
  /** The uses from the last 24 hours, newest first, as Settings shows them. */
  recent = computed(() => {
    const cutoff = Date.now() - RECENT_MS;
    return this._recent.value.filter((entry) => entry.at >= cutoff);
  });

  /** The permissions each subject allowed only this time, by `app:<id>` or `site:<origin>`. @type {Map<string, Set<string>>} */
  _once = new Map();
  /** The prompts waiting for the one on screen. @type {Pending[]} */
  _queue = [];
  /** @type {Pending | null} */
  _current = null;
  /** @type {Map<string, ReturnType<typeof setTimeout>>} */
  _inUseTimers = new Map();

  constructor() {
    super("permissions");
  }

  connected() {
    let open = new Set(windows.list.peek().map((win) => win.id));
    const closed = effect(() => {
      const live = new Set(windows.list.value.map((win) => win.id));
      for (const id of open) if (!live.has(id) && id.startsWith("app:")) this.forgetOnce(id);
      open = live;
    });
    this.$own(() => closed.dispose());

    let wasLocked = lock.locked.peek();
    const locked = effect(() => {
      const up = lock.locked.value;
      if (up && !wasLocked) this._dismissAll();
      wasLocked = up;
    });
    this.$own(() => locked.dispose());

    this.$own(navigation.layer({
      priority: LAYER.sheet,
      back: () => {
        if (this.prompt.peek() === null) return false;
        void this.answer("dismiss");
        return true;
      },
      home: () => {
        if (this.prompt.peek() !== null) void this.answer("dismiss");
      },
    }));

    this.$own(() => {
      for (const timer of this._inUseTimers.values()) clearTimeout(timer);
      this._inUseTimers.clear();
    });
    return null;
  }

  /**
   * Answer one request: allow, refuse or ask, from the current record and what is kept.
   * @param {Ask} ask
   * @returns {Promise<boolean>}
   */
  async request(ask) {
    const subject = this._subject(ask);
    if (subject === null) {
      const label = ask.app ?? ask.site ?? "unknown";
      journal.write("warn", journalLine(label, ask.permission, "refuse", "no such app"));
      return false;
    }
    const key = subject.kind === "app" ? "app:" + subject.id : subject.kind === "system" ? "system:" + subject.id : "site:" + subject.origin;
    const front =
      subject.kind === "app" ? windows.front.value === windowId(subject.id) : ask.front === true;
    const once = [...(this._once.get(key) ?? [])];
    let decision = decide(subject, ask.permission, {
      once,
      front,
      origin: ask.origin,
      appOrigin: ask.appOrigin,
    });
    if (decision.verdict === "ask" && lock.locked.value) decision = { verdict: "refuse", reason: "the phone is locked" };
    const label = subject.kind === "site" ? subject.origin : subject.name;
    if (decision.verdict === "allow") {
      journal.write("info", journalLine(label, ask.permission, "allow", decision.reason));
      return true;
    }
    if (decision.verdict === "refuse") {
      journal.write("warn", journalLine(label, ask.permission, "refuse", decision.reason));
      return false;
    }
    journal.write("info", journalLine(label, ask.permission, "ask", decision.reason));
    return this._enqueue({
      key,
      permission: ask.permission,
      who: subject.kind === "site" ? hostOf(subject.origin) : subject.name,
      app: subject.kind === "app" ? apps.byId(subject.id) : null,
      system: subject.kind === "system" ? subject.id : null,
    });
  }

  /**
   * What a subject has kept for a permission, without asking: a kept yes (or one allowed only this
   * time), a kept no, or nothing yet. Settings and carlOS's own features read it to wait.
   * @param {{ app?: string, site?: string, system?: string }} ask
   * @param {string} permission
   * @returns {"allow" | "refuse" | "ask"}
   */
  answerOf(ask, permission) {
    const subject = this._subject(ask);
    if (subject === null) return "ask";
    const key = subject.kind === "app" ? "app:" + subject.id : subject.kind === "system" ? "system:" + subject.id : "site:" + subject.origin;
    if (subject.refused.includes(permission)) return "refuse";
    if (subject.granted.includes(permission)) return "allow";
    if (this._once.get(key)?.has(permission) === true) return "allow";
    return "ask";
  }

  /**
   * The person's answer to the prompt on screen.
   * @param {"allow" | "once" | "refuse" | "dismiss"} choice
   * @returns {Promise<void>}
   */
  async answer(choice) {
    const entry = this._current;
    if (entry === null) return;
    this.prompt.value = null;
    let allowed = false;
    if (choice === "allow" || choice === "refuse") {
      await this._keep(entry.key, entry.permission, choice);
      allowed = choice === "allow";
    } else if (choice === "once") {
      this._addOnce(entry.key, entry.permission);
      allowed = true;
    }
    this._finish(entry, allowed);
  }

  /**
   * Change what is kept for a subject and permission (Settings): allow, refuse, or ask again.
   * @param {string} key
   * @param {string} permission
   * @param {"allow" | "refuse" | "ask"} answer
   * @returns {Promise<void>}
   */
  async set(key, permission, answer) {
    await this._keep(key, permission, answer);
    if (answer === "ask") {
      const set = this._once.get(key);
      if (set !== undefined) {
        set.delete(permission);
        if (set.size === 0) this._once.delete(key);
      }
    }
    const label = key.startsWith("app:")
      ? apps.byId(key.slice(4))?.name ?? key
      : key.startsWith("system:")
        ? t(SYSTEM_FEATURES[key.slice(7)]?.nameKey ?? "")
        : key.slice(5);
    journal.write(answer === "refuse" ? "warn" : "info", journalLine(label, permission, answer, "changed in Settings"));
  }

  /** Forget what a subject allowed only this time (a Browser tab left its origin). @param {string} key */
  forgetOnce(key) {
    this._once.delete(key);
  }

  /**
   * An app or site started using a permission: add it to `inUse`, cancelling a pending removal.
   * @param {string} key
   * @param {string} who
   * @param {string} permission
   */
  started(key, who, permission) {
    const slot = key + "\u0000" + permission;
    const timer = this._inUseTimers.get(slot);
    if (timer !== undefined) {
      clearTimeout(timer);
      this._inUseTimers.delete(slot);
    }
    if (!this.inUse.value.some((entry) => entry.key === key && entry.permission === permission))
      this.inUse.value = [...this.inUse.value, { key, who, permission }];
    this._recent.value = [
      { key, who, permission, at: Date.now() },
      ...this._recent.value,
    ].slice(0, RECENT_MAX);
  }

  /**
   * An app or site stopped using a permission: keep the sign up a little longer, then remove it.
   * @param {string} key
   * @param {string} permission
   */
  stopped(key, permission) {
    const slot = key + "\u0000" + permission;
    const timer = this._inUseTimers.get(slot);
    if (timer !== undefined) clearTimeout(timer);
    const removal = setTimeout(() => {
      this._inUseTimers.delete(slot);
      this.inUse.value = this.inUse.value.filter((entry) => !(entry.key === key && entry.permission === permission));
    }, LINGER_MS);
    this._inUseTimers.set(slot, removal);
  }

  /**
   * The permissions a subject is using now.
   * @param {string} key
   * @returns {string[]}
   */
  taken(key) {
    return this.inUse.value.filter((entry) => entry.key === key).map((entry) => entry.permission);
  }

  /**
   * The subject for `decide()`, built from the current installed record or the saved site
   * settings; null when an app is not installed.
   * @param {{ app?: string, site?: string, system?: string }} ask
   * @returns {Subject | null}
   */
  _subject(ask) {
    if (typeof ask.app === "string") {
      const record = apps.byId(ask.app);
      if (record === null) return null;
      return {
        kind: "app",
        id: record.id,
        name: record.name,
        appKind: record.kind,
        system: record.system === true,
        uses: [...record.uses],
        granted: [...record.granted],
        refused: [...record.refused],
      };
    }
    if (typeof ask.site === "string") {
      const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
      const kept = all[ask.site];
      return {
        kind: "site",
        origin: ask.site,
        granted: [...(kept?.granted ?? [])],
        refused: [...(kept?.refused ?? [])],
      };
    }
    if (typeof ask.system === "string") {
      const feature = SYSTEM_FEATURES[ask.system];
      if (feature === undefined) return null;
      const all = /** @type {SystemPermissions} */ (preferences.saved.value?.systemPermissions ?? {});
      const kept = all[feature.id];
      return {
        kind: "system",
        id: feature.id,
        name: t(feature.nameKey),
        uses: [...feature.uses],
        granted: [...(kept?.granted ?? [])],
        refused: [...(kept?.refused ?? [])],
      };
    }
    return null;
  }

  /**
   * @param {{ key: string, permission: string, who: string, app: Installed | null, system: string | null }} entry
   * @returns {Promise<boolean>}
   */
  _enqueue(entry) {
    return new Promise((resolve) => {
      const shared = this._find(entry.key, entry.permission);
      if (shared !== null) {
        shared.waiters.push(resolve);
        return;
      }
      const pending = { ...entry, waiters: [resolve] };
      if (this._current === null) this._show(pending);
      else this._queue.push(pending);
    });
  }

  /**
   * @param {string} key
   * @param {string} permission
   * @returns {Pending | null}
   */
  _find(key, permission) {
    if (this._current !== null && this._current.key === key && this._current.permission === permission) return this._current;
    return this._queue.find((entry) => entry.key === key && entry.permission === permission) ?? null;
  }

  /** @param {Pending} entry */
  _show(entry) {
    this._current = entry;
    const permission = permissionOf(entry.permission);
    this.prompt.value = permission === null ? null : { key: entry.key, permission, who: entry.who, app: entry.app, system: entry.system };
    if (permission === null) this._finish(entry, false);
  }

  /**
   * Resolve a prompt's waiters and show the next one.
   * @param {Pending} entry
   * @param {boolean} allowed
   */
  _finish(entry, allowed) {
    if (this._current === entry) {
      this._current = null;
      this.prompt.value = null;
      const next = this._queue.shift();
      if (next !== undefined) this._show(next);
    }
    for (const resolve of entry.waiters) resolve(allowed);
  }

  _dismissAll() {
    const current = this._current;
    this._current = null;
    this.prompt.value = null;
    if (current !== null) for (const resolve of current.waiters) resolve(false);
    const queued = this._queue;
    this._queue = [];
    for (const entry of queued) for (const resolve of entry.waiters) resolve(false);
  }

  /** @param {string} key @param {string} permission */
  _addOnce(key, permission) {
    const set = this._once.get(key) ?? new Set();
    set.add(permission);
    this._once.set(key, set);
  }

  /**
   * Write what is kept for a subject: the installed record for an app, the settings row for a site.
   * @param {string} key
   * @param {string} permission
   * @param {"allow" | "refuse" | "ask"} answer
   * @returns {Promise<void>}
   */
  async _keep(key, permission, answer) {
    if (key.startsWith("app:")) {
      const record = apps.byId(key.slice(4));
      if (record === null) return;
      const kept = keptAfter({ granted: record.granted, refused: record.refused }, permission, answer);
      await store.update(record.id, {
        granted: kept.granted,
        refused: kept.refused,
        start: record.start,
        // The backend takes the switch as the word on notifications (store.ts keptOf).
        notifications: permission === "notifications" ? answer === "allow" : record.notifications,
      });
      return;
    }
    if (key.startsWith("system:")) {
      const feature = key.slice(7);
      const all = /** @type {SystemPermissions} */ (preferences.saved.value?.systemPermissions ?? {});
      const kept = keptAfter({ granted: all[feature]?.granted ?? [], refused: all[feature]?.refused ?? [] }, permission, answer);
      await preferences.save({ systemPermissions: { ...all, [feature]: kept } });
      return;
    }
    const origin = key.slice(5);
    const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
    const kept = keptAfter({ granted: all[origin]?.granted ?? [], refused: all[origin]?.refused ?? [] }, permission, answer);
    await preferences.save({ sitePermissions: { ...all, [origin]: kept } });
  }
}

export default new Permissions();
