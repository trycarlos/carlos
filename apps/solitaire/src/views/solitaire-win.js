/**
 * @file The victory panel after the cascade has run: the time, the moves and the best, and the
 * buttons for a new deal and for sharing the win.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import solitaire from "../controllers/solitaire.js";

class SolitaireWin extends View {
  share = signal("");

  /** @returns {Promise<void>} */
  async shareWin() {
    const result = await solitaire.shareWin();
    this.share.value = t(result === "copied" ? "solitaire.linkCopied" : result === "shared" ? "solitaire.shared" : "solitaire.shareFailed");
  }

  render() {
    if (!solitaire.won.value || !solitaire.revealWin.value) return nothing;
    const stats = solitaire.stats.value;
    return html`
      <div class="scrim win-scrim">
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
