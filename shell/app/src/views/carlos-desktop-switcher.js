import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import apps from "../controllers/apps.js";
import shortcuts from "../controllers/shortcuts.js";
import system from "../controllers/system.js";
import { appById } from "../lib/apps.js";

/** @import { Win } from "../controllers/windows.js" */

class DesktopSwitcherView extends View {
  connected() {
    this.classList.add("desk-switcher");
    this.tabIndex = -1;
    this.hidden = true;
  }

  updated() {
    const on = shortcuts.switching.value && system.size.value !== "compact";
    this.hidden = !on;
    if (on && document.activeElement !== this) this.focus();
  }

  /** @param {Win} win */
  mark(win) {
    const record = apps.appOfWindow(win.id);
    if (record !== null) return html`<carlos-app-mark class="switcher-mark" .app=${record}></carlos-app-mark>`;
    const app = appById(win.id);
    if (app !== null) return html`<carlos-app-mark class="switcher-mark" .app=${app}></carlos-app-mark>`;
    return html`<span class=${"app-icon small " + win.id}><lc-icon name=${"os-app-" + win.id}></lc-icon></span>`;
  }

  /** @param {Win} win @param {number} index @param {number} selected */
  item(win, index, selected) {
    return html`
      <button type="button" class=${"switcher-item" + (index === selected ? " selected" : "")} title=${win.title}
        @click=${() => shortcuts.switchChoose(index)}>
        ${this.mark(win)}
        <span class="switcher-name">${win.title}</span>
      </button>
    `;
  }

  render() {
    const selected = shortcuts.index.value;
    return html`
      <div class="switcher-row" role="listbox" aria-label=${t("home.desktop.switcher")}>
        ${shortcuts.targets.value.length === 0 ? nothing : shortcuts.targets.value.map((win, index) => key(win.id, this.item(win, index, selected)))}
      </div>
    `;
  }
}

View.register("carlos-desktop-switcher", DesktopSwitcherView);
