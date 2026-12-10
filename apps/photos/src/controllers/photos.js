/**
 * @file Photos: the pictures, the `photo` model followed with `liveRows`, newest first; their
 * thumbnails and full views, fetched in batches and kept by name; and the actions the viewer and
 * the grid take. `photos.scan` keeps the rows in step with Pictures; `photos.thumbs`, `photos.view`
 * and `photos.delete` are the app's other calls. A tab opened on its own has the stand-in, which
 * answers none of them, so the app stays on its empty state.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import { whenCarlos } from "@carlos/host";
import photo from "../models/photo.js";
import { batchNames, THUMB_BATCH } from "../lib/photos.js";

/** @import { PhotoEntry } from "../lib/photos.js" */
/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, ready: Promise<unknown>, can: (name: string) => boolean }} Carlos */

class Photos extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<PhotoEntry>} */
  rows = /** @type {import("@lightstart/light/model/binder").LiveRows<PhotoEntry>} */ (/** @type {unknown} */ (liveRows(this, photo, () => ({ order: [{ field: "takenAt", direction: "desc" }, { field: "name", direction: "asc" }] }))));
  /** @type {import("@lightstart/light/signals").Signal<Map<string, string>>} */
  thumbs = signal(/** @type {Map<string, string>} */ (new Map()));
  /** @type {import("@lightstart/light/signals").Signal<Map<string, string>>} */
  views = signal(/** @type {Map<string, string>} */ (new Map()));
  ready = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);

  /** @type {Carlos | null} */
  _carlos = null;
  /** @type {string[]} */
  _thumbQueue = [];
  /** @type {Set<string>} */
  _queuedThumbs = new Set();
  /** @type {Set<string>} */
  _loadingThumbs = new Set();
  /** @type {Map<string, Promise<string>>} */
  _viewPromises = new Map();
  /** @type {ReturnType<typeof setTimeout> | null} */
  _flushTimer = null;

  constructor() {
    super("photos");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    this.$own(() => {
      if (this._flushTimer !== null) clearTimeout(this._flushTimer);
      this._flushTimer = null;
    });
    return (async () => {
      const carlos = await this.host();
      if (carlos !== null)
        try {
          await carlos.ready;
        } catch {}
      await this.refresh();
      this.ready.value = true;
    })();
  }

  async refresh() {
    const carlos = await this.host();
    if (carlos !== null)
      try {
        await carlos.request("photos.scan", []);
      } catch {}
    await this.rows.refresh();
  }

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  }

  /**
   * The row of the photo named `name`, or null while the rows load or when it is not here.
   * @param {string} name
   * @returns {PhotoEntry | null}
   */
  rowFor(name) {
    return this.rows.value.find((row) => row.name === name) ?? null;
  }

  /**
   * The index of `name` in the rows, or -1.
   * @param {string} name
   * @returns {number}
   */
  indexOf(name) {
    return this.rows.value.findIndex((row) => row.name === name);
  }

  /**
   * The name after `name`, or null at the end.
   * @param {string} name
   * @returns {string | null}
   */
  nextName(name) {
    const at = this.indexOf(name);
    return at >= 0 ? this.rows.value[at + 1]?.name ?? null : null;
  }

  /**
   * The name before `name`, or null at the start.
   * @param {string} name
   * @returns {string | null}
   */
  previousName(name) {
    const at = this.indexOf(name);
    return at > 0 ? this.rows.value[at - 1]?.name ?? null : null;
  }

  /**
   * The picture to draw for `name`: its full view, else its thumbnail, else "".
   * @param {string} name
   * @returns {string}
   */
  sourceFor(name) {
    return this.views.value.get(name) ?? this.thumbs.value.get(name) ?? "";
  }

  /**
   * Load the full view of `name` and its neighbours.
   * @param {string} name
   */
  open(name) {
    void this.viewFor(name);
    const at = this.indexOf(name);
    for (const near of [at - 1, at + 1]) {
      const entry = this.rows.value[near];
      if (entry !== undefined) void this.viewFor(entry.name);
    }
  }

  /**
   * A photo's full view at screen size, kept by name.
   * @param {string} name
   * @returns {Promise<string>}
   */
  viewFor(name) {
    if (name.length === 0) return Promise.resolve("");
    const cached = this.views.value.get(name);
    if (cached !== undefined) return Promise.resolve(cached);
    const pending = this._viewPromises.get(name);
    if (pending !== undefined) return pending;
    const promise = (async () => {
      try {
        const carlos = await this.host();
        if (carlos === null) return "";
        const data = await carlos.request("photos.view", [name]);
        if (typeof data !== "string" || data.length === 0) return "";
        const next = new Map(this.views.value);
        next.set(name, data);
        this.views.value = next;
        return data;
      } catch {
        return "";
      } finally {
        this._viewPromises.delete(name);
      }
    })();
    this._viewPromises.set(name, promise);
    return promise;
  }

  /**
   * Ask for a thumbnail; the queue is flushed as one or more calls of at most `THUMB_BATCH`.
   * @param {string} name
   */
  requestThumb(name) {
    if (typeof name !== "string" || name.length === 0) return;
    if (this.thumbs.value.has(name) || this._queuedThumbs.has(name) || this._loadingThumbs.has(name)) return;
    if (this._thumbQueue.length === 0) this._scheduleFlush();
    this._thumbQueue.push(name);
    this._queuedThumbs.add(name);
  }

  _scheduleFlush() {
    if (this._flushTimer !== null) return;
    this._flushTimer = setTimeout(() => {
      this._flushTimer = null;
      void this._flushThumbs();
    }, 60);
  }

  async _flushThumbs() {
    if (this._thumbQueue.length === 0) return;
    const [names = []] = batchNames(this._thumbQueue, THUMB_BATCH);
    this._thumbQueue = this._thumbQueue.slice(names.length);
    for (const name of names) this._queuedThumbs.delete(name);
    const wanted = names.filter((name) => !this.thumbs.value.has(name));
    for (const name of wanted) this._loadingThumbs.add(name);
    if (wanted.length > 0)
      try {
        const carlos = await this.host();
        if (carlos !== null) {
          const list = await carlos.request("photos.thumbs", [wanted]);
          if (Array.isArray(list)) {
            const next = new Map(this.thumbs.value);
            for (const entry of list) {
              if (entry === null || typeof entry !== "object") continue;
              const record = /** @type {{ id?: unknown, data?: unknown }} */ (entry);
              if (typeof record.id !== "string" || typeof record.data !== "string") continue;
              next.set(record.id, record.data);
            }
            this.thumbs.value = next;
          }
        }
      } catch {
      } finally {
        for (const name of wanted) this._loadingThumbs.delete(name);
      }
    if (this._thumbQueue.length > 0) this._scheduleFlush();
  }

  /**
   * Delete `name` from Pictures and the rows; answers how many photos are left.
   * @param {string} name
   * @returns {Promise<number>}
   */
  async remove(name) {
    const carlos = await this.host();
    if (carlos !== null)
      try {
        await carlos.request("photos.delete", [name]);
      } catch {
        return this.rows.value.length;
      }

    await this.rows.refresh();
    const thumbs = new Map(this.thumbs.value);
    thumbs.delete(name);
    this.thumbs.value = thumbs;
    const views = new Map(this.views.value);
    views.delete(name);
    this.views.value = views;
    return this.rows.value.length;
  }
}

export default new Photos();
