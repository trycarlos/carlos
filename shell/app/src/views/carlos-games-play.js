import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import games from "../controllers/games.js";

class GamesPlay extends View {
  render() {
    const list = games.playGames.value;
    if (list.length === 0)
      return html`<div class="games-page games-play">
        <lc-empty-state .title=${t("games.play.emptyTitle")} .description=${t("games.play.empty")}></lc-empty-state>
        <button type="button" class="games-btn primary" data-action="discover" @click=${() => games.setPlace("discover")}>${t("games.play.discover")}</button>
      </div>`;
    return html`<div class="games-page games-play">
      <div class="games-eyebrow games-play-label">${t("games.play.yours")}</div>
      <div class="games-grid">
        ${list.map((app, index) => html`<carlos-games-tile .app=${app} ?large=${index === 0}></carlos-games-tile>`)}
      </div>
      ${list.length === 0 ? nothing : html`<div class="games-play-count">${t("games.play.count", { count: list.length })}</div>`}
    </div>`;
  }
}

View.register("carlos-games-play", GamesPlay);
