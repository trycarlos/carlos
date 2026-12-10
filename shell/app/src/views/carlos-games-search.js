import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import games from "../controllers/games.js";
import { factsOf, matchGames } from "../lib/games.js";

/** @import { App } from "../../../contract.ts" */

class GamesSearch extends View {
  /** @returns {App[]} */
  _all() {
    const list = [...games.catalogueGames.value];
    for (const installed of games.playGames.value) if (!list.some((app) => app.id === installed.id)) list.push(installed);
    return list;
  }

  /** @param {App} app */
  _row(app) {
    const installed = games.installedFor(app.id);
    const facts = app.game === undefined ? [] : factsOf(app.game);
    return html`<div class="games-srow" data-game-id=${app.id}>
      <carlos-app-mark class="games-srow-mark" .app=${app}></carlos-app-mark>
      <button type="button" class="games-srow-main" @click=${() => games.openApp(app)}>
        <span class="games-srow-name">${app.name}</span>
        <span class="games-srow-facts">${facts.join(" · ")}</span>
      </button>
      <button type="button" class="games-btn primary small" @click=${() => games.play(app)}>${installed === null ? t("games.card.install") : t("games.card.play")}</button>
    </div>`;
  }

  render() {
    const query = games.query.value.trim();
    const found = matchGames(query, this._all());
    return html`<div class="games-page games-search">
      <div class="games-eyebrow">${t("games.search.results")}</div>
      ${found.length === 0
        ? html`<lc-empty-state description=${t("games.search.none", { query })}></lc-empty-state>`
        : html`<div class="games-srows">${found.map((app) => this._row(app))}</div>`}
      ${found.length === 0 ? nothing : html`<div class="games-search-note">${t("games.search.note")}</div>`}
    </div>`;
  }
}

View.register("carlos-games-search", GamesSearch);
