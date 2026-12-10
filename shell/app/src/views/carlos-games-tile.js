import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import games from "../controllers/games.js";
import { markOf } from "../lib/mark.js";

/** @import { App } from "../../../contract.ts" */

class GamesTile extends View.props({
  app: /** @type {import("@lightstart/light/types").TypeDefinition<App | null>} */ (T.object({ attribute: false, defaultValue: null })),
  large: T.boolean({ attribute: false, defaultValue: false }),
}) {
  render() {
    const app = this.app;
    if (app === null) return nothing;
    const mark = markOf(app);
    const live = games.liveOf(app);
    return html`<button type="button" class=${"games-tile" + (this.large ? " large" : "") + (mark.ink ? " ink" : "")}
      style=${"background:" + mark.color} data-game-id=${app.id} aria-label=${app.name}
      @click=${() => games.play(app)}>
      <span class="games-tile-glyph"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>
      ${live === null ? nothing : html`<span class="games-tile-live">
        ${live.eyebrow === undefined || live.eyebrow.length === 0 ? nothing : html`<span class="games-tile-eyebrow">${live.eyebrow}</span>`}
        ${live.text.length === 0 ? nothing : html`<span class="games-tile-big">${live.text}</span>`}
        ${live.sub === undefined || live.sub.length === 0 ? nothing : html`<span class="games-tile-sub">${live.sub}</span>`}
      </span>`}
      <span class="games-tile-name">${app.name}</span>
    </button>`;
  }
}

View.register("carlos-games-tile", GamesTile);
