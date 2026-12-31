import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import games from "../controllers/games.js";
import store from "../controllers/store.js";
import { hostOf } from "../lib/catalog.js";
import { isGame } from "../lib/games.js";
import { categoryOf, testedLine } from "../lib/store.js";
import { markOf } from "../lib/mark.js";

/** @import { App, Installed } from "../../../backend/contract.ts" */

/** @typedef {ReturnType<typeof html>} Template */

/**
 * @param {string} glyph
 * @param {string} label
 * @param {string} caption
 * @returns {Template}
 */
const fact = (glyph, label, caption) => html`<div class="store-fact">
  <lc-icon name=${"os-" + glyph} size="20"></lc-icon>
  <div class="store-fact-text">
    <div class="store-fact-label">${label}</div>
    <div class="store-fact-caption">${caption}</div>
  </div>
</div>`;

/** @param {App} app @returns {string} */
const sourceLine = (app) => {
  if (app.system === true) return t("store.source.carlos");
  if (app.source === "catalogue") return t("store.source.catalogue");
  if (app.source === "site") return t("store.source.site");
  if (app.source === "made") return t("store.source.made");
  if (app.source === "developer") return t("store.source.developer");
  return t("store.source.carlos");
};

class StoreAppPage extends View {
  /** @param {App} app @param {Installed | null} entry @returns {Template} */
  _action(app, entry) {
    const installing = store.isInstalling(app.id);
    if (entry !== null && store.updateFor(app.id) !== null) {
      const busy = store.isUpdating(app.id);
      return html`<div class="store-appaction">
        <button type="button" class="store-btn primary wide" data-action="update" ?disabled=${busy} @click=${() => void store.upgrade(app.id)}>
          ${busy ? html`<carlos-busy-ring ?busy=${true}><lc-icon name="os-reload" size="16"></lc-icon></carlos-busy-ring>` : nothing}
          <span>${busy ? t("store.installed.updating") : t("store.app.update")}</span>
        </button>
      </div>`;
    }
    return html`<div class="store-appaction">
      <button type="button" class="store-btn primary wide" data-action="primary" ?disabled=${installing} @click=${() => {
        if (entry !== null) store.openInstalled(app.id);
        else store.openSheet(app, null);
      }}>
        ${installing ? html`<carlos-busy-ring ?busy=${true}><lc-icon name="os-download" size="16"></lc-icon></carlos-busy-ring>` : nothing}
        <span>${installing ? t("store.app.installing") : entry !== null ? t("store.app.open") : t("store.app.install")}</span>
      </button>
      ${entry?.source === "developer" && app.source === "catalogue" ? html`<button type="button" class="store-btn wide" data-action="store-version" ?disabled=${installing} @click=${() => store.openSheet(app, null)}>${t("store.app.useStores")}</button>` : nothing}
      ${entry === null || !isGame(app) ? nothing : html`<button type="button" class="store-btn wide" data-action="open-in-games" @click=${() => games.openInGames(app)}>${t("store.app.openInGames")}</button>`}
    </div>`;
  }

  render() {
    const app = store.app.value;
    if (app === null) return nothing;
    const entry = store.installedFor(app.id);
    const icon = markOf(app);
    const host = hostOf(app.entry);
    const tested = testedLine(app);
    const category = categoryOf(app);
    return html`<div class="store-app-page">
      <div class=${"store-apphead" + (icon.ink ? " ink" : "")} style=${"background:" + icon.color}>
        <span class="store-apphead-glyph"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>
        <div class="store-apphead-name">${app.name}</div>
        <div class="store-apphead-cap">${[host, category].filter((part) => part.length > 0).join(" · ")}</div>
        ${this._action(app, entry)}
      </div>
      <div class="store-appbody">
        ${this._action(app, entry)}
        ${app.source === "developer"
          ? html`<div class="store-appdesc" style="color:var(--color-warning)">${t("store.app.developerBuild")}</div>`
          : nothing}
        <div class="store-appdesc">${app.description}</div>
        <div class="store-facts">
          ${app.adapter === null ? nothing : fact("phone", t("store.app.phoneLayout"), t("store.app.phoneLayoutCaption"))}
          ${app.layouts.includes("desktop") ? nothing : fact("phone", t("store.app.madeForPhones"), t("store.app.madeForPhonesCaption"))}
          ${app.layouts.includes("phone") ? nothing : fact("max", t("store.app.madeForDesktops"), t("store.app.madeForDesktopsCaption"))}
          ${app.uses.includes("notifications") ? fact("message", t("store.app.notifications"), t("store.app.notificationsCaption")) : nothing}
          ${tested.length === 0 ? nothing : fact("shield", t("store.app.tested"), tested)}
          ${fact("github", t("store.app.from"), sourceLine(app))}
        </div>
      </div>
    </div>`;
  }
}

View.register("carlos-store-app-page", StoreAppPage);
