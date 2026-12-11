/** @file Phone: the head with its pivots, the recents, people and keypad, and a call's details. */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";

const PIVOTS = ["recents", "people", "keypad"];

class PhoneRoot extends View {
  static $trackRender = true;

  firstUpdated() {
    this._syncSize();
  }

  updated() {
    this._syncSize();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = phone.compact.value ? "compact" : "expanded";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  render() {
    const view = phone.view.value;
    const details = phone.details.value;
    return html`
      <div class="phone-app" data-view=${view}>
        <header class="phone-head">
          <div class="phone-eyebrow">${t("phone.eyebrow")}</div>
          <nav class="phone-pivots" aria-label=${t("phone.pivotLabel")}>
            ${PIVOTS.map((id) => html`<button type="button" class=${view === id ? "pivot on" : "pivot"}
              data-pivot=${id} aria-pressed=${view === id ? "true" : "false"}
              @click=${() => phone.setView(id)}>${t("phone.pivot." + id)}</button>`)}
          </nav>
        </header>
        <main class="phone-body">
          ${view === "recents" ? html`<phone-recents></phone-recents>` : ""}
          ${view === "people" ? html`<phone-people></phone-people>` : ""}
          ${view === "keypad" ? html`<phone-keypad></phone-keypad>` : ""}
        </main>
        ${details === null ? "" : html`<phone-details .group=${details}></phone-details>`}
      </div>
    `;
  }
}

View.register("phone-root", PhoneRoot);
