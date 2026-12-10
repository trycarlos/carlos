/**
 * @file The end of a board: a short celebration over a cleared field, or the mine that ended it,
 * with the time, the best and the streak, and a button back to a new board.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import minesweeper from "../controllers/minesweeper.js";

const CASCADE = [1, 2, 3, 4, 5, 6, 7, 8, 2, 3, 4, 5];

class MinesweeperOver extends View {
  share = signal("");

  /** @returns {Promise<void>} */
  async shareWin() {
    const result = await minesweeper.shareWin();
    this.share.value = t(result === "copied" ? "minesweeper.linkCopied" : result === "shared" ? "minesweeper.shared" : "minesweeper.shareFailed");
  }

  render() {
    const lost = minesweeper.lost.value;
    if (!minesweeper.won.value && !lost) return nothing;
    const entry = minesweeper.stats.value[minesweeper.level.value];
    if (lost)
      return html`
        <div class="scrim over-scrim">
          <section class="over-panel" role="dialog" aria-label=${t("minesweeper.lostTitle")}>
            <div class="over-mark lost-mark"><span class="glyph mine-glyph"></span></div>
            <h2>${t("minesweeper.lostTitle")}</h2>
            <p>${t("minesweeper.lostSub")}</p>
            <dl class="stats">
              <div><dt>${t("minesweeper.time")}</dt><dd>${clock(minesweeper.elapsed.value)}</dd></div>
              <div><dt>${t("minesweeper.best")}</dt><dd>${entry.best > 0 ? clock(entry.best) : t("minesweeper.none")}</dd></div>
            </dl>
            <button type="button" class="menu-item" @click=${() => minesweeper.newGame()}>${t("minesweeper.playAgain")}</button>
          </section>
        </div>
      `;
    return html`
      <div class="scrim over-scrim">
        <div class="cascade" aria-hidden="true">
          ${CASCADE.map((value, index) => html`<span class="fall" style="--i:${index};">${value}</span>`)}
        </div>
        <section class="over-panel" role="dialog" aria-label=${t("minesweeper.wonTitle")}>
          <div class="over-mark win-mark">\u2714</div>
          <h2>${t("minesweeper.wonTitle")}</h2>
          <p>${t("minesweeper.wonSub")}</p>
          <dl class="stats">
            <div><dt>${t("minesweeper.time")}</dt><dd>${clock(minesweeper.elapsed.value)}</dd></div>
            <div><dt>${t("minesweeper.best")}</dt><dd>${entry.best > 0 ? clock(entry.best) : t("minesweeper.none")}</dd></div>
            <div><dt>${t("minesweeper.streak")}</dt><dd>${entry.streak}</dd></div>
          </dl>
          <button type="button" class="menu-item" @click=${() => minesweeper.newGame()}>${t("minesweeper.playAgain")}</button>
          <button type="button" class="menu-item" @click=${() => void this.shareWin()}>${t("minesweeper.shareWin")}</button>
          ${this.share.value.length > 0 ? html`<p class="share-note">${this.share.value}</p>` : nothing}
        </section>
      </div>
    `;
  }
}

View.register("minesweeper-over", MinesweeperOver);
