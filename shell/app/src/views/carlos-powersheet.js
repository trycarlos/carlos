import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import lock from "../controllers/lock.js";
import power from "../controllers/power.js";

/**
 * @param {string} glyph
 * @param {string} label
 * @param {string} kind
 * @param {() => void} action
 * @param {boolean} disabled
 */
const tile = (glyph, label, kind, action, disabled) => html`
  <button type="button" class=${"power-tile" + (kind.length > 0 ? " " + kind : "")} ?disabled=${disabled} @click=${action}>
    <span class="power-icon"><lc-icon name=${"os-" + (glyph)}></lc-icon></span><span class="power-label">${label}</span>
  </button>`;

class PowerSheetView extends View {
  connected() {
    this.classList.add("power-host");
    this.hidden = !power.sheet.value;
    const escape = (/** @type {KeyboardEvent} */ event) => {
      if (!power.sheet.value || event.key !== "Escape") return;
      event.preventDefault();
      power.closeSheet();
    };
    document.addEventListener("keydown", escape);
    this.$own(() => document.removeEventListener("keydown", escape));
  }

  updated() {
    if (power.sheet.value) {
      this.hidden = false;
      requestAnimationFrame(() => {
        if (power.sheet.value) this.classList.add("open");
      });
      return;
    }
    this.classList.remove("open");
    this.hidden = true;
  }

  render() {
    if (!power.sheet.value) return nothing;
    const locked = lock.locked.value;
    return html`
      <div class="power-scrim" @click=${() => power.closeSheet()}></div>
      <div class="power-card on-layer" role="dialog" aria-label=${t("shell.power.title")}>
        ${tile("lock", t("shell.power.lock"), "lock", () => { power.closeSheet(); lock.lock(); }, locked)}
        ${tile("user", t("shell.power.signOut"), "", () => void power.signOut(), locked)}
        ${tile("reload", t("shell.power.restart"), "restart", () => void power.restart(), false)}
        ${tile("power", t("shell.power.powerOff"), "danger", () => void power.powerOff(), false)}
      </div>
    `;
  }
}

View.register("carlos-powersheet", PowerSheetView);
