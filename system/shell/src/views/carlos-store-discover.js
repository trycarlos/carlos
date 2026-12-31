import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import store from "../controllers/store.js";
import { matchApps, shelves, weekPick } from "../lib/store.js";
import { markOf } from "../lib/mark.js";

/** @import { App } from "../../../backend/contract.ts" */

/** @param {App} app */
const tile = (app) => html`<carlos-store-tile .app=${app}></carlos-store-tile>`;

class StoreDiscover extends View {
  /** @param {App} app */
  _hero(app) {
    const icon = markOf(app);
    return html`<button type="button" class=${"store-hero" + (icon.ink ? " ink" : "")} style=${"background:" + icon.color}
      data-app-id=${app.id} @click=${() => store.openApp(app)}>
      <span class="store-hero-art"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>
      <span class="store-eyebrow">${t("store.week")}</span>
      <span class="store-hero-name">${app.name}</span>
      <span class="store-hero-caption">${app.description}</span>
    </button>`;
  }

  render() {
    const catalogue = store.catalogue.value;
    const apps = catalogue?.apps ?? [];
    const query = store.query.value.trim();
    if (query.length > 0) {
      const found = matchApps(query, store.shown.value);
      return html`<div class="store-page">
        <div class="store-eyebrow">${t("store.results")}</div>
        ${found.length === 0
          ? html`<lc-empty-state description=${t("store.noMatch", { query })}></lc-empty-state>`
          : html`<div class="store-row">${found.map(tile)}</div>`}
      </div>`;
    }
    if (catalogue === null)
      return html`<div class="store-page"><lc-empty-state description=${store.loading.value ? t("store.looking") : store.error.value}></lc-empty-state></div>`;
    if (apps.length === 0) return html`<div class="store-page"><lc-empty-state description=${t("store.emptyCatalogue")}></lc-empty-state></div>`;
    const pick = weekPick(apps);
    return html`<div class="store-page">
      ${catalogue.offline ? html`<div class="store-offline">
        <span>${t("store.offline.note")}</span>
        <button type="button" class="store-btn small" @click=${() => void store.refresh()}>${t("store.offline.refresh")}</button>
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
