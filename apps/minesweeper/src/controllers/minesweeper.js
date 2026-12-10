/**
 * @file The game's state and behaviour: the board in play, the clock, the level and question
 * settings, the statistics, the preview player and the guarded calls to carlOS's Games API. The
 * rules live in `src/lib/minesweeper.js`; the replay, the save, the statistics, the clock, the tile
 * and the progress come from `@carlos/games`; this holds them for the views and keeps a save.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { whenCarlos } from "@carlos/host";
import {
  createClock,
  createSaves,
  createStats,
  formatClock,
  progress,
  randomSeed,
  share as shareReplay,
  tile,
  vibrate,
} from "@carlos/games";
import { createFocusGrid } from "@carlos/games/grid";
import { makeNoGuess } from "../lib/logic.js";
import { APP_VERSION, createReplay, record, toBase64 } from "../lib/replay.js";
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
  revealCell,
  serialize,
} from "../lib/minesweeper.js";

/** @import { GameState, LevelId, Move } from "../lib/minesweeper.js" */
/** @import { Replay } from "../lib/replay.js" */
/** @import { Carlos } from "@carlos/host" */

/** @typedef {{ played: number, won: number, best: number, streak: number }} LevelStats */
/** @typedef {Record<LevelId, LevelStats>} Stats */
/** @typedef {"dig" | "flag"} TouchMode */

const LEVEL_IDS = /** @type {LevelId[]} */ (["beginner", "intermediate", "expert"]);
const SAVE_KEY = "minesweeper:save:v1";
const STATS_KEY = "minesweeper:stats:v1";
const LEVEL_KEY = "minesweeper:level:v1";
const QUESTION_KEY = "minesweeper:questions:v1";
const NOGUESS_KEY = "minesweeper:noguess:v1";
const SAVE_DELAY = 300;
const PREVIEW_GAP = 1200;
const PREVIEW_HOLD = 1800;
const WIN_DELAY = 900;
const LOSS_DELAY = 650;

/** The time the no-guess search may spend on a board, by level. @type {Record<LevelId, number>} */
const GUESS_BUDGET = Object.freeze({ beginner: 200, intermediate: 300, expert: 400 });

