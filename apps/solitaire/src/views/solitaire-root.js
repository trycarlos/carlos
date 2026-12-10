/**
 * @file The game's frame: the package's bar with New game, Undo, the moves and the clock, the felt
 * table, the Finish button, the menu, statistics, How to play, the win panel and every keyboard
 * shortcut. The words are Solitaire's; the chrome is `@carlos/games`'.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { formatClock } from "@carlos/games";
import { boardSize } from "../lib/layout.js";
import solitaire from "../controllers/solitaire.js";

class SolitaireRoot extends View {
  menu = signal(false);
  statsOpen = signal(false);
  helpOpen = signal(false);
  shareNote = signal("");
  /** @type {((event: KeyboardEvent) => void) | null} */
  _keys = null;
  /** @type {(() => void) | null} */
  _resize = null;
  /** @type {(() => void) | null} */
  _pointer = null;
  _cardW = 80;
  _cardH = 112;

  firstUpdated() {
    this._keys = (event) => this.key(event);
    window.addEventListener("keydown", this._keys);
    this._resize = () => this.size();
    window.addEventListener("resize", this._resize);
    this._pointer = () => this.removeAttribute("data-keyboard");
    window.addEventListener("pointerdown", this._pointer, true);
    this.size();
  }

  disconnected() {
    if (this._keys !== null) window.removeEventListener("keydown", this._keys);
    if (this._resize !== null) window.removeEventListener("resize", this._resize);
    if (this._pointer !== null) window.removeEventListener("pointerdown", this._pointer, true);
  }

  updated() {
    if (solitaire.ready.value) this.size();
  }
  /** @returns {void} */
  size() {
    const size = boardSize(this.clientWidth || window.innerWidth || 390, this.clientHeight || window.innerHeight || 844);
    this._cardW = size.card;
    this._cardH = size.cardHeight;
    this.style.setProperty("--card-w", `${size.card.toFixed(2)}px`);
    this.style.setProperty("--card-h", `${size.cardHeight.toFixed(2)}px`);
    this.style.setProperty("--fan-down", `${size.fanDown.toFixed(2)}px`);
    this.style.setProperty("--fan-up", `${size.fanUp.toFixed(2)}px`);
    this.style.setProperty("--board-pad", `${size.pad}px`);
    this.style.setProperty("--board-gap", `${size.gap}px`);
  }
  /** @returns {Element[]} */
  anchors() {
    const board = this.querySelector("solitaire-board");
    if (board === null) return [];
    return [0, 1, 2, 3].map((index) => board.querySelector(`[data-drop="foundation:${index}"]`)).filter((element) => element !== null);
  }
  /** @returns {void} */
  deal() {
    if (solitaire.moves.value > 0 && !solitaire.won.value && !window.confirm(t("solitaire.confirmNew"))) return;
    solitaire.newGame();
  }
  /** @param {string} id @returns {void} */
  command(id) {
    if (id === "new") this.deal();
    else if (id === "undo") solitaire.undo();
    else if (id === "menu") this.menu.value = true;
  }
  /** @returns {{ id: string, label: string, checked?: boolean }[]} */
  menuItems() {
    return [
      { id: "draw1", label: t("solitaire.drawOne"), checked: solitaire.draw.value === 1 },
      { id: "draw3", label: t("solitaire.drawThree"), checked: solitaire.draw.value === 3 },
      { id: "cardsClassic", label: t("solitaire.cardsClassic"), checked: solitaire.cardTheme.value === "classic" },
      { id: "cardsCarlos", label: t("solitaire.cardsCarlos"), checked: solitaire.cardTheme.value === "carlos" },
      { id: "winnable", label: t("solitaire.winnable"), checked: solitaire.winnable.value },
      { id: "stats", label: t("solitaire.statistics") },
      { id: "help", label: t("solitaire.howTo") },
    ];
  }
  /** @param {string} id @returns {void} */
  pick(id) {
    if (id === "draw1") solitaire.setDraw(1);
    else if (id === "draw3") solitaire.setDraw(3);
    else if (id === "cardsClassic") solitaire.setCards("classic");
    else if (id === "cardsCarlos") solitaire.setCards("carlos");
    else if (id === "winnable") solitaire.setWinnable(!solitaire.winnable.value);
    else if (id === "stats") {
      this.menu.value = false;
      this.statsOpen.value = true;
    } else if (id === "help") {
      this.menu.value = false;
      this.helpOpen.value = true;
    }
  }
  /** @returns {{ label: string, value: string }[]} */
  statFigures() {
    const stats = solitaire.stats.value;
    return [
      { label: t("solitaire.won"), value: String(stats.won) },
      { label: t("solitaire.played"), value: String(stats.played) },
      { label: t("solitaire.bestTime"), value: stats.best > 0 ? formatClock(stats.best) : t("solitaire.none") },
    ];
  }
  /** @returns {{ label: string, value: string }[]} */
  winFigures() {
    const stats = solitaire.stats.value;
    return [
      { label: t("solitaire.time"), value: formatClock(solitaire.elapsed.value) },
      { label: t("solitaire.movesLabel"), value: String(solitaire.moves.value) },
      { label: t("solitaire.best"), value: stats.best > 0 ? formatClock(stats.best) : t("solitaire.none") },
    ];
  }
  /** @returns {{ id: string, label: string, primary?: boolean }[]} */
  winActions() {
    return [
      { id: "new", label: t("solitaire.playAgain"), primary: true },
      { id: "share", label: t("solitaire.shareWin") },
      { id: "stats", label: t("solitaire.statistics") },
    ];
  }
  /** @param {string} id @returns {Promise<void>} */
  async winAction(id) {
    if (id === "new") {
      this.shareNote.value = "";
      solitaire.newGame();
    } else if (id === "stats") this.statsOpen.value = true;
    else if (id === "share") {
      const result = await solitaire.shareWin();
      this.shareNote.value = t(result === "copied" ? "solitaire.linkCopied" : result === "shared" ? "solitaire.shared" : "solitaire.shareFailed");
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
      solitaire.cancelPick();
      this.closeOverlays();
      return;
    }
    if (this.menu.value || this.statsOpen.value || this.helpOpen.value) return;
    if ((event.ctrlKey || event.metaKey) && key === "z") {
      event.preventDefault();
      solitaire.undo();
      return;
    }
    if (key === "z") solitaire.undo();
    else if (key === "n") this.deal();
    else if (key === " " || key === "d") {
      event.preventDefault();
      solitaire.drawMove();
    } else if (key === "a") {
      event.preventDefault();
      solitaire.safeCards();
    } else if (key === "enter") {
      event.preventDefault();
      solitaire.enter();
    } else if (key === "arrowleft" || key === "arrowup") {
      event.preventDefault();
      this.setAttribute("data-keyboard", "");
      solitaire.moveFocus(-1);
    } else if (key === "arrowright" || key === "arrowdown") {
      event.preventDefault();
      this.setAttribute("data-keyboard", "");
      solitaire.moveFocus(1);
    }
  }

  render() {
    const moves = solitaire.moves.value;
    const won = solitaire.won.value;
    const help = ["help1", "help2", "help3", "help4", "help5", "help6"].map((key) => t("solitaire." + key));
    return html`
      <main class="app">
        <games-bar
          .name=${t("solitaire.eyebrow")}
          .stat=${moves + " " + t("solitaire.moves")}
          .clock=${formatClock(solitaire.elapsed.value)}
          ?undo=${true}
          ?undoEnabled=${solitaire.undoCount.value > 0 && !won}
          .newLabel=${t("solitaire.new")}
          .undoLabel=${t("solitaire.undo")}
          .menuLabel=${t("solitaire.menu")}
          @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.command(event.detail.id)}
        ></games-bar>
        <section class="table">
          <solitaire-board></solitaire-board>
          <games-cascade
            ?active=${won && !solitaire.revealWin.value}
            .anchors=${this.anchors()}
            .cardWidth=${this._cardW}
            .cardHeight=${this._cardH}
            .theme=${solitaire.cardTheme.value}
            @finished=${() => solitaire.cascadeFinished()}
          ></games-cascade>
        </section>
        ${solitaire.paused.value ? html`<div class="paused">${t("solitaire.paused")}</div>` : nothing}
        ${solitaire.finishReady.value && !won
          ? html`<button class="finish" ?disabled=${solitaire.finishing.value} @click=${() => solitaire.finishGame()}>${t("solitaire.finish")}</button>`
          : nothing}
        <games-menu
          ?open=${this.menu.value}
          .title=${t("solitaire.menu")}
          .items=${this.menuItems()}
          @pick=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.pick(event.detail.id)}
          @close=${() => { this.menu.value = false; }}
        ></games-menu>
        <games-win
          ?open=${won && solitaire.revealWin.value}
          .title=${t("solitaire.wonTitle")}
          .subtitle=${t("solitaire.wonSub")}
          .figures=${this.winFigures()}
          .actions=${this.winActions()}
          .note=${this.shareNote.value}
          @action=${(/** @type {CustomEvent<{ id: string }>} */ event) => void this.winAction(event.detail.id)}
        ></games-win>
        <games-stats
          ?open=${this.statsOpen.value}
          .title=${t("solitaire.statsTitle")}
          .figures=${this.statFigures()}
          .closeLabel=${t("solitaire.close")}
          @close=${() => { this.statsOpen.value = false; }}
        ></games-stats>
        <games-help
          ?open=${this.helpOpen.value}
          .title=${t("solitaire.helpTitle")}
          .steps=${help}
          .closeLabel=${t("solitaire.close")}
          @close=${() => { this.helpOpen.value = false; }}
        ></games-help>
      </main>
    `;
  }
}

View.register("solitaire-root", SolitaireRoot);
