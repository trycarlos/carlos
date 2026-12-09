/**
 * @file The system's player: the queue of library track ids and where it is, the library's albums
 * and covers, the current track's tags and cover, and one hidden <audio> (attach/audio.js wires
 * it). It follows the `device` store's `track` and `album` rows itself, so any app may play the
 * person's library through the host API's `media.*` and read its covers and scan it through
 * `music.*`; the lock, the home and the tiles read what it shows. A track that cannot load leaves
 * play() waiting forever, so the audio's error stops the player.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, event, signal } from "@lightstart/light/signals";
import { act } from "../lib/actions.js";
import { backend, isNative } from "../lib/backend/index.js";
import albumModel from "../models/album.js";
import trackModel from "../models/track.js";
import { randomIndex, stepIndex } from "../lib/music.js";

/** @import { AlbumRow } from "../models/album.js" */
/** @import { TrackRow } from "../models/track.js" */

/** @typedef {{ album: AlbumRow, track: TrackRow }} QueueEntry */

class Player extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<AlbumRow>} */
  albumRows = /** @type {import("@lightstart/light/model/binder").LiveRows<AlbumRow>} */ (/** @type {unknown} */ (liveRows(this, albumModel, () => ({ order: [{ field: "system", direction: "asc" }, { field: "name", direction: "asc" }, { field: "artist", direction: "asc" }] }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<TrackRow>} */
  trackRows = /** @type {import("@lightstart/light/model/binder").LiveRows<TrackRow>} */ (/** @type {unknown} */ (liveRows(this, trackModel, () => ({}))));
  /** Every album with its tracks in track order, for the tile that previews the library. @type {import("@lightstart/light/signals").Computed<import("../../../contract.ts").MusicAlbum[]>} */
  albums = computed(() => this.albumRows.value.map(({ system: _system, ...album }) => ({
    ...album,
    tracks: this._tracksOf(album.id).map(({ album: _album, ...entry }) => entry),
  })));
  /** @type {import("@lightstart/light/signals").Signal<Map<string, string>>} */
  covers = signal(/** @type {Map<string, string>} */ (new Map()));
  hasTrack = signal(false);
  trackId = signal("");
  albumId = signal("");
  title = signal("");
  artist = signal("");
  album = signal("");
  year = signal(0);
  cover = signal("");
  playing = signal(false);
  position = signal(0);
  duration = signal(0);
  shuffle = signal(false);
  repeat = signal(false);
  /** @type {import("@lightstart/light/signals").Computed<{ title: string, artist: string } | null>} */
  nowPlaying = computed(() => (this.playing.value && this.hasTrack.value ? { title: this.title.value, artist: this.artist.value } : null));

  /** @type {string[]} */
  _queue = [];
  /** @type {number} */
  _index = -1;
  /** @type {HTMLAudioElement | null} */
  _audio = null;
  /** @type {import("@lightstart/light/signals").Emitter<number>} */
  pressedPlay = event();
  /** @type {Map<string, string>} */
  _trackUrls = new Map();

  constructor() {
    super("player");
  }

  async connected() {
    try {
      await this.scan();
    } catch {}
    return this.refresh();
  }

  /** The queue's track ids, as `media.now` carries them. @returns {string[]} */
  get queue() {
    return [...this._queue];
  }

  /** @returns {number} */
  get index() {
    return this._index;
  }

  /**
   * The audio element the player plays through (carlos-root's attachAudio makes it and wires its
   * events to the methods below), or null when it is gone.
   * @param {HTMLAudioElement | null} audio
   */
  useAudio(audio) {
    if (audio === null && this._audio !== null) {
      this._audio.pause();
      this._audio.removeAttribute("src");
    }
    this._audio = audio;
  }

  /** @returns {void} */
  audioTime() {
    this._updateProgress();
  }

  /** @returns {void} */
  audioMetadata() {
    this._updateDuration();
  }

  /** @param {boolean} playing */
  audioPlaying(playing) {
    this.playing.value = playing;
  }

  /** @returns {void} */
  audioEnded() {
    this._ended();
  }

  /** @param {string} reason */
  audioFailed(reason) {
    this.playing.value = false;
    void this._log("warn", "player: could not play " + reason);
  }

  /** Reads the library's rows again, and lets go of a current track the library no longer has. @returns {Promise<void>} */
  async refresh() {
    try {
      await Promise.all([this.albumRows.refresh(), this.trackRows.refresh()]);
    } catch (error) {
      await this._log("warn", "player: " + String(error));
    }
    if (this._queue.length > 0 && this._entry() === null) this._clear();
    else this._publish();
    const missing = this.albums.value.map((album) => album.id).filter((id) => !this.covers.value.has(id));
    if (missing.length > 0) await this._loadCovers(missing);
  }

  /** Scans Music into the models for an app's `music.scan`. @returns {Promise<null>} */
  async scan() {
    await act("music.scan", null);
    return null;
  }

  /** The backend's covers for an app's `music.covers`, each keyed by its album's id. @param {string[]} albumIds @returns {Promise<Array<{ id: string, data: string }>>} */
  async coverList(albumIds) {
    const list = await backend().call.musicCovers(albumIds);
    return list.map((entry) => ({ id: entry.albumId, data: entry.data }));
  }

  /** @param {{ id: string }} album @returns {string} */
  coverOf(album) {
    return this.covers.value.get(album.id) ?? "";
  }

  /**
   * Plays a queue of library tracks by id, at `index`.
   * @param {string[]} trackIds
   * @param {number} index
   * @returns {Promise<void>}
   */
  async playQueue(trackIds, index) {
    if (trackIds.length === 0) return;
    this._queue = trackIds.slice();
    this._index = Math.max(0, Math.min(index, this._queue.length - 1));
    if (this._entry() === null) {
      try {
        await Promise.all([this.albumRows.refresh(), this.trackRows.refresh()]);
      } catch {}
    }
    this._publish();
    await this._playCurrent(true);
  }

  /**
   * Loads a queue of library tracks by id without playing, as a tap on an album does.
   * @param {string[]} trackIds
   * @param {number} index
   */
  loadQueue(trackIds, index) {
    if (trackIds.length === 0) return;
    this._queue = trackIds.slice();
    this._index = Math.max(0, Math.min(index, this._queue.length - 1));
    this.position.value = 0;
    this.duration.value = this._entry()?.track.duration ?? 0;
    this.playing.value = false;
    this._publish();
    const entry = this._entry();
    if (entry === null) return;
    void this._urlFor(entry.track).then((url) => {
      const audio = this._audio;
      if (url.length > 0 && this._queue[this._index] === entry.track.id && audio !== null && audio.src !== url) {
        audio.src = url;
        audio.load();
      }
    });
  }

  /**
   * A song shown as paused at `share` of its listed length, its audio left unloaded until played.
   * @param {number} share
   */
  cueFirst(share) {
    const first = this.albumRows.value[0];
    if (first === undefined) return;
    const trackIds = this._tracksOf(first.id).map((track) => track.id);
    if (trackIds.length === 0) return;
    this._queue = trackIds;
    this._index = 0;
    this._publish();
    const duration = this._entry()?.track.duration ?? 0;
    this.duration.value = duration;
    this.position.value = duration * share;
    this.playing.value = false;
  }

  async play() {
    if (this._entry() === null) {
      if (this.albumRows.value.length === 0) await this.refresh();
      const first = this.albumRows.value[0];
      if (first !== undefined) {
        const trackIds = this._tracksOf(first.id).map((track) => track.id);
        if (trackIds.length > 0) {
          this._queue = trackIds;
          this._index = 0;
          await this._playCurrent(true);
        }
      }
      return;
    }
    await this._playCurrent(true);
  }

  pause() {
    const audio = this._audio;
    if (audio === null) {
      this.playing.value = false;
      return;
    }
    audio.pause();
  }

  async toggle() {
    const audio = this._audio;
    if (this._entry() === null) {
      await this.play();
      return;
    }
    if (audio !== null && !audio.paused) {
      this.pause();
      return;
    }
    await this.play();
  }

  next() {
    this._step(1);
  }

  previous() {
    this._step(-1);
  }

  toggleShuffle() {
    this.shuffle.value = !this.shuffle.value;
  }

  toggleRepeat() {
    this.repeat.value = !this.repeat.value;
  }

  /** @param {boolean} on */
  setShuffle(on) {
    this.shuffle.value = on;
  }

  /** @param {boolean} on */
  setRepeat(on) {
    this.repeat.value = on;
  }

  /** @param {number} ratio */
  seek(ratio) {
    const audio = this._audio;
    if (audio === null) return;
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : this.duration.value;
    if (duration <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    audio.currentTime = clamped * duration;
    this._updateProgress();
  }

  /** @param {string} albumId @returns {TrackRow[]} */
  _tracksOf(albumId) {
    return this.trackRows.value
      .filter((entry) => entry.album === albumId)
      .sort((left, right) => (left.track > 0 ? left.track : 9999) - (right.track > 0 ? right.track : 9999) || left.title.localeCompare(right.title));
  }

  /** @returns {QueueEntry | null} */
  _entry() {
    const id = this._queue[this._index];
    if (id === undefined) return null;
    const track = this.trackRows.value.find((entry) => entry.id === id);
    if (track === undefined) return null;
    const album = this.albumRows.value.find((entry) => entry.id === track.album);
    if (album === undefined) return null;
    return { album, track };
  }

  _publish() {
    const entry = this._entry();
    if (entry === null) {
      this.hasTrack.value = false;
      this.trackId.value = "";
      this.albumId.value = "";
      this.title.value = "";
      this.artist.value = "";
      this.album.value = "";
      this.year.value = 0;
      this.cover.value = "";
      return;
    }
    this.hasTrack.value = true;
    this.trackId.value = entry.track.id;
    this.albumId.value = entry.album.id;
    this.title.value = entry.track.title;
    this.artist.value = entry.album.artist;
    this.album.value = entry.album.name;
    this.year.value = entry.album.year;
    this.cover.value = this.coverOf(entry.album);
    if (!this.covers.value.has(entry.album.id)) void this._loadCovers([entry.album.id]);
  }

  _clear() {
    this._queue = [];
    this._index = -1;
    const audio = this._audio;
    if (audio !== null) {
      audio.pause();
      audio.removeAttribute("src");
    }
    this.position.value = 0;
    this.duration.value = 0;
    this.playing.value = false;
    this._publish();
  }

  /** @param {string[]} albumIds @returns {Promise<void>} */
  async _loadCovers(albumIds) {
    try {
      const list = await backend().call.musicCovers(albumIds);
      if (!Array.isArray(list)) return;
      const next = new Map(this.covers.value);
      for (const entry of list) {
        if (entry === null || typeof entry !== "object") continue;
        if (typeof entry.albumId !== "string" || typeof entry.data !== "string") continue;
        next.set(entry.albumId, entry.data);
      }
      this.covers.value = next;
      const entry = this._entry();
      if (entry !== null) this.cover.value = next.get(entry.album.id) ?? "";
    } catch (error) {
      await this._log("warn", "player: " + String(error));
    }
  }

  /** @param {TrackRow} track @returns {Promise<string>} */
  async _urlFor(track) {
    const known = this._trackUrls.get(track.id);
    if (known !== undefined) return known;
    try {
      const url = isNative() ? await this._blobFor(track.id) : await backend().call.musicStream(track.id);
      if (typeof url === "string" && url.length > 0) {
        this._remember(track.id, url);
        return url;
      }
    } catch (error) {
      await this._log("warn", "player: " + String(error));
    }
    return "";
  }

  /**
   * On carlOS the page is an installed app, which may not load media from an http: address (the
   * backend's loopback included): the track's bytes come over the bridge and play from a blob: URL.
   * @param {string} trackId
   * @returns {Promise<string>}
   */
  async _blobFor(trackId) {
    const answer = await backend().call.musicTrack(trackId);
    if (answer === null || typeof answer !== "object" || typeof answer.data !== "string" || answer.data.length === 0) return "";
    const decode = /** @type {{ fromBase64?: (text: string) => Uint8Array }} */ (/** @type {unknown} */ (Uint8Array)).fromBase64;
    let bytes;
    if (typeof decode === "function") bytes = decode(answer.data);
    else {
      const binary = atob(answer.data);
      bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    }
    return URL.createObjectURL(new Blob([/** @type {BlobPart} */ (bytes)], { type: answer.type.length > 0 ? answer.type : "audio/ogg" }));
  }

  /**
   * Keeps a few tracks' URLs; an older blob: one is let go, its file with it (a track is megabytes).
   * @param {string} trackId
   * @param {string} url
   */
  _remember(trackId, url) {
    this._trackUrls.set(trackId, url);
    const playing = this._entry()?.track.id ?? "";
    for (const [id, old] of this._trackUrls) {
      if (this._trackUrls.size <= 3) break;
      if (id === playing || id === trackId) continue;
      this._trackUrls.delete(id);
      if (old.startsWith("blob:")) URL.revokeObjectURL(old);
    }
  }

  /** @param {boolean} fromPress @returns {Promise<void>} */
  async _playCurrent(fromPress) {
    const entry = this._entry();
    if (entry === null) return;
    const audio = this._audio;
    if (audio === null) return;
    const url = await this._urlFor(entry.track);
    if (url.length === 0) return;
    if (audio.src !== url) {
      audio.src = url;
      audio.load();
    }
    this._publish();
    this.playing.value = true;
    if (fromPress) this.pressedPlay.emit(performance.now());

    try {
      await audio.play();
    } catch (error) {
      this.playing.value = false;
      await this._log("warn", "player: " + String(error));
    }
    this._updateProgress();
  }

  /** @param {number} delta */
  _step(delta) {
    if (this._queue.length === 0 || this._entry() === null) return;
    const next = this.shuffle.value && this._queue.length > 1 ? randomIndex(this._index, this._queue.length) : stepIndex(this._index, this._queue.length, delta);
    if (next < 0) return;
    this._index = next;
    this._publish();
    void this._playCurrent(false);
  }

  _updateProgress() {
    const audio = this._audio;
    const entry = this._entry();
    if (audio === null || entry === null) return;
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : entry.track.duration;
    this.duration.value = Number.isFinite(duration) && duration > 0 ? duration : 0;
    this.position.value = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
  }

  _updateDuration() {
    const audio = this._audio;
    const entry = this._entry();
    if (audio === null || entry === null) return;
    this.duration.value = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : entry.track.duration;
  }

  _ended() {
    if (this._entry() === null) return;
    const last = this._index >= this._queue.length - 1;
    if (this.repeat.value || !last) {
      this._step(1);
      return;
    }
    const audio = this._audio;
    if (audio !== null) audio.currentTime = 0;
    this.position.value = 0;
    this.playing.value = false;
  }

  /** @param {string} level @param {string} text @returns {Promise<void>} */
  async _log(level, text) {
    try {
      await backend().log(level, text);
    } catch {

    }
  }
}

export default new Player();
