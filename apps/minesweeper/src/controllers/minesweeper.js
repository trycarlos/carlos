/**
 * @file The game's state and behaviour: the board in play, the clock, the level and question
 * settings, the statistics, the preview player and the guarded calls to carlOS's Games API. The
 * rules live in `src/lib/minesweeper.js`; this holds them for the views and keeps a save.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { whenCarlos } from "@carlos/host";
import { clock } from "../lib/format.js";
import { APP_VERSION, createReplay, record, toBase64 } from "../lib/replay.js";
import { unwrapSave } from "../lib/save.js";
import {
  applyMove,
  deserialize,
  isLost,
  isWon,
  levelOf,
  LEVELS,
  minesLeft,
  newGame,
  revealedCount,
  serialize,
} from "../lib/minesweeper.js";

/** @import { GameState, LevelId, Move } from "../lib/minesweeper.js" */
/** @import { Replay } from "../lib/replay.js" */
/** @import { Carlos } from "@carlos/host" */

/** @typedef {{ played: number, won: number, best: number, streak: number }} LevelStats */
/** @typedef {Record<LevelId, LevelStats>} Stats */
/** @typedef {"dig" | "flag"} TouchMode */

const SAVE_KEY = "minesweeper:save:v1";
const STATS_KEY = "minesweeper:stats:v1";
const LEVEL_KEY = "minesweeper:level:v1";
const QUESTION_KEY = "minesweeper:questions:v1";
const SAVE_DELAY = 300;
const PREVIEW_GAP = 1200;
const PREVIEW_HOLD = 1800;

/** @returns {LevelStats} */
const noStats = () => ({ played: 0, won: 0, best: 0, streak: 0 });

/** @returns {Stats} */
const emptyStats = () => ({ beginner: noStats(), intermediate: noStats(), expert: noStats() });

