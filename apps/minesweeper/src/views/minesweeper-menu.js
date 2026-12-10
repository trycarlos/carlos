/**
 * @file The game's menu: the three levels, question marks, the statistics by level, and how to
 * play, in a small solid panel over the board.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import { LEVELS } from "../lib/minesweeper.js";
import minesweeper from "../controllers/minesweeper.js";

class MinesweeperMenu extends View.props({ open: T.boolean({ defaultValue: false }) }) {
  panel = signal("menu");
  _wasOpen = false;

  updated() {
    if (this.open && !this._wasOpen) this.panel.value = "menu";
    this._wasOpen = this.open;
  }

  /** @param {import("@lightstart/light/html").HandlerEvent} event @returns {void} */
  ground(event) {
    if (event.target === event.currentTarget) this.$emit("close");
  }

  /** @param {string} id @returns {void} */
  choose(id) {
    minesweeper.setLevel(/** @type {import("../lib/minesweeper.js").LevelId} */ (id));
    this.$emit("close");
  }

  render() {
    if (!this.open) return html``;
    const panel = this.panel.value;
    const stats = minesweeper.stats.value;
    const ids = /** @type {import("../lib/minesweeper.js").LevelId[]} */ (Object.keys(LEVELS));
    const help = ["help1", "help2", "help3", "help4", "help5", "help6"];
    return html`
      <div class="scrim menu-scrim" @click=${(event) => this.ground(event)}>
        <section class="menu-panel" role="dialog" aria-label=${t("minesweeper.menu")}>
          ${panel === "menu" ? html`
            <div class="menu-row">
              ${ids.map((id) => html`
                <button class="menu-item ${minesweeper.level.value === id ? "on" : ""}" @click=${() => this.choose(id)}>${t("minesweeper." + id)}</button>
              `)}
            </div>
            <button class="menu-item wide ${minesweeper.questions.value ? "on" : ""}" @click=${() => minesweeper.setQuestions(!minesweeper.questions.value)}>${t("minesweeper.questions")}</button>
            <button class="menu-item wide" @click=${() => { this.panel.value = "stats"; }}>${t("minesweeper.statistics")}</button>
            <button class="menu-item wide" @click=${() => { this.panel.value = "help"; }}>${t("minesweeper.howTo")}</button>
            <button class="menu-item quiet" @click=${() => this.$emit("close")}>${t("minesweeper.close")}</button>
          ` : panel === "stats" ? html`
            <h2>${t("minesweeper.statsTitle")}</h2>
            <div class="stats-levels">
              ${ids.map((id) => html`
                <div class="stats-level">
                  <h3>${t("minesweeper." + id)}</h3>
                  <dl class="stats">
                    <div><dt>${t("minesweeper.won")}</dt><dd>${stats[id].won}</dd></div>
                    <div><dt>${t("minesweeper.played")}</dt><dd>${stats[id].played}</dd></div>
                    <div><dt>${t("minesweeper.bestTime")}</dt><dd>${stats[id].best > 0 ? clock(stats[id].best) : t("minesweeper.none")}</dd></div>
                    <div><dt>${t("minesweeper.streak")}</dt><dd>${stats[id].streak}</dd></div>
                  </dl>
                </div>
              `)}
            </div>
            <button class="menu-item quiet" @click=${() => this.$emit("close")}>${t("minesweeper.close")}</button>
          ` : html`
            <h2>${t("minesweeper.helpTitle")}</h2>
            <ul class="help">${help.map((key) => html`<li>${t("minesweeper." + key)}</li>`)}</ul>
            <button class="menu-item quiet" @click=${() => this.$emit("close")}>${t("minesweeper.close")}</button>
          `}
        </section>
      </div>
    `;
  }
}

View.register("minesweeper-menu", MinesweeperMenu);
