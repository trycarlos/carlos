import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import store from "../controllers/store.js";
import { shelves } from "../lib/store.js";

class StoreCategories extends View {
  render() {
    const catalogue = store.catalogue.value;
    const groups = shelves(store.shown.value);
    const selected = store.category.value;
    if (selected === null)
      return html`<div class="store-page">
        ${groups.length === 0
          ? html`<lc-empty-state description=${catalogue === null ? (store.loading.value || store.error.value.length === 0 ? t("store.looking") : store.error.value) : t("store.noCategories")}></lc-empty-state>`
          : html`<div class="store-categories">${groups.map((group) => html`
            <button type="button" class="store-category" data-category=${group.label} @click=${() => store.setCategory(group.label)}>
              <span class="store-category-name">${group.label}</span>
              <span class="store-category-count">${String(group.apps.length)}</span>
            </button>`)}</div>`}
      </div>`;
    const group = groups.find((entry) => entry.label === selected) ?? null;
    return html`<div class="store-page">
      <button type="button" class="store-backcats" @click=${() => store.setCategory(null)}>
        <lc-icon name="os-left" size="18"></lc-icon>${t("store.allCategories")}
      </button>
      <div class="store-eyebrow">${selected}</div>
      ${group === null
        ? html`<lc-empty-state description=${t("store.noAppsIn", { category: selected })}></lc-empty-state>`
        : html`<div class="store-row">${group.apps.map((app) => html`<carlos-store-tile .app=${app}></carlos-store-tile>`)}</div>`}
    </div>`;
  }
}

View.register("carlos-store-categories", StoreCategories);