/** @returns {boolean} */
const reducedMotion = () => {
  try {
    return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
};

/** @param {string} key @returns {unknown} */
const readLocal = (key) => {
  try {
    const raw = globalThis.localStorage?.getItem(key) ?? null;
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};

/** @param {string} key @param {unknown} value @returns {void} */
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
  /** @type {ReturnType<typeof createStats>} */
  _statsStore = createStats({ keys: LEVEL_IDS });
  /** @type {import("@lightstart/light/signals").Signal<Stats>} */
  stats = signal(/** @type {Stats} */ (this._statsStore.snapshot()));
  ready = signal(false);
  won = signal(false);
  lost = signal(false);
  over = signal(false);
  paused = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<TouchMode>} */
  mode = signal(/** @type {TouchMode} */ ("dig"));
  questions = signal(false);
  noGuess = signal(true);
  focus = signal(40);
  preview = signal(false);
  notCounted = signal(false);
  lastReveal = signal(-1);

  /** @type {Carlos | null} */
  carlos = null;
  /** @type {number} */
  _seed = 0;
  /** @type {ReturnType<typeof createSaves> | null} */
  _saves = null;
  /** @type {ReturnType<typeof createClock> | null} */
  _clock = null;
  /** @type {ReturnType<typeof createFocusGrid>} */
  _focus = createFocusGrid({ rows: 9, cols: 9 });
  /** @type {ReturnType<typeof setTimeout> | null} */
  _previewTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _overTimer = null;
  /** @type {Replay | null} */
  _previewReplay = null;
  /** @type {Replay | null} */
  _replay = null;
  _previewMode = false;
  _gameActive = false;
  /** @type {{ attempt: number, guess: boolean } | null} */
  _preset = null;
  _counted = false;
  _notCounted = false;
  _startedAt = 0;

  constructor() {
    super("minesweeper");
    const savedLevel = readLocal(LEVEL_KEY);
    if (savedLevel === "beginner" || savedLevel === "intermediate" || savedLevel === "expert") this.level.value = savedLevel;
    this.questions.value = readLocal(QUESTION_KEY) === true;
    this.noGuess.value = readLocal(NOGUESS_KEY) !== false;
    this._statsStore = createStats({ keys: LEVEL_IDS, initial: readLocal(STATS_KEY) });
    this.stats.value = /** @type {Stats} */ (this._statsStore.snapshot());
    this._seed = randomSeed();
    this.state.value = newGame(this.level.value, this._seed);
    this._resetFocus();
    this._replay = createReplay(this._seed, this.level.value, this.questions.value);
    this._startedAt = Date.now();
    this._saves = createSaves(null, { debounceMs: SAVE_DELAY, key: SAVE_KEY });
  }

  connected() {
    this.$own(() => {
      this._clearOver();
      this._stopPreview();
      this._saves?.dispose();
      this._clock?.dispose();
    });
    return this._boot();
  }

  /** @returns {number} */
  _center() {
    const level = levelOf(this.level.value);
    return Math.floor(level.rows / 2) * level.cols + Math.floor(level.cols / 2);
  }

  /**
   * Put the keyboard focus on the board, at `index` or its centre.
   * @param {number} [index]
   * @returns {void}
   */
  _resetFocus(index) {
    const level = levelOf(this.level.value);
    this._focus = createFocusGrid({ rows: level.rows, cols: level.cols, index: index ?? this._center() });
    this.focus.value = this._focus.index;
  }

  /** @returns {Promise<void>} */
  async _boot() {
    this.carlos = await whenCarlos();
    this._saves?.attach(this.carlos);
    this._clock = createClock({ carlos: this.carlos, onTick: (seconds) => { this.elapsed.value = seconds; } });
    this._previewMode = this._isPreviewLocation() || await this._previewFlag();
    this.preview.value = this._previewMode;
    if (!this._previewMode && this.carlos !== null) {
      this.$own(this.carlos.on("app.paused", () => this.pause()));
      this.$own(this.carlos.on("app.resumed", () => this.resume()));
    }
    if (!this._previewMode) await this._loadSave();
    this.ready.value = true;
    this._refreshTile();
    if (!this._previewMode) {
      this._clock.set(this.elapsed.value);
      if (!this.won.value && !this.lost.value) this._clock.start();
    }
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

  /** @returns {Promise<void>} */
  async _loadSave() {
    const save = this._saves === null ? null : await this._saves.load();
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
        this.over.value = false;
        this._counted = record.counted === true;
        this._notCounted = save?.intact === false || record.notCounted === true;
        this.notCounted.value = this._notCounted;
        this._statsStore.load(record.stats);
        this.stats.value = /** @type {Stats} */ (this._statsStore.snapshot());
        const steps = Array.isArray(record.steps) ? /** @type {import("../lib/replay.js").Step[]} */ (record.steps) : [];
        this._replay = {
          ...createReplay(this._seed, state.level, this.questions.value),
          settings: { level: state.level, questions: this.questions.value, attempt: state.attempt, guess: state.guess },
          steps,
        };
        this._startedAt = Date.now() - this.elapsed.value * 1000;
        this._resetFocus(state.first >= 0 ? state.first : this._center());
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
    this._preset = null;
    this._seed = seed ?? randomSeed();
    this.state.value = newGame(this.level.value, this._seed);
    this.elapsed.value = 0;
    this.won.value = false;
    this.lost.value = false;
    this.over.value = false;
    this._clearOver();
    this._resetFocus();
    this._counted = false;
    this._notCounted = false;
    this.notCounted.value = false;
    this.lastReveal.value = -1;
    this._replay = createReplay(this._seed, this.level.value, this.questions.value);
    this._startedAt = Date.now();
    this._gameActive = true;
    this.paused.value = false;
    this._clock?.set(0);
    if (!this._previewMode) this._clock?.start();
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
    const entry = this._statsStore.finish(this.level.value, { won, elapsed: this.elapsed.value });
    this.stats.value = /** @type {Stats} */ (this._statsStore.snapshot());
    writeLocal(STATS_KEY, this._statsStore.toJSON());
    void progress(this.carlos, { done: entry.won, total: entry.played, best: formatClock(entry.best) });
  }

  /** @returns {void} */
  _finishWin() {
    this.won.value = true;
    this._clock?.stop();
    this._endGame(true);
    this._effect("win");
    this._saveNow();
    this._refreshTile();
    this._scheduleOver(WIN_DELAY);
  }

  /** @returns {void} */
  _finishLoss() {
    this.lost.value = true;
    this._clock?.stop();
    this._endGame(false);
    this._saveNow();
    this._refreshTile();
    this._scheduleOver(LOSS_DELAY);
  }

  /** @param {number} delay @returns {void} */
  _scheduleOver(delay) {
    this._clearOver();
    if (this._previewMode) return;
    const wait = reducedMotion() ? 0 : delay;
    this._overTimer = setTimeout(() => {
      this._overTimer = null;
      this.over.value = true;
    }, wait);
  }

  /** @returns {void} */
  _clearOver() {
    if (this._overTimer === null) return;
    clearTimeout(this._overTimer);
    this._overTimer = null;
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
    if (move.type !== "flag") this.lastReveal.value = move.index;
    this.state.value = next;
    if (this._replay !== null) this._replay = record(this._replay, move, Date.now() - this._startedAt);
    return { before, next };
  }

  /**
   * The first click on a no-guess board: search for a board logic can open from this opening, keep
   * its attempt so a replay makes it again, and mark it when the search fell back.
   * @param {number} index
   * @returns {void}
   */
  _placeFirst(index) {
    const level = levelOf(this.level.value);
    const seed = this._seed;
    const preset = this._preset;
    this._preset = null;
    let next;
    let guess;
    if (preset !== null) {
      next = revealCell(newGame(level.id, seed, preset.attempt), index);
      guess = preset.guess;
      if (guess) next = { ...next, guess: true };
    } else {
      const board = makeNoGuess({ level: level.id, seed, first: index, budgetMs: GUESS_BUDGET[level.id] });
      next = board.state;
    }
    const before = this.state.value;
    if (next.status === "lost") return;
    this.lastReveal.value = index;
    this.state.value = next;
    this.focus.value = index;
    if (this._replay !== null) {
      this._replay = {
        ...this._replay,
        settings: { ...this._replay.settings, attempt: next.attempt, guess: next.guess },
      };
      this._replay = record(this._replay, { type: "reveal", index }, Date.now() - this._startedAt);
    }
    this._effect(revealedCount(next) - revealedCount(before) > 1 ? "drop" : "tap");
    if (next.status === "won") this._finishWin();
    else {
      this._scheduleSave();
      this._refreshTile();
    }
  }

  /** @param {number} index @returns {void} */
  reveal(index) {
    if (this._previewMode || this.state.value.status !== "playing") return;
    if (!this.state.value.placed && (this.noGuess.value || this._preset !== null) && this.state.value.first < 0) {
      this._placeFirst(index);
      return;
    }
    const result = this._move({ type: "reveal", index });
    if (result === null) return;
    this.focus.value = index;
    if (result.next.status === "lost") {
      this._effect("drop");
      this._finishLoss();
      return;
    }
    this._effect(revealedCount(result.next) - revealedCount(result.before) > 1 ? "drop" : "tap");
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
    this._effect("tap");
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
      this._effect("drop");
      this._finishLoss();
      return;
    }
    if (revealedCount(result.next) > revealedCount(result.before)) this._effect("drop");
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
    if (this._replay !== null)
      this._replay = { ...this._replay, settings: { ...this._replay.settings, level: this.level.value, questions: value } };
    this._scheduleSave();
  }

  /** @param {boolean} value @returns {void} */
  setNoGuess(value) {
    if (this._previewMode) return;
    this.noGuess.value = value;
    writeLocal(NOGUESS_KEY, value);
    this._scheduleSave();
  }

  /** @returns {void} */
  toggleMode() {
    if (this._previewMode) return;
    this.mode.value = this.mode.value === "dig" ? "flag" : "dig";
  }

  /** @param {number} dx @param {number} dy @returns {void} */
  moveFocus(dx, dy) {
    this.focus.value = this._focus.move(dx, dy);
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
    this._clock?.stop();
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
    const attempt = Number.isInteger(replay.settings.attempt) ? Number(replay.settings.attempt) : 0;
    this.state.value = { ...newGame(replay.settings.level, replay.seed, attempt), guess: replay.settings.guess === true };
    this.elapsed.value = 0;
    this.won.value = false;
    this.lost.value = false;
    this.over.value = false;
    this.lastReveal.value = -1;
    this._resetFocus();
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
        const next = applyMove(this.state.value, entry.move, replay.settings.questions);
        if (entry.move.type !== "flag") this.lastReveal.value = entry.move.index;
        this.state.value = next;
        if (isLost(next)) this.lost.value = true;
        if (isWon(next)) this.won.value = true;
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
   * @param {number} [attempt]
   * @param {boolean} [guess]
   * @returns {void}
   */
  playBoard(seed, level, questions, attempt = 0, guess = false) {
    this.stopPreview();
    this.preview.value = false;
    this._previewMode = false;
    this.level.value = level;
    this.questions.value = questions;
    this._newDeal(false, seed);
    this._preset = { attempt, guess };
  }

  /**
   * Share the board just cleared: `games.share` when carlOS has it, else a preview link on the
   * clipboard.
   * @returns {Promise<"shared" | "copied" | "failed">}
   */
  async shareWin() {
    if (this._previewMode || this._replay === null) return "failed";
    const replay = {
      ...this._replay,
      version: APP_VERSION,
      settings: { ...this._replay.settings, level: this.level.value, questions: this.questions.value },
    };
    const shared = await shareReplay(this.carlos, replay);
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
    this._clock?.pause();
    this._saveNow();
  }

  /** @returns {void} */
  resume() {
    this.paused.value = false;
    if (!this.won.value && !this.lost.value) this._clock?.resume();
  }

  /** @returns {void} */
  _scheduleSave() {
    if (this._previewMode) return;
    this._saves?.save(this._saveData());
  }

  /** @returns {void} */
  _saveNow() {
    if (this._previewMode) return;
    this._saves?.save(this._saveData());
    this._saves?.flush();
    this._refreshTile();
  }

  /** @returns {Record<string, unknown>} */
  _saveData() {
    return {
      version: 1,
      level: this.level.value,
      seed: this._seed,
      state: serialize(this.state.value),
      elapsed: this.elapsed.value,
      counted: this._counted,
      notCounted: this._notCounted,
      questions: this.questions.value,
      noGuess: this.noGuess.value,
      steps: this._replay?.steps ?? [],
      stats: this._statsStore.toJSON(),
    };
  }

  /** @returns {void} */
  _refreshTile() {
    if (this._previewMode || this.carlos === null) return;
    if (this._gameActive && this.state.value.status === "playing") {
      const level = levelOf(this.level.value);
      void tile(this.carlos, {
        eyebrow: "Minesweeper",
        text: level.name + " \u00b7 " + formatClock(this.elapsed.value),
        sub: minesLeft(this.state.value) + " mines left",
      });
      return;
    }
    const entry = this.stats.value[this.level.value];
    void tile(this.carlos, {
      eyebrow: "Minesweeper",
      text: entry.won + " won",
      sub: "Best " + (entry.best > 0 ? formatClock(entry.best) : "\u2014"),
    });
  }

  /** @param {"tap" | "drop" | "win"} effect @returns {void} */
  _effect(effect) {
    if (this._previewMode) return;
    void vibrate(this.carlos, effect);
  }
}

export default new Minesweeper();
