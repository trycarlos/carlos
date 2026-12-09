/**
 * @file Music's library: the `device` store's album and track models, followed with `liveRows` (the
 * person's albums before the system's), and the covers the views draw. The player, its queue and
 * what the lock, the home and the tiles show live in `player.js`; this controller hands it the
 * tracks a tap plays.
 */
import { act } from "../lib/actions.js";
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { backend, isNative } from "../lib/backend/index.js";
import albumModel from "../models/album.js";
import trackModel from "../models/track.js";
import player from "./player.js";

/** @import { MusicAlbum, MusicTrack } from "../../../contract.ts" */

/** @typedef {Omit<MusicAlbum, "tracks"> & { system: boolean }} AlbumRow */
/** @typedef {MusicTrack & { album: string }} TrackRow */

class Music extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<AlbumRow>} */
  albumRows = /** @type {import("@lightstart/light/model/binder").LiveRows<AlbumRow>} */ (/** @type {unknown} */ (liveRows(this, albumModel, () => ({ order: [{ field: "system", direction: "asc" }, { field: "name", direction: "asc" }, { field: "artist", direction: "asc" }] }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<TrackRow>} */
  trackRows = /** @type {import("@lightstart/light/model/binder").LiveRows<TrackRow>} */ (/** @type {unknown} */ (liveRows(this, trackModel, () => ({}))));
  /** Every album with its tracks in track order, as the backend lists them. @type {import("@lightstart/light/signals").Computed<MusicAlbum[]>} */
  albums = computed(() => this.albumRows.value.map(({ system: _system, ...album }) => ({
    ...album,
    tracks: this.trackRows.value
      .filter((entry) => entry.album === album.id)
      .map(({ album: _album, ...entry }) => entry)
      .sort((left, right) => (left.track > 0 ? left.track : 9999) - (right.track > 0 ? right.track : 9999) || left.title.localeCompare(right.title)),
  })));
  /** @type {import("@lightstart/light/signals").Signal<Map<string, string>>} */
  covers = signal(/** @type {Map<string, string>} */ (new Map()));
  /** @type {import("@lightstart/light/signals").Signal<"now" | "collection">} */
  place = signal(/** @type {"now" | "collection"} */ ("now"));
  loading = signal(false);

  constructor() {
    super("music");
  }

  connected() {
    return this.refresh();
  }

  /** @param {MusicAlbum} album @returns {string} */
  coverOf(album) {
    return this.covers.value.get(album.id) ?? "";
  }

  /**
   * Reads the library again. The demo in a tab then cues a song, paused part of the way in, so the
   * home and the lock show what playing looks like; a phone starts with none until one is played.
   * @returns {Promise<void>}
   */
  async refresh() {
    this.loading.value = true;
    try {
      await act("music.scan", null);
      await Promise.all([this.albumRows.refresh(), this.trackRows.refresh()]);
    } catch (error) {
      await this._log("warn", "music: " + String(error));
    }
    this.loading.value = false;
    await player.refresh();
    const missing = this.albums.value.map((album) => album.id).filter((id) => !this.covers.value.has(id));
    if (missing.length > 0) await this._loadCovers(missing);
    if (!isNative() && !player.hasTrack.value) player.cueFirst(0.38);
  }

  /** @param {string} albumId @param {boolean} [start] */
  selectAlbum(albumId, start = true) {
    const album = this.albums.value.find((entry) => entry.id === albumId);
    if (album === undefined || !Array.isArray(album.tracks) || album.tracks.length === 0) return;
    const trackIds = album.tracks.map((track) => track.id);
    this.place.value = "now";
    if (start) {
      void player.playQueue(trackIds, 0);
      return;
    }
    player.loadQueue(trackIds, 0);
  }

  /** @param {"now" | "collection"} id */
  setPlace(id) {
    this.place.value = id;
  }

  /** @returns {boolean} */
  back() {
    if (this.place.value === "now") return false;
    this.place.value = "now";
    return true;
  }

  /** The backend's covers for an app's `music.covers`. @param {string[]} albumIds @returns {Promise<unknown>} */
  coverList(albumIds) {
    return backend().call.musicCovers(albumIds);
  }

  /** Scans Music into the models for an app's `music.scan`. @returns {Promise<null>} */
  async scan() {
    await act("music.scan", null);
    return null;
  }

  /** @param {string[]} ids @returns {Promise<void>} */
  async _loadCovers(ids) {
    try {
      const list = await backend().call.musicCovers(ids);
      if (!Array.isArray(list)) return;
      const next = new Map(this.covers.value);
      for (const entry of list) {
        if (entry === null || typeof entry !== "object") continue;
        if (typeof entry.albumId !== "string" || typeof entry.data !== "string") continue;
        next.set(entry.albumId, entry.data);
      }
      this.covers.value = next;
    } catch (error) {
      await this._log("warn", "music: " + String(error));
    }
  }

  /** @param {string} level @param {string} text @returns {Promise<void>} */
  async _log(level, text) {
    try {
      await backend().log(level, text);
    } catch {

    }
  }
}

export default new Music();
