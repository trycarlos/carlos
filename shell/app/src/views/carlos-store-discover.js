import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import store from "../controllers/store.js";
import { matchApps, shelves, weekPick } from "../lib/store.js";
import { markOf } from "../lib/mark.js";

/** @import { App } from "../../../contract.ts" */

/** @param {App} app */
const tile = (app) => html`<carlos-store-tile .app=${app}></carlos-store-tile>`;

class StoreDiscover extends View {
  /** @param {App} app */
  _hero(app) {
    const icon = markOf(app);
    return html`<button type="button" class=${"store-hero" + (icon.ink ? " ink" : "")} style=${"background:" + icon.color}
      data-app-id=${app.id} @click=${() => store.openApp(app)}>
      <span class="store-hero-art"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>
      <span class="store-eyebrow">This week</span>
      <span class="store-hero-name">${app.name}</span>
      <span class="store-hero-caption">${app.description}</span>
    </button>`;
  }

  render() {
    const catalogue = store.catalogue.value;
    const apps = catalogue?.apps ?? [];
    const query = store.query.value.trim();
    if (query.length > 0) {
      const found = matchApps(query, apps);
      return html`<div class="store-page">
        <div class="store-eyebrow">Results</div>
        ${found.length === 0
          ? html`<lc-empty-state description=${'No apps match "' + query + '".'}></lc-empty-state>`
          : html`<div class="store-row">${found.map(tile)}</div>`}
      </div>`;
    }
    if (catalogue === null)
      return html`<div class="store-page"><lc-empty-state description=${store.loading.value ? "Looking in the catalogue…" : store.error.value}></lc-empty-state></div>`;
    if (apps.length === 0) return html`<div class="store-page"><lc-empty-state description="The catalogue is empty."></lc-empty-state></div>`;
    const pick = weekPick(apps);
    return html`<div class="store-page">
      ${catalogue.offline ? html`<div class="store-offline">
        <span>The catalogue could not be checked; showing the last one checked.</span>
        <button type="button" class="store-btn small" @click=${() => void store.refresh()}>Refresh</button>
      </div>` : nothing}
      ${pick === null ? nothing : this._hero(pick)}
      <div class="store-shelves">
        ${shelves(apps).map((shelf) => html`<section class="store-shelf">
          <div class="store-eyebrow">${shelf.label}</div>
          <div class="store-row">${shelf.apps.map(tile)}</div>
        </section>`)}
      </div>
    </div>`;
  }
}

View.register("carlos-store-discover", StoreDiscover);
