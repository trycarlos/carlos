/**
 * @file The game's frame: the package's bar with the mines left and the clock, the centred board on
 * its inset panel, the touch Dig/Flag button, the menu that chooses a level, statistics, How to
 * play, the win or game-over panel and every keyboard shortcut.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { formatClock } from "@carlos/games";
import { boardMetrics } from "../lib/layout.js";
import { levelOf, minesLeft, revealedCount } from "../lib/minesweeper.js";
import minesweeper from "../controllers/minesweeper.js";

/** @typedef {import("../lib/minesweeper.js").LevelId} LevelId */

class MinesweeperRoot extends View {
  menu = signal(false);
  statsOpen = signal(false);
  helpOpen = signal(false);
  shareNote = signal("");
  touch = signal(false);
  /** @type {((event: KeyboardEvent) => void) | null} */
  _keys = null;
  /** @type {(() => void) | null} */
  _resize = null;
  /** @type {(() => void) | null} */
  _pointer = null;
  /** @type {((event: MediaQueryListEvent) => void) | null} */
  _media = null;

  firstUpdated() {
    this._keys = (event) => this.key(event);
    window.addEventListener("keydown", this._keys);
    this._resize = () => this.size();
    window.addEventListener("resize", this._resize);
    this._pointer = () => this.removeAttribute("data-keyboard");
    window.addEventListener("pointerdown", this._pointer, true);
    const coarse = globalThis.matchMedia?.("(pointer: coarse)");
    const fine = globalThis.matchMedia?.("(pointer: fine)");
    this.touch.value = coarse?.matches === true || fine?.matches === false;
    this._media = (event) => { this.touch.value = event.matches; };
    coarse?.addEventListener?.("change", this._media);
    this.size();
  }

  disconnected() {
    if (this._keys !== null) window.removeEventListener("keydown", this._keys);
    if (this._resize !== null) window.removeEventListener("resize", this._resize);
    if (this._pointer !== null) window.removeEventListener("pointerdown", this._pointer, true);
    if (this._media !== null) globalThis.matchMedia?.("(pointer: coarse)")?.removeEventListener?.("change", this._media);
  }

  updated() {
    if (minesweeper.ready.value) this.size();
  }

  /** @returns {void} */
  size() {
    const width = this.clientWidth || window.innerWidth || 390;
    const height = this.clientHeight || window.innerHeight || 844;
    const size = boardMetrics(width, height, levelOf(minesweeper.level.value));
    this.style.setProperty("--ms-cell", `${size.cell.toFixed(2)}px`);
    this.style.setProperty("--ms-gap", `${size.gap}px`);
    this.style.setProperty("--ms-pad", `${size.pad}px`);
  }

  /** @returns {void} */
  deal() {
    const state = minesweeper.state.value;
    if (state.status === "playing" && revealedCount(state) > 0 && !window.confirm(t("minesweeper.confirmNew"))) return;
    minesweeper.newGame();
  }

  /** @param {LevelId} id @returns {void} */
  pickLevel(id) {
    const state = minesweeper.state.value;
    if (id !== minesweeper.level.value && state.status === "playing" && revealedCount(state) > 0 && !window.confirm(t("minesweeper.confirmNew"))) return;
    minesweeper.setLevel(id);
  }

  /** @param {string} id @returns {void} */
  command(id) {
    if (id === "new") this.deal();
    else if (id === "menu") this.menu.value = true;
  }

  /** @returns {{ id: string, label: string, checked?: boolean }[]} */
  menuItems() {
    const level = minesweeper.level.value;
    return [
      { id: "beginner", label: t("minesweeper.beginner"), checked: level === "beginner" },
      { id: "intermediate", label: t("minesweeper.intermediate"), checked: level === "intermediate" },
      { id: "expert", label: t("minesweeper.expert"), checked: level === "expert" },
      { id: "questions", label: t("minesweeper.questions"), checked: minesweeper.questions.value },
      { id: "noguess", label: t("minesweeper.noGuess"), checked: minesweeper.noGuess.value },
      { id: "stats", label: t("minesweeper.statistics") },
      { id: "help", label: t("minesweeper.howTo") },
    ];
  }

  /** @param {string} id @returns {void} */
  pick(id) {
    if (id === "questions") minesweeper.setQuestions(!minesweeper.questions.value);
    else if (id === "noguess") minesweeper.setNoGuess(!minesweeper.noGuess.value);
    else if (id === "stats") {
      this.menu.value = false;
      this.statsOpen.value = true;
    } else if (id === "help") {
      this.menu.value = false;
      this.helpOpen.value = true;
    } else {
      this.menu.value = false;
      this.pickLevel(/** @type {LevelId} */ (id));
    }
  }

  /** @returns {{ label: string, value: string }[]} */
  statFigures() {
    const entry = minesweeper.stats.value[minesweeper.level.value];
    return [
      { label: t("minesweeper.played"), value: String(entry.played) },
      { label: t("minesweeper.won"), value: String(entry.won) },
      { label: t("minesweeper.bestTime"), value: entry.best > 0 ? formatClock(entry.best) : t("minesweeper.none") },
      { label: t("minesweeper.streak"), value: String(entry.streak) },
    ];
  }

  /** @returns {{ label: string, value: string }[]} */
  winFigures() {
    const entry = minesweeper.stats.value[minesweeper.level.value];
    const figures = [
      { label: t("minesweeper.time"), value: formatClock(minesweeper.elapsed.value) },
      { label: t("minesweeper.best"), value: entry.best > 0 ? formatClock(entry.best) : t("minesweeper.none") },
    ];
    if (minesweeper.won.value) figures.push({ label: t("minesweeper.streak"), value: String(entry.streak) });
    return figures;
  }

