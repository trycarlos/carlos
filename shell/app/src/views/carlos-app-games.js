import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPullToRefresh } from "@lightstart/components/mixins/pull-to-refresh.js";
import games from "../controllers/games.js";
import windows from "../controllers/windows.js";
import device from "../controllers/device.js";
import store from "../controllers/store.js";
import system from "../controllers/system.js";

const PLACES = Object.freeze([
  { id: "play", labelKey: "games.nav.play", fallback: "Play" },
  { id: "discover", labelKey: "games.nav.discover", fallback: "Discover" },
]);

/** @param {{ id: string, labelKey: string, fallback: string }} place @returns {string} */
const labelOf = (place) => {
  const value = t(place.labelKey);
  return value === place.labelKey ? place.fallback : value;
};

const GamesAppBase = View.createClass("carlos-app-games", {
  mixins: [withPullToRefresh({ enabled: "pullable" })],
});

class GamesApp extends GamesAppBase {
  static $trackRender = true;
  static $methodHooks = true;

  get pullable() {
    return system.mode.value === "phone";
  }

  async onRefresh() {
    await store.refresh();
  }

  _indicator() {
    const pull = /** @type {{ pullY: number, refreshing: boolean }} */ (/** @type {unknown} */ (this));
    return html`<lc-pull-indicator variant="line" .pull=${pull.pullY} ?refreshing=${pull.refreshing}></lc-pull-indicator>`;
  }

  connected() {
    this.$own(windows.onBack("games", () => games.back()));
    const vibrate = () => { void device.vibrate("tap"); };
    this.addEventListener("ready", vibrate);
    this.$own(() => this.removeEventListener("ready", vibrate));
    void games.enter();
    return null;
  }

  render() {
    const place = games.place.value;
    const app = games.app.value;
    const query = games.query.value.trim();
    const title = labelOf(PLACES.find((entry) => entry.id === place) ?? PLACES[0]);
    return html`<div class="games-app" data-place=${place}>
      <aside class="games-nav" aria-label=${t("games.nav.aria")}>
        <div class="games-nav-eyebrow">${t("games.eyebrow")}</div>
        <div class="games-nav-items">
          ${PLACES.map((item) => html`<button type="button" class=${"games-nav-item" + (item.id === place && app === null ? " on" : "")}
            data-place=${item.id} @click=${() => games.setPlace(/** @type {"play" | "discover"} */ (item.id))}>
            <lc-icon name=${item.id === "play" ? "os-app-games" : "os-app-store"} size="17"></lc-icon>
            <span>${labelOf(item)}</span>
          </button>`)}
        </div>
      </aside>
      <main class="games-main">
        ${this._indicator()}
        <div class="games-head">
          <div class="games-head-left">
            <div class="games-eyebrow">${t("games.eyebrow")}</div>
            <lc-segmented class="pivots games-pivots" block aria-label=${t("games.nav.aria")}
              .options=${PLACES.map((item) => ({ value: item.id, label: labelOf(item) }))}
              value=${place}
              @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => games.setPlace(/** @type {"play" | "discover"} */ (event.detail.value))}></lc-segmented>
            <h1 class="games-headline">${title}</h1>
          </div>
          <lc-search class="games-field" .query=${games.query.value} placeholder=${t("games.search.placeholder")}
            aria-label=${t("games.search.aria")} spellcheck="false"
            @search-input=${(/** @type {CustomEvent<string>} */ event) => games.setQuery(event.detail)}></lc-search>
        </div>
        ${app !== null
          ? html`<carlos-games-app-page></carlos-games-app-page>`
          : query.length > 0
            ? html`<carlos-games-search></carlos-games-search>`
            : place === "discover"
              ? html`<carlos-games-discover></carlos-games-discover>`
              : html`<carlos-games-play></carlos-games-play>`}
      </main>
      <carlos-store-install></carlos-store-install>
    </div>`;
  }
}

View.register("carlos-app-games", GamesApp);
