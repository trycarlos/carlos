/**
 * @file The game's state and behaviour: the deal in play, the undo stack, the settings, the
 * statistics and the guarded calls to carlOS's Games API. The rules live in `src/lib/klondike.js`;
 * the replay, the save, the statistics, the clock and the tile come from `@carlos/games`; this
 * holds them for the views and keeps a save.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { whenCarlos } from "@carlos/host";
import {
  createClock,
  createFocusCursor,
  createSaves,
  createStats,
  formatClock,
  pickFair,
  progress,
  randomSeed,
  share as shareReplay,
  tile,
  vibrate,
} from "@carlos/games";
import { preloadTheme, setCardTheme as setPageCardTheme } from "@carlos/games/cards";
import { APP_VERSION, createReplay, forget, record, toBase64 } from "../lib/replay.js";
import { WINNABLE } from "../lib/winnable.js";
import {
  applyMove,
  autoFinishMoves,
  autoFoundation,
  bestMove,
  canAutoFinish,
  deal,
  deserialize,
  foundationMove,
  homeCount,
  isWon,
  legalMove,
  moveBetween,
  remember,
  serialize,
  snapshot,
  undoTo,
} from "../lib/klondike.js";

/** @import { GameState, Move, Source, Target, UndoEntry } from "../lib/klondike.js" */
/** @import { Carlos } from "@carlos/host" */
/** @import { Replay } from "../lib/replay.js" */

const SAVE_KEY = "solitaire:save:v1";
const STATS_KEY = "solitaire:stats:v1";
const WINNABLE_KEY = "solitaire:winnable:v1";
const CARDS_KEY = "solitaire:cards:v1";
const PREVIEW_GAP = 1500;
const PREVIEW_HOLD = 1500;

/** The piles the focus ring visits, in reading order. @type {readonly string[]} */
const FOCUS = Object.freeze(["stock", "waste", "foundation:0", "foundation:1", "foundation:2", "foundation:3", "tableau:0", "tableau:1", "tableau:2", "tableau:3", "tableau:4", "tableau:5", "tableau:6"]);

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

