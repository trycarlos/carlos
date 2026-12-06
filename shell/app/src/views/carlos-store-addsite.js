import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import store from "../controllers/store.js";

class StoreAddSite extends View {
  render() {
    if (!store.addSiteOpen.value) return nothing;
    return html`<carlos-sheet ?open=${true} ?grip=${true}
      title=${t("store.addSite.title")}
      caption=${t("store.addSite.caption")}
      @close=${() => store.closeAddSite()}>
      <lc-input class="store-input" type="url" placeholder=${t("store.addSite.placeholder")} aria-label=${t("store.addSite.aria")} .value=${store.addSiteText.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => store.setAddSiteText(event.detail.value)}
        @keydown=${(/** @type {KeyboardEvent} */ event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          void store.addSite(store.addSiteText.value);
        }}></lc-input>
      ${store.error.value.length === 0 ? nothing : html`<div class="store-error">${store.error.value}</div>`}
      <div slot="actions" class="store-sheet-actions">
        <button type="button" class="store-btn" @click=${() => store.closeAddSite()}>${t("store.addSite.cancel")}</button>
        <button type="button" class="store-btn primary" @click=${() => void store.addSite(store.addSiteText.value)}>${t("store.addSite.add")}</button>
      </div>
    </carlos-sheet>`;
  }
}

View.register("carlos-store-addsite", StoreAddSite);