/** @returns {number} */
const randomSeed = () => (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;

/** @param {string} key @returns {unknown} */
const readLocal = (key) => {
  try {
    const raw = globalThis.localStorage?.getItem(key) ?? null;
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};

/** @param {string} key @param {unknown} value */
const writeLocal = (key, value) => {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {}
};

class Minesweeper extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<GameState>} */
  state = signal(newGame("beginner", 0));
  /** @type {import("@lightstart/light/signals").Signal<LevelId>} */
  level = signal(/** @type {LevelId} */ ("beginner"));
  elapsed = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<Stats>} */
  stats = signal(emptyStats());
  ready = signal(false);
  won = signal(false);
  lost = signal(false);
  paused = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<TouchMode>} */
  mode = signal(/** @type {TouchMode} */ ("dig"));
  questions = signal(false);
  focus = signal(40);
  preview = signal(false);
  notCounted = signal(false);

  /** @type {Carlos | null} */
  carlos = null;
  /** @type {number} */
  _seed = 0;
  /** @type {ReturnType<typeof setInterval> | null} */
  _ticker = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _saveTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _previewTimer = null;
  /** @type {Replay | null} */
  _previewReplay = null;
  /** @type {Replay | null} */
  _replay = null;
  _previewMode = false;
  _gameActive = false;
  _counted = false;
  _notCounted = false;
  _startedAt = 0;

  constructor() {
    super("minesweeper");
    const savedLevel = readLocal(LEVEL_KEY);
    const savedQuestion = readLocal(QUESTION_KEY);
    if (savedLevel === "beginner" || savedLevel === "intermediate" || savedLevel === "expert") this.level.value = savedLevel;
    this.questions.value = savedQuestion === true;
    this._seed = randomSeed();
    this.state.value = newGame(this.level.value, this._seed);
    this.focus.value = this._center();
    this._replay = createReplay(this._seed, this.level.value, this.questions.value);
    this._startedAt = Date.now();
  }

  connected() {
    this._ticker = setInterval(() => this._tick(), 1000);
    this.$own(() => {
      if (this._ticker !== null) clearInterval(this._ticker);
      if (this._saveTimer !== null) clearTimeout(this._saveTimer);
      if (this._previewTimer !== null) clearTimeout(this._previewTimer);
    });
    return this._boot();
  }

  /** @returns {number} */
  _center() {
    const level = levelOf(this.level.value);
    return Math.floor(level.rows / 2) * level.cols + Math.floor(level.cols / 2);
  }

  /** @returns {Promise<void>} */
  async _boot() {
    this._loadStats();
    this.carlos = await whenCarlos();
    this._previewMode = this._isPreviewLocation() || await this._previewFlag();
    this.preview.value = this._previewMode;
    if (!this._previewMode && this.carlos !== null) {
      this.$own(this.carlos.on("app.paused", () => this.pause()));
      this.$own(this.carlos.on("app.resumed", () => this.resume()));
    }
    if (!this._previewMode) await this._loadSave();
    this.ready.value = true;
    this._refreshTile();
  }

  /** @returns {boolean} */
  _isPreviewLocation() {
    const location = /** @type {{ pathname?: unknown } | undefined} */ (globalThis.location);
    return typeof location?.pathname === "string" && /\/preview\/?$/.test(location.pathname);
  }

  /** @returns {Promise<boolean>} */
  async _previewFlag() {
    if (this.carlos === null) return false;
    try {
      const info = await this.carlos.ready;
      return typeof info === "object" && info !== null && Reflect.get(info, "preview") === true;
    } catch {
      return false;
    }
  }

  /** @returns {void} */
  _tick() {
    if (this._previewMode || !this.ready.value || this.paused.value) return;
    if (this.state.value.status !== "playing") return;
    this.elapsed.value += 1;
  }

  /** @returns {void} */
  _loadStats() {
    const value = readLocal(STATS_KEY);
    const stats = emptyStats();
    if (typeof value !== "object" || value === null) {
      this.stats.value = stats;
      return;
    }
    const record = /** @type {Record<string, unknown>} */ (value);
    for (const id of /** @type {LevelId[]} */ (Object.keys(LEVELS))) {
      const entry = record[id];
      if (typeof entry !== "object" || entry === null) continue;
      const fields = /** @type {Record<string, unknown>} */ (entry);
      for (const key of /** @type {("played" | "won" | "best" | "streak")[]} */ (["played", "won", "best", "streak"]))
        if (Number.isFinite(Number(fields[key]))) stats[id][key] = Math.max(0, Math.floor(Number(fields[key])));
    }
    this.stats.value = stats;
  }

  /** @returns {void} */
  _saveStats() {
    writeLocal(STATS_KEY, this.stats.value);
  }

  /** @returns {Promise<void>} */
  async _loadSave() {
    /** @type {unknown} */
    let answer = null;
    if (this.carlos !== null) answer = await this._call("games.load", []);
    let save = unwrapSave(answer);
    if (save === null || save.data === null) save = unwrapSave(readLocal(SAVE_KEY));
    const data = save?.data ?? null;
    if (typeof data === "object" && data !== null) {
      const record = /** @type {Record<string, unknown>} */ (data);
      const state = deserialize(record.state);
      if (state !== null && state.status === "playing") {
        this.level.value = state.level;
        this.questions.value = record.questions === true;
        this.state.value = state;
        this.elapsed.value = Number.isFinite(Number(record.elapsed)) ? Number(record.elapsed) : 0;
        this._seed = state.seed;
        this.won.value = false;
        this.lost.value = false;
        this._counted = record.counted === true;
        this._notCounted = save?.intact === false || record.notCounted === true;
        this.notCounted.value = this._notCounted;
        const steps = Array.isArray(record.steps) ? /** @type {import("../lib/replay.js").Step[]} */ (record.steps) : [];
        this._replay = { ...createReplay(this._seed, state.level, this.questions.value), steps };
        this._startedAt = Date.now() - this.elapsed.value * 1000;
        this.focus.value = state.first >= 0 ? state.first : this._center();
        this._gameActive = true;
        return;
      }
    }
    this._newDeal(false);
  }

  /**
   * A new board, from `seed` when one is given.
   * @param {boolean} count
   * @param {number} [seed]
   * @returns {void}
   */
  _newDeal(count, seed) {
    if (count) this._endGame(false);
    this._seed = seed ?? randomSeed();
    this.state.value = newGame(this.level.value, this._seed);
    this.elapsed.value = 0;
    this.won.value = false;
    this.lost.value = false;
    this.focus.value = this._center();
    this._counted = false;
    this._notCounted = false;
    this.notCounted.value = false;
    this._replay = createReplay(this._seed, this.level.value, this.questions.value);
    this._startedAt = Date.now();
    this._gameActive = true;
    this.paused.value = false;
    this._scheduleSave();
    this._refreshTile();
  }

  /** @returns {void} */
  newGame() {
    if (this._previewMode) return;
    this._newDeal(true);
  }

  /**
   * The stats after a board was cleared or lost.
   * @param {boolean} won
   * @returns {void}
   */
  _endGame(won) {
    if (!this._gameActive || this._counted) return;
    this._counted = true;
    if (this._previewMode || this._notCounted) return;
    const level = this.level.value;
    const entry = { ...this.stats.value[level] };
    entry.played += 1;
    if (won) {
      entry.won += 1;
      entry.streak += 1;
      if (entry.best === 0 || this.elapsed.value < entry.best) entry.best = this.elapsed.value;
    } else entry.streak = 0;
    this.stats.value = { ...this.stats.value, [level]: entry };
    this._saveStats();
    void this._call("games.progress", [{ done: entry.won, total: entry.played, best: clock(entry.best) }]);
  }

  /** @returns {void} */
  _finishWin() {
    this.won.value = true;
    this._endGame(true);
    this._vibrate("win");
    this._saveNow();
    this._refreshTile();
  }

  /** @returns {void} */
  _finishLoss() {
    this.lost.value = true;
    this._endGame(false);
    this._saveNow();
    this._refreshTile();
  }

  /**
   * The move applied, recorded and its change answered, or null when it changes nothing.
   * @param {Move} move
   * @returns {{ before: GameState, next: GameState } | null}
   */
  _move(move) {
    if (this._previewMode) return null;
    const before = this.state.value;
    const next = applyMove(before, move, this.questions.value);
    if (next === before) return null;
    this.state.value = next;
    if (this._replay !== null) this._replay = record(this._replay, move, Date.now() - this._startedAt);
    return { before, next };
  }

  /** @param {number} index @returns {void} */
  reveal(index) {
    if (this._previewMode || this.state.value.status !== "playing") return;
    const result = this._move({ type: "reveal", index });
    if (result === null) return;
    this.focus.value = index;
    if (result.next.status === "lost") {
      this._vibrate("drop");
      this._finishLoss();
      return;
    }
    this._vibrate(revealedCount(result.next) - revealedCount(result.before) > 1 ? "drop" : "tap");
    if (result.next.status === "won") this._finishWin();
    else {
      this._scheduleSave();
      this._refreshTile();
    }
  }

  /** @param {number} index @returns {void} */
  flag(index) {
    if (this._previewMode || this.state.value.status !== "playing") return;
    if (this._move({ type: "flag", index }) === null) return;
    this.focus.value = index;
    this._vibrate("tap");
    this._scheduleSave();
    this._refreshTile();
  }

  /** @param {number} index @returns {void} */
  chord(index) {
    if (this._previewMode || this.state.value.status !== "playing") return;
    const result = this._move({ type: "chord", index });
    if (result === null) return;
    this.focus.value = index;
    if (result.next.status === "lost") {
      this._vibrate("drop");
      this._finishLoss();
      return;
    }
    if (revealedCount(result.next) > revealedCount(result.before)) this._vibrate("drop");
    if (result.next.status === "won") this._finishWin();
    else {
      this._scheduleSave();
      this._refreshTile();
    }
  }

  /** @param {LevelId} id @returns {void} */
  setLevel(id) {
    if (this._previewMode) return;
    if (!(id in LEVELS)) return;
    this.level.value = id;
    writeLocal(LEVEL_KEY, id);
    this._newDeal(true);
  }

  /** @param {boolean} value @returns {void} */
  setQuestions(value) {
    if (this._previewMode) return;
    this.questions.value = value;
    writeLocal(QUESTION_KEY, value);
    if (this._replay !== null) this._replay = { ...this._replay, settings: { level: this.level.value, questions: value } };
    this._scheduleSave();
  }

  /** @returns {void} */
  toggleMode() {
    if (this._previewMode) return;
    this.mode.value = this.mode.value === "dig" ? "flag" : "dig";
  }

  /** @param {number} dx @param {number} dy @returns {void} */
  moveFocus(dx, dy) {
    const level = levelOf(this.level.value);
    const row = Math.floor(this.focus.value / level.cols);
    const col = this.focus.value % level.cols;
    const nextRow = Math.max(0, Math.min(level.rows - 1, row + dy));
    const nextCol = Math.max(0, Math.min(level.cols - 1, col + dx));
    this.focus.value = nextRow * level.cols + nextCol;
  }

  /** @returns {void} */
  enter() {
    const state = this.state.value;
    if (state.revealed[this.focus.value] && state.counts[this.focus.value] > 0) this.chord(this.focus.value);
    else this.reveal(this.focus.value);
  }

  /** @returns {void} */
  flagFocus() {
    this.flag(this.focus.value);
  }

  /** @returns {void} */
  chordFocus() {
    this.chord(this.focus.value);
  }

  /** @param {Replay} replay @returns {void} */
  startPreview(replay) {
    this.preview.value = true;
    this._previewMode = true;
    this._previewReplay = replay;
    this._stopPreview();
    this._runPreview();
  }

  /** @returns {void} */
  stopPreview() {
    this._previewReplay = null;
    this._stopPreview();
  }

  /** @returns {void} */
  _stopPreview() {
    if (this._previewTimer === null) return;
    clearTimeout(this._previewTimer);
    this._previewTimer = null;
  }

  /** @returns {void} */
  _runPreview() {
    const replay = this._previewReplay;
    if (replay === null) return;
    this.level.value = replay.settings.level;
    this.questions.value = replay.settings.questions;
    this._seed = replay.seed;
    this.state.value = newGame(replay.settings.level, replay.seed);
    this.elapsed.value = 0;
    this.won.value = false;
    this.lost.value = false;
    this.focus.value = this._center();
    let index = 0;
    let previous = 0;
    const step = () => {
      if (this._previewReplay !== replay) return;
      if (index >= replay.steps.length) {
        this._previewTimer = setTimeout(() => this._runPreview(), PREVIEW_HOLD);
        return;
      }
      const entry = replay.steps[index];
      const wait = Math.min(Math.max(0, entry.at - previous), PREVIEW_GAP);
      previous = entry.at;
      this._previewTimer = setTimeout(() => {
        if (this._previewReplay !== replay) return;
        this.state.value = applyMove(this.state.value, entry.move, replay.settings.questions);
        if (isLost(this.state.value)) this.lost.value = true;
        if (isWon(this.state.value)) this.won.value = true;
        index += 1;
        step();
      }, wait);
    };
    step();
  }

  /**
   * Leave the preview and deal `seed` at `level` as a board the person plays.
   * @param {number} seed
   * @param {LevelId} level
   * @param {boolean} questions
   * @returns {void}
   */
  playBoard(seed, level, questions) {
    this.stopPreview();
    this.preview.value = false;
    this._previewMode = false;
    this.level.value = level;
    this.questions.value = questions;
    this._newDeal(false, seed);
  }

  /**
   * Share the board just cleared: `games.share` when carlOS has it, else a preview link on the
   * clipboard.
   * @returns {Promise<"shared" | "copied" | "failed">}
   */
  async shareWin() {
    if (this._previewMode || this._replay === null) return "failed";
    const replay = { ...this._replay, version: APP_VERSION, settings: { level: this.level.value, questions: this.questions.value } };
    const shared = await this._call("games.share", [replay]);
    if (shared !== null && shared !== undefined && shared !== false) return "shared";
    return (await this._copyLink(replay)) ? "copied" : "failed";
  }

  /** @param {Replay} replay @returns {Promise<boolean>} */
  async _copyLink(replay) {
    const clipboard = /** @type {{ writeText?: (text: string) => Promise<void> } | undefined} */ (globalThis.navigator?.clipboard);
    if (clipboard === undefined || typeof clipboard.writeText !== "function") return false;
    try {
      await clipboard.writeText(this._previewLink(replay));
      return true;
    } catch {
      return false;
    }
  }

  /** @param {Replay} replay @returns {string} */
  _previewLink(replay) {
    const query = encodeURIComponent(toBase64(replay));
    const base = /** @type {string | undefined} */ (globalThis.document?.baseURI) ?? /** @type {string | undefined} */ (globalThis.location?.href);
    if (typeof base === "string")
      try {
        return new URL("preview?replay=" + query, base).href;
      } catch {}
    return "/preview?replay=" + query;
  }

  /** @returns {void} */
  pause() {
    if (this._previewMode) return;
    this.paused.value = true;
    this._saveNow();
  }

  /** @returns {void} */
  resume() {
    this.paused.value = false;
  }

  /** @returns {void} */
  _scheduleSave() {
    if (this._previewMode) return;
    if (this._saveTimer !== null) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      this._saveNow();
    }, SAVE_DELAY);
  }

  /** @returns {void} */
  _saveNow() {
    if (this._previewMode) return;
    const data = {
      version: 1,
      level: this.level.value,
      seed: this._seed,
      state: serialize(this.state.value),
      elapsed: this.elapsed.value,
      counted: this._counted,
      notCounted: this._notCounted,
      questions: this.questions.value,
      steps: this._replay?.steps ?? [],
    };
    writeLocal(SAVE_KEY, data);
    if (this.carlos !== null) void this._call("games.save", [data]);
    this._refreshTile();
  }

  /** @returns {void} */
  _refreshTile() {
    if (this._previewMode || this.carlos === null) return;
    if (this._gameActive && this.state.value.status === "playing") {
      const level = levelOf(this.level.value);
      void this._call("tile.set", [{
        eyebrow: "Minesweeper",
        text: level.name + " \u00b7 " + clock(this.elapsed.value),
        sub: minesLeft(this.state.value) + " mines left",
      }]);
      return;
    }
    const entry = this.stats.value[this.level.value];
    void this._call("tile.set", [{
      eyebrow: "Minesweeper",
      text: entry.won + " won",
      sub: "Best " + (entry.best > 0 ? clock(entry.best) : "\u2014"),
    }]);
  }

  /**
   * A guarded call to carlOS: absent, refused or failed, it answers null and the game plays on.
   * @param {string} method
   * @param {unknown[]} args
   * @returns {Promise<unknown>}
   */
  async _call(method, args) {
    if (this.carlos === null) return null;
    const client = /** @type {{ request: (name: string, values: unknown[]) => Promise<unknown> }} */ (/** @type {unknown} */ (this.carlos));
    try {
      return await client.request(method, args);
    } catch {
      return null;
    }
  }

  /** @param {"tap" | "drop" | "win"} effect @returns {void} */
  _vibrate(effect) {
    if (this._previewMode) return;
    void this._call("system.vibrate", [effect]);
  }
}

export default new Minesweeper();
