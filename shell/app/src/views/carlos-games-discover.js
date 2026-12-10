import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import games from "../controllers/games.js";
import store from "../controllers/store.js";

class GamesDiscover extends View {
  /** @type {IntersectionObserver | null} */
  _observer = null;
  /** @type {Map<Element, number>} */
  _ratios = new Map();
  /** @type {WeakSet<Element>} */
  _seen = new WeakSet();

  connected() {
    this._observer = new IntersectionObserver((entries) => this._intersect(entries), { threshold: [0, 0.5, 0.6, 0.75, 1] });
    this.$own(() => {
      this._observer?.disconnect();
      this._observer = null;
      games.setPreview(null);
    });
    return null;
  }

  updated() {
    const observer = this._observer;
    if (observer === null) return;
    for (const card of this.querySelectorAll("carlos-games-card")) {
      if (this._seen.has(card)) continue;
      this._seen.add(card);
      observer.observe(card);
    }
  }

  /** @param {IntersectionObserverEntry[]} entries */
  _intersect(entries) {
    for (const entry of entries) this._ratios.set(entry.target, entry.intersectionRatio);
    let chosen = "";
    let best = 0;
    for (const [target, ratio] of this._ratios) {
      if (!(target instanceof HTMLElement) || !target.isConnected || ratio < 0.6) continue;
      const app = /** @type {{ app?: { id: string } | null }} */ (/** @type {unknown} */ (target)).app;
      if (ratio > best && app !== null && app !== undefined) {
        best = ratio;
        chosen = app.id;
      }
    }
    games.setPreview(chosen.length > 0 ? chosen : null);
  }

  render() {
    const catalogue = store.catalogue.value;
    if (catalogue === null)
      return html`<div class="games-page"><lc-empty-state description=${store.loading.value ? t("games.loading") : store.error.value}></lc-empty-state></div>`;
    const list = games.catalogueGames.value;
    if (list.length === 0)
      return html`<div class="games-page"><lc-empty-state description=${t("games.discover.empty")}></lc-empty-state></div>`;
    return html`<div class="games-feed">
      ${list.map((app) => html`<carlos-games-card .app=${app}></carlos-games-card>`)}
      ${list.length === 0 ? nothing : html`<div class="games-feed-end">${t("games.discover.end")}</div>`}
    </div>`;
  }
}

View.register("carlos-games-discover", GamesDiscover);