class Solitaire extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<GameState>} */
  state = signal(deal(0));
  /** @type {import("@lightstart/light/signals").Signal<1 | 3>} */
  draw = signal(/** @type {1 | 3} */ (3));
  moves = signal(0);
  elapsed = signal(0);
  stats = signal(createStats().entry("default"));
  ready = signal(false);
  won = signal(false);
  revealWin = signal(false);
  paused = signal(false);
  finishing = signal(false);
  finishReady = signal(false);
  undoCount = signal(0);
  dealId = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<Source | null>} */
  pick = signal(/** @type {Source | null} */ (null));
  focus = signal("stock");
  preview = signal(false);
  notCounted = signal(false);
  winnable = signal(true);
  cardTheme = signal("classic");

  /** @type {Carlos | null} */
  carlos = null;
  /** @type {number} */
  _seed = 0;
  /** @type {UndoEntry[]} */
  _undo = [];
  /** @type {ReturnType<typeof setTimeout> | null} */
  _previewTimer = null;
  /** @type {Replay | null} */
  _previewReplay = null;
  /** @type {Replay | null} */
  _replay = null;
  /** @type {ReturnType<typeof createSaves> | null} */
  _saves = null;
  /** @type {ReturnType<typeof createClock> | null} */
  _clock = null;
  /** @type {ReturnType<typeof createStats>} */
  _statsStore = createStats();
  /** @type {ReturnType<typeof createFocusCursor>} */
  _focus = createFocusCursor(FOCUS);
  _previewMode = false;
  _gameActive = false;
  _fairDeal = false;
  _counted = false;
  _notCounted = false;
  _startedAt = 0;

  constructor() {
    super("solitaire");
    this.cardTheme.value = readLocal(CARDS_KEY) === "carlos" ? "carlos" : "classic";
    setPageCardTheme(this.cardTheme.value);
    void preloadTheme(this.cardTheme.value);
    this.winnable.value = readLocal(WINNABLE_KEY) !== false;
    this._seed = this._dealSeed();
    this.state.value = deal(this._seed);
    this._replay = createReplay(this._seed, this.draw.value);
    this._startedAt = Date.now();
    this._statsStore = createStats({ keys: ["default"], initial: readLocal(STATS_KEY) });
    this.stats.value = this._statsStore.entry("default");
    this._saves = createSaves(null, { debounceMs: 300, key: SAVE_KEY, onPause: () => this._saveNow() });
  }

  connected() {
    this.$own(() => {
      if (this._previewTimer !== null) clearTimeout(this._previewTimer);
      this._saves?.dispose();
      this._clock?.dispose();
    });
    return this._boot();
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
    this._refresh();
    if (!this._previewMode) {
      this._refreshTile();
      this._clock.set(this.elapsed.value);
      if (!this.won.value) this._clock.start();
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
      if (record.won === true) {
        this._newDeal(false);
        return;
      }
      const state = deserialize(record.state);
      if (state !== null) {
        this.state.value = state;
        this.draw.value = record.draw === 1 ? 1 : 3;
        this.moves.value = Number.isFinite(Number(record.moves)) ? Number(record.moves) : 0;
        this.elapsed.value = Number.isFinite(Number(record.elapsed)) ? Number(record.elapsed) : 0;
        this.won.value = isWon(state);
        this._seed = Number.isFinite(Number(record.seed)) ? Number(record.seed) : this._seed;
        if (typeof record.winnable === "boolean") this.winnable.value = record.winnable;
        if (record.cards === "carlos" || record.cards === "classic") {
          this.cardTheme.value = record.cards;
          setPageCardTheme(record.cards);
        }
        this._fairDeal = record.fairDeal === true;
        this._counted = record.counted === true;
        this._notCounted = save?.intact === false || record.notCounted === true;
        this.notCounted.value = this._notCounted;
        this._statsStore.load(record.stats);
        this.stats.value = this._statsStore.entry("default");
        this._replay = { ...createReplay(this._seed, this.draw.value), steps: Array.isArray(record.steps) ? /** @type {import("../lib/replay.js").Step[]} */ (record.steps) : [] };
        this._startedAt = Date.now() - this.elapsed.value * 1000;
        this._gameActive = true;
        return;
      }
    }
    this._newDeal(false);
  }

  /**
   * A seed for a new deal: from the verified list when the setting is on, else anywhere.
   * @returns {number}
   */
  _dealSeed() {
    if (!this.winnable.value) return randomSeed();
    return pickFair({ seeds: WINNABLE[this.draw.value], random: Math.random }) ?? randomSeed();
  }

  /**
   * A new deal, from `seed` when one is given.
   * @param {boolean} count
   * @param {number} [seed]
   * @returns {void}
   */
  _newDeal(count, seed) {
    if (count) this._endGame(false);
    const given = seed !== undefined;
    this._seed = given ? seed : this._dealSeed();
    this._fairDeal = given ? false : this.winnable.value;
    this.state.value = deal(this._seed);
    this.moves.value = 0;
    this.elapsed.value = 0;
    this.won.value = false;
    this.revealWin.value = false;
    this._undo = [];
    this.undoCount.value = 0;
    this.pick.value = null;
    this._counted = false;
    this._notCounted = false;
    this.notCounted.value = false;
    this._replay = createReplay(this._seed, this.draw.value);
    this._startedAt = Date.now();
    this._gameActive = true;
    this.paused.value = false;
    this.dealId.value += 1;
    this._clock?.set(0);
    if (!this._previewMode) this._clock?.start();
    this._refresh();
    this._scheduleSave();
    this._refreshTile();
  }

  /** A new deal, if the person says so when one is in progress. @returns {void} */
  newGame() {
    if (this._previewMode) return;
    this._newDeal(true);
  }

  /**
   * The stats after a game finished or was abandoned.
   * @param {boolean} won
   * @returns {void}
   */
  _endGame(won) {
    if (!this._gameActive || this._counted) return;
    this._counted = true;
    if (this._previewMode || this._notCounted) return;
    const entry = this._statsStore.finish("default", { won, elapsed: this.elapsed.value });
    this.stats.value = entry;
    void progress(this.carlos, { done: entry.won, total: entry.played, best: formatClock(entry.best) });
  }

  /** @returns {void} */
  _finishWin() {
    this.revealWin.value = false;
    this.won.value = true;
    this._clock?.stop();
    this._endGame(true);
    void vibrate(this.carlos, "win");
    this._refresh();
    this._saveNow();
    this._refreshTile();
  }

  /**
   * Apply a move if the rules allow it, keeping the state before it for Undo.
   * @param {Move} move
   * @param {boolean} [effect]
   * @returns {boolean}
   */
  _commit(move, effect = true) {
    if (this._previewMode) return false;
    const state = this.state.value;
    if (!legalMove(state, move)) return false;
    this._undo = remember(this._undo, snapshot(state, this.moves.value, this.elapsed.value));
    this.undoCount.value = this._undo.length;
    this.state.value = applyMove(state, move, this.draw.value);
    this.moves.value += 1;
    if (this._replay !== null) this._replay = record(this._replay, move, Date.now() - this._startedAt);
    if (effect) void vibrate(this.carlos, move.type === "move" && move.to.zone === "foundation" ? "drop" : "tap");
    if (isWon(this.state.value)) this._finishWin();
    else {
      this._refresh();
      this._scheduleSave();
    }
    return true;
  }

  /** @returns {void} */
  _refresh() {
    this.finishReady.value = !this.won.value && canAutoFinish(this.state.value);
    this.undoCount.value = this._undo.length;
  }

  /** @returns {boolean} */
  undo() {
    if (this._previewMode || this.won.value) return false;
    const undone = undoTo(this._undo);
    if (undone === null) return false;
    this._undo = undone.stack;
    this.state.value = undone.entry.state;
    this.moves.value = undone.entry.moves;
    this.elapsed.value = undone.entry.elapsed;
    this._clock?.set(undone.entry.elapsed);
    this.pick.value = null;
    if (this._replay !== null) this._replay = forget(this._replay);
    this._refresh();
    this._scheduleSave();
    return true;
  }

  /** @returns {boolean} */
  drawMove() {
    if (this._previewMode) return false;
    return this._commit({ type: "draw" });
  }

  /**
   * A tap: the stock draws, and any other card tries its best destination.
   * @param {Source} source
   * @returns {void}
   */
  tap(source) {
    if (this._previewMode) return;
    if (source.zone === "waste") {
      const state = this.state.value;
      if (state.waste.length === 0) return;
      const move = bestMove(state, source);
      if (move !== null) this._commit(move);
      return;
    }
    if (source.zone === "tableau") {
      const state = this.state.value;
      const pile = state.tableau[source.pile];
      if (source.index < pile.cards.length - pile.up) return;
      const move = bestMove(state, source);
      if (move !== null) this._commit(move);
    }
  }

  /**
   * A double tap: the card goes home when it can.
   * @param {Source} source
   * @returns {void}
   */
  sendHome(source) {
    if (this._previewMode) return;
    const move = foundationMove(this.state.value, source);
    if (move !== null) this._commit(move);
  }

  /**
   * A drop on a target: the move when the rules allow it.
   * @param {Source} source
   * @param {Target} target
   * @returns {boolean}
   */
  drop(source, target) {
    if (this._previewMode) return false;
    const move = moveBetween(source, target);
    return move !== null && this._commit(move);
  }

  /**
   * Whether a drop would be allowed, for highlighting the target.
   * @param {Source} source
   * @param {Target} target
   * @returns {boolean}
   */
  accepts(source, target) {
    if (this._previewMode) return false;
    const move = moveBetween(source, target);
    return move !== null && legalMove(this.state.value, move);
  }

  /** @param {number} delta @returns {void} */
  moveFocus(delta) {
    const next = this._focus.move(delta);
    if (next !== null) this.focus.value = next;
  }

  /** @returns {Source | null} */
  _sourceAtFocus() {
    const target = this.focus.value;
    if (target === "waste") return this.state.value.waste.length > 0 ? { zone: "waste" } : null;
    if (target.startsWith("tableau:")) {
      const pile = Number(target.slice("tableau:".length));
      const entry = this.state.value.tableau[pile];
      if (entry === undefined || entry.up === 0) return null;
      return { zone: "tableau", pile, index: entry.cards.length - 1 };
    }
    return null;
  }

  /** @returns {Target | null} */
  _targetAtFocus() {
    const target = this.focus.value;
    if (target.startsWith("tableau:")) return { zone: "tableau", pile: Number(target.slice("tableau:".length)) };
    if (target.startsWith("foundation:")) return { zone: "foundation", index: Number(target.slice("foundation:".length)) };
    return null;
  }

  /** Enter: pick up the focused pile's top, or place what is picked. @returns {void} */
  enter() {
    if (this._previewMode) return;
    if (this.pick.value === null) {
      if (this.focus.value === "stock") {
        this.drawMove();
        return;
      }
      const source = this._sourceAtFocus();
      if (source !== null) this.pick.value = source;
      return;
    }
    const target = this._targetAtFocus();
    if (target === null) {
      this.pick.value = null;
      return;
    }
    const source = this.pick.value;
    if (!this.drop(source, target)) this.pick.value = null;
    else this.pick.value = null;
  }

  /** @returns {void} */
  cancelPick() {
    if (this._previewMode) return;
    this.pick.value = null;
  }

  /** Send every safe card home. @returns {void} */
  safeCards() {
    if (this._previewMode) return;
    const result = autoFoundation(this.state.value, this.draw.value);
    if (result.moves.length === 0) return;
    for (const move of result.moves) this._commit(move, false);
    void vibrate(this.carlos, "drop");
  }

  /** The animated finish to a won deal. @returns {Promise<void>} */
  async finishGame() {
    if (this._previewMode || this.finishing.value) return;
    const moves = autoFinishMoves(this.state.value);
    if (moves === null) return;
    this.finishing.value = true;
    for (const move of moves) {
      if (!this._commit(move, false)) break;
      await new Promise((resolve) => setTimeout(resolve, 140));
    }
    this.finishing.value = false;
    void vibrate(this.carlos, "drop");
  }

  /** The cascade has run out or been stopped: reveal the win, or loop the preview. @returns {void} */
  cascadeFinished() {
    if (this._previewMode) {
      if (this._previewReplay === null) return;
      this._stopPreview();
      this._previewTimer = setTimeout(() => this._runPreview(), PREVIEW_HOLD);
      return;
    }
    this.revealWin.value = true;
  }

  /** @param {1 | 3} value @returns {void} */
  setDraw(value) {
    if (this._previewMode) return;
    this.draw.value = value === 1 ? 1 : 3;
    if (this._replay !== null) this._replay = { ...this._replay, settings: { draw: this.draw.value } };
    this._scheduleSave();
    this._refreshTile();
  }

  /** @param {boolean} value @returns {void} */
  setWinnable(value) {
    if (this._previewMode) return;
    this.winnable.value = value;
    writeLocal(WINNABLE_KEY, value);
    this._scheduleSave();
  }

  /**
   * Use `value`'s card theme (`"classic"` or `"carlos"`) at once and remember it.
   * @param {string} value
   * @returns {void}
   */
  setCards(value) {
    if (this._previewMode) return;
    const theme = value === "carlos" ? "carlos" : "classic";
    this.cardTheme.value = theme;
    setPageCardTheme(theme);
    writeLocal(CARDS_KEY, theme);
    void preloadTheme(theme);
    this._scheduleSave();
  }

  /**
   * Play `replay` on the board, looping at its recorded pace until the view stops it.
   * @param {Replay} replay
   * @returns {void}
   */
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
    this._seed = replay.seed;
    this.draw.value = replay.settings.draw;
    this.state.value = deal(replay.seed);
    this.moves.value = 0;
    this.elapsed.value = 0;
    this.won.value = false;
    this.revealWin.value = false;
    this.pick.value = null;
    this._undo = [];
    this.undoCount.value = 0;
    this.dealId.value += 1;
    this._refresh();
    let index = 0;
    let previous = 0;
    const step = () => {
      if (this._previewReplay !== replay) return;
      if (index >= replay.steps.length) {
        if (!this.won.value) this._previewTimer = setTimeout(() => this._runPreview(), PREVIEW_HOLD);
        return;
      }
      const entry = replay.steps[index];
      const wait = Math.min(Math.max(0, entry.at - previous), PREVIEW_GAP);
      previous = entry.at;
      this._previewTimer = setTimeout(() => {
        if (this._previewReplay !== replay) return;
        this.state.value = applyMove(this.state.value, entry.move, replay.settings.draw);
        this.moves.value += 1;
        if (isWon(this.state.value)) this.won.value = true;
        this._refresh();
        index += 1;
        step();
      }, wait);
    };
    step();
  }

  /**
   * Leave the preview and deal `seed` with `draw` as a game the person plays.
   * @param {number} seed
   * @param {1 | 3} draw
   * @returns {void}
   */
  playDeal(seed, draw) {
    this.stopPreview();
    this.preview.value = false;
    this._previewMode = false;
    this.draw.value = draw === 1 ? 1 : 3;
    this._newDeal(false, seed);
  }

  /**
   * Share the game just won: `games.share` when carlOS has it, else a preview link on the clipboard.
   * @returns {Promise<"shared" | "copied" | "failed">}
   */
  async shareWin() {
    if (this._previewMode || this._replay === null) return "failed";
    const replay = { ...this._replay, version: APP_VERSION, settings: { draw: this.draw.value } };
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
    if (!this.won.value) this._clock?.resume();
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
      seed: this._seed,
      state: serialize(this.state.value),
      draw: this.draw.value,
      cards: this.cardTheme.value,
      moves: this.moves.value,
      elapsed: this.elapsed.value,
      won: this.won.value,
      winnable: this.winnable.value,
      fairDeal: this._fairDeal,
      counted: this._counted,
      notCounted: this._notCounted,
      steps: this._replay?.steps ?? [],
      stats: this._statsStore.toJSON(),
    };
  }

  /** @returns {void} */
  _refreshTile() {
    if (this._previewMode || this.carlos === null) return;
    if (this._gameActive && !this.won.value) {
      void tile(this.carlos, {
        eyebrow: "Solitaire",
        text: homeCount(this.state.value) + " cards home",
        sub: "Draw " + this.draw.value + " \u00b7 " + formatClock(this.elapsed.value),
      });
      return;
    }
    const stats = this.stats.value;
    void tile(this.carlos, {
      eyebrow: "Solitaire",
      text: stats.won + " won",
      sub: "Best " + (stats.best > 0 ? formatClock(stats.best) : "\u2014"),
    });
  }
}

export default new Solitaire();
