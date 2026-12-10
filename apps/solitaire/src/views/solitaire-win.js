/**
 * @file The short celebration when every card is home: a cascade of square cards, the time, the
 * moves and the best, and one button back to a new deal. The cascade is still with reduced motion.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import solitaire from "../controllers/solitaire.js";

const CASCADE = ["S13", "H12", "D11", "C10", "S09", "H08", "D07", "C06", "S05", "H04", "D03", "C02"];

class SolitaireWin extends View {
  share = signal("");

  /** @returns {Promise<void>} */
  async shareWin() {
    const result = await solitaire.shareWin();
    this.share.value = t(result === "copied" ? "solitaire.linkCopied" : result === "shared" ? "solitaire.shared" : "solitaire.shareFailed");
  }

  render() {
    if (!solitaire.won.value) return nothing;
    const stats = solitaire.stats.value;
    return html`
      <div class="scrim win-scrim">
        <div class="cascade" aria-hidden="true">
          ${CASCADE.map((code, index) => html`<span class="fall ${index % 2 === 0 ? "red" : "dark"}" style="--i:${index};">${code}</span>`)}
        </div>
        <section class="win-panel" role="dialog" aria-label=${t("solitaire.wonTitle")}>
          <div class="win-mark">\u2660</div>
          <h2>${t("solitaire.wonTitle")}</h2>
          <p>${t("solitaire.wonSub")}</p>
          <dl class="stats">
            <div><dt>${t("solitaire.time")}</dt><dd>${clock(solitaire.elapsed.value)}</dd></div>
            <div><dt>${t("solitaire.movesLabel")}</dt><dd>${solitaire.moves.value}</dd></div>
            <div><dt>${t("solitaire.best")}</dt><dd>${stats.best > 0 ? clock(stats.best) : t("solitaire.none")}</dd></div>
          </dl>
          <button type="button" class="menu-item" @click=${() => solitaire.newGame()}>${t("solitaire.playAgain")}</button>
          <button type="button" class="menu-item" @click=${() => void this.shareWin()}>${t("solitaire.shareWin")}</button>
          ${this.share.value.length > 0 ? html`<p class="share-note">${this.share.value}</p>` : nothing}
        </section>
      </div>
    `;
  }
}

View.register("solitaire-win", SolitaireWin);
