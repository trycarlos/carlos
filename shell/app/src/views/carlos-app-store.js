import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPullToRefresh } from "@lightstart/components/mixins/pull-to-refresh.js";
import store from "../controllers/store.js";
import windows from "../controllers/windows.js";
import device from "../controllers/device.js";
import system from "../controllers/system.js";
import { STORE_PLACES, shelves } from "../lib/store.js";

const StoreAppBase = View.createClass("carlos-app-store", {
  mixins: [withPullToRefresh({ enabled: "pullable" })],
});

class StoreApp extends StoreAppBase {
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
    this.$own(windows.onBack("store", () => store.back()));
    const vibrate = () => { void device.vibrate("tap"); };
    this.addEventListener("ready", vibrate);
    this.$own(() => this.removeEventListener("ready", vibrate));
    void store.enter();
  }

  render() {
    const catalogue = store.catalogue.value;
    const groups = shelves(catalogue?.apps ?? []);
    const place = store.place.value;
    const selected = store.category.value;
    const app = store.app.value;
    const placeTitle = STORE_PLACES.find((entry) => entry.id === place)?.title ?? place;
    return html`<div class="store-app" data-place=${place}>
      <aside class="store-nav" aria-label=${t("store.nav.aria")}>
        <div class="store-nav-eyebrow">${t("store.nav.eyebrow")}</div>
        <div class="store-nav-items">
          ${STORE_PLACES.map((item) => html`<button type="button" class=${"store-nav-item" + (item.id === place && selected === null ? " on" : "")}
            data-place=${item.id} @click=${() => store.setPlace(/** @type {"discover" | "categories" | "installed"} */ (item.id))}>
            <lc-icon name=${"os-" + item.icon} size="17"></lc-icon>
            <span>${item.title}</span>
          </button>`)}
        </div>
        <div class="store-nav-label">${t("store.nav.categories")}</div>
        <div class="store-nav-items">
          ${groups.map((group) => html`<button type="button" class=${"store-nav-item" + (place === "categories" && selected === group.label ? " on" : "")}
            data-category=${group.label} @click=${() => store.setCategory(group.label)}>
            <lc-icon name="os-gridview" size="17"></lc-icon>
            <span>${group.label}</span>
          </button>`)}
        </div>
      </aside>
      <main class="store-main">
        ${this._indicator()}
        ${app === null ? html`
          <div class="store-head">
            <div class="store-head-left">
              <div class="store-eyebrow">${t("store.nav.eyebrow")}</div>
              <lc-segmented class="pivots store-pivots" block aria-label=${t("store.nav.aria")}
                .options=${STORE_PLACES.map((item) => ({ value: item.id, label: item.label }))}
                value=${place}
                @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => store.setPlace(/** @type {"discover" | "categories" | "installed"} */ (event.detail.value))}></lc-segmented>
              <h1 class="store-headline">${placeTitle}</h1>
            </div>
            <lc-search class="store-field" .query=${store.query.value} placeholder=${t("store.search.placeholder")}
              aria-label=${t("store.search.aria")} spellcheck="false"
              @search-input=${(/** @type {CustomEvent<string>} */ event) => store.setQuery(event.detail)}></lc-search>
          </div>` : nothing}
        ${app !== null
          ? html`<carlos-store-app-page></carlos-store-app-page>`
          : place === "installed"
            ? html`<carlos-store-installed></carlos-store-installed>`
            : place === "categories"
              ? html`<carlos-store-categories></carlos-store-categories>`
              : html`<carlos-store-discover></carlos-store-discover>`}
      </main>
      <carlos-store-install></carlos-store-install>
      <carlos-store-addsite></carlos-store-addsite>
    </div>`;
  }
}

View.register("carlos-app-store", StoreApp);
