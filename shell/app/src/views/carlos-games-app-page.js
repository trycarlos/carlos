import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import games from "../controllers/games.js";
import { factsOf } from "../lib/games.js";
import { markOf } from "../lib/mark.js";

class GamesAppPage extends View {
  render() {
    const app = games.app.value;
    if (app === null) return nothing;
    const installed = games.installedFor(app.id);
    const mark = markOf(app);
    const facts = app.game === undefined ? [] : factsOf(app.game);
    const kind = app.kind === "light" ? t("games.kind.carlos") : t("games.kind.web");
    return html`<div class="games-app-page">
      <div class=${"games-apphead" + (mark.ink ? " ink" : "")} style=${"background:" + mark.color}>
        <span class="games-apphead-glyph"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>
        <div class="games-eyebrow">${kind}</div>
        <div class="games-apphead-name">${app.name}</div>
        ${facts.length === 0 ? nothing : html`<div class="games-apphead-facts">${facts.map((fact) => html`<span>${fact}</span>`)}</div>`}
      </div>
      <div class="games-appbody">
        <p class="games-appdesc">${app.description}</p>
        <button type="button" class="games-btn primary wide" data-action="play" @click=${() => games.play(app)}>
          ${installed === null ? t("games.app.install") : t("games.app.play")}
        </button>
        <button type="button" class="games-btn wide" data-action="back" @click=${() => games.closeApp()}>${t("games.app.back")}</button>
      </div>
    </div>`;
  }
}

View.register("carlos-games-app-page", GamesAppPage);
