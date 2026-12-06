import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import store from "../controllers/store.js";
import { hostOf } from "../lib/catalog.js";
import { categoryOf, testedLine } from "../lib/store.js";
import { markOf } from "../lib/mark.js";

/** @import { App } from "../../../contract.ts" */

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
  if (app.source === "catalogue") return "carlOS/apps, reviewed in the open";
  if (app.source === "site") return "Added by you in the Store";
  if (app.source === "made") return "Made by you in the Workshop";
  if (app.source === "developer") return "Developer";
  return "carlOS";
};

class StoreAppPage extends View {
  /** @param {App} app @param {boolean} installed @returns {Template} */
  _action(app, installed) {
    return html`<div class="store-appaction">
      <button type="button" class="store-btn primary wide" data-action="primary" @click=${() => {
        if (installed) store.openInstalled(app.id);
        else store.openSheet(app, null);
      }}>${installed ? "Open" : "Install"}</button>
    </div>`;
  }

  render() {
    const app = store.app.value;
    if (app === null) return nothing;
    const installed = store.installedFor(app.id) !== null;
    const icon = markOf(app);
    const host = hostOf(app.entry);
    const tested = testedLine(app);
    const category = categoryOf(app);
    return html`<div class="store-app-page">
      <div class=${"store-apphead" + (icon.ink ? " ink" : "")} style=${"background:" + icon.color}>
        <span class="store-apphead-glyph"><carlos-app-mark bare .app=${app}></carlos-app-mark></span>
        <div class="store-apphead-name">${app.name}</div>
        <div class="store-apphead-cap">${[host, category].filter((part) => part.length > 0).join(" · ")}</div>
        ${this._action(app, installed)}
      </div>
      <div class="store-appbody">
        ${this._action(app, installed)}
        ${app.source === "developer"
          ? html`<div class="store-appdesc" style="color:var(--color-warning)">Developer build: installed from an address, not reviewed or signed.</div>`
          : nothing}
        <div class="store-appdesc">${app.description}</div>
        <div class="store-facts">
          ${app.adapter === null ? nothing : fact("phone", "Phone layout", "An adapter lays it out for a phone: one pane at a time, a back button. Layout only.")}
          ${app.uses.includes("notifications") ? fact("message", "Notifications", "Alerts on its tile and in quick settings.") : nothing}
          ${tested.length === 0 ? nothing : fact("shield", "Tested", tested)}
          ${fact("github", "From", sourceLine(app))}
        </div>
      </div>
    </div>`;
  }
}

View.register("carlos-store-app-page", StoreAppPage);