  /** @returns {{ id: string, label: string, primary?: boolean }[]} */
  winActions() {
    /** @type {{ id: string, label: string, primary?: boolean }[]} */
    const actions = [{ id: "new", label: t("minesweeper.playAgain"), primary: true }];
    if (minesweeper.won.value) actions.push({ id: "share", label: t("minesweeper.shareWin") });
    actions.push({ id: "stats", label: t("minesweeper.statistics") });
    return actions;
  }

  /** @param {string} id @returns {Promise<void>} */
  async winAction(id) {
    if (id === "new") {
      this.shareNote.value = "";
      minesweeper.newGame();
    } else if (id === "stats") this.statsOpen.value = true;
    else if (id === "share") {
      const result = await minesweeper.shareWin();
      this.shareNote.value = t(result === "copied" ? "minesweeper.linkCopied" : result === "shared" ? "minesweeper.shared" : "minesweeper.shareFailed");
    }
  }

  /** @returns {void} */
  closeOverlays() {
    this.menu.value = false;
    this.statsOpen.value = false;
    this.helpOpen.value = false;
  }

  /** @param {KeyboardEvent} event @returns {void} */
  key(event) {
    const target = event.target;
    if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
    const key = event.key.toLowerCase();
    if (key === "escape") {
      this.closeOverlays();
      return;
    }
    if (this.menu.value || this.statsOpen.value || this.helpOpen.value) return;
    if (key === "n") this.deal();
    else if (key === "1") this.pickLevel("beginner");
    else if (key === "2") this.pickLevel("intermediate");
    else if (key === "3") this.pickLevel("expert");
    else if (key === "arrowleft") {
      event.preventDefault();
      this.setAttribute("data-keyboard", "");
      minesweeper.moveFocus(-1, 0);
    } else if (key === "arrowright") {
      event.preventDefault();
      this.setAttribute("data-keyboard", "");
      minesweeper.moveFocus(1, 0);
    } else if (key === "arrowup") {
      event.preventDefault();
      this.setAttribute("data-keyboard", "");
      minesweeper.moveFocus(0, -1);
    } else if (key === "arrowdown") {
      event.preventDefault();
      this.setAttribute("data-keyboard", "");
      minesweeper.moveFocus(0, 1);
    } else if (key === " " || key === "enter") {
      event.preventDefault();
      minesweeper.enter();
    } else if (key === "f") minesweeper.flagFocus();
    else if (key === "c") minesweeper.chordFocus();
  }

  render() {
    const level = levelOf(minesweeper.level.value);
    const state = minesweeper.state.value;
    const ended = minesweeper.won.value || minesweeper.lost.value;
    const help = ["help1", "help2", "help3", "help4", "help5", "help6"].map((key) => t("minesweeper." + key));
    return html`
      <main class="app">
        <games-bar
          .name=${t("minesweeper.eyebrow")}
          .stat=${t("minesweeper.minesLeft", { count: minesLeft(state) })}
          .clock=${formatClock(minesweeper.elapsed.value)}
          .newLabel=${t("minesweeper.new")}
          .menuLabel=${t("minesweeper.menu")}
          @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.command(event.detail.id)}
        ></games-bar>
        <section class="table">
          <div class="board-scroll">
            <div class="board-panel"><minesweeper-board></minesweeper-board></div>
          </div>
          ${this.touch.value
            ? html`<button type="button" class="mode-toggle ${minesweeper.mode.value === "flag" ? "on" : ""}" @click=${() => minesweeper.toggleMode()}>${t("minesweeper." + minesweeper.mode.value)}</button>`
            : nothing}
        </section>
        ${state.guess && state.status === "playing" && !minesweeper.preview.value
          ? html`<p class="guess-note">${t("minesweeper.mayGuess")}</p>`
          : nothing}
        ${minesweeper.paused.value ? html`<div class="paused">${t("minesweeper.paused")}</div>` : nothing}
        <games-menu
          ?open=${this.menu.value}
          .title=${t("minesweeper.level")}
          .items=${this.menuItems()}
          @pick=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.pick(event.detail.id)}
          @close=${() => { this.menu.value = false; }}
        ></games-menu>
        <games-stats
          ?open=${this.statsOpen.value}
          .title=${t("minesweeper.statsTitle") + " \u00b7 " + t("minesweeper." + level.id)}
          .figures=${this.statFigures()}
          .closeLabel=${t("minesweeper.close")}
          @close=${() => { this.statsOpen.value = false; }}
        ></games-stats>
        <games-help
          ?open=${this.helpOpen.value}
          .title=${t("minesweeper.helpTitle")}
          .steps=${help}
          .closeLabel=${t("minesweeper.close")}
          @close=${() => { this.helpOpen.value = false; }}
        ></games-help>
        <games-win
          ?open=${ended && minesweeper.over.value && !minesweeper.preview.value}
          .title=${minesweeper.lost.value ? t("minesweeper.lostTitle") : t("minesweeper.wonTitle")}
          .subtitle=${minesweeper.lost.value ? t("minesweeper.lostSub") : t("minesweeper.wonSub")}
          .figures=${this.winFigures()}
          .actions=${this.winActions()}
          .note=${this.shareNote.value}
          @action=${(/** @type {CustomEvent<{ id: string }>} */ event) => void this.winAction(event.detail.id)}
        ></games-win>
      </main>
    `;
  }
}

View.register("minesweeper-root", MinesweeperRoot);
