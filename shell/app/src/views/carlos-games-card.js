import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import games from "../controllers/games.js";
import { factsOf, firstReplay } from "../lib/games.js";
import { markOf } from "../lib/mark.js";

/** @import { App } from "../../../contract.ts" */

class GamesCard extends View.props({
  app: /** @type {import("@lightstart/light/types").TypeDefinition<App | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  render() {
    const app = this.app;
    if (app === null) return nothing;
    const installed = games.installedFor(app.id);
    const mark = markOf(app);
    const active = games.preview.value === app.id && games.hasPreview(app);
    const facts = app.game === undefined ? [] : factsOf(app.game);
    const kind = app.kind === "light" ? t("games.kind.carlos") : t("games.kind.web");
    return html`<article class="games-card" data-game-id=${app.id}>
      <div class=${"games-card-preview" + (mark.ink ? " ink" : "")} style=${"background:" + mark.color}>
        ${active
          ? html`<carlos-games-preview .app=${installed ?? app} .replay=${firstReplay(app)}></carlos-games-preview>`
          : html`<span class="games-card-art"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>`}
        <button type="button" class="games-card-cover" data-action="open" aria-label=${t("games.card.open", { name: app.name })}
          @click=${() => games.openApp(app)}></button>
      </div>
      <div class="games-card-info">
        <div class="games-eyebrow">${kind}</div>
        <h2 class="games-card-name">${app.name}</h2>
        <p class="games-card-line">${app.description}</p>
        ${facts.length === 0 ? nothing : html`<div class="games-card-facts">${facts.map((fact) => html`<span>${fact}</span>`)}</div>`}
        <div class="games-card-acts">
          <button type="button" class="games-btn primary" data-action="play" @click=${() => games.play(app)}>
            ${installed === null ? t("games.card.install") : t("games.card.play")}
          </button>
          <button type="button" class="games-btn" data-action="page" @click=${() => games.openApp(app)}>${t("games.card.page")}</button>
        </div>
      </div>
    </article>`;
  }
}

View.register("carlos-games-card", GamesCard);
