/**
 * @file The game's menu: draw one or three, the statistics, and how to play. A small solid panel
 * over the table, closed by its button, Escape or the ground.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { clock } from "../lib/format.js";
import solitaire from "../controllers/solitaire.js";

class SolitaireMenu extends View.props({ open: T.boolean({ defaultValue: false }) }) {
  panel = signal("menu");
  _wasOpen = false;

  updated() {
    if (this.open && !this._wasOpen) this.panel.value = "menu";
    this._wasOpen = this.open;
  }

  /** @param {import("@lightstart/light/html").HandlerEvent} event @returns {void} */
  ground(event) {
    if (event.target === event.currentTarget) this.$emit("close");
  }

  render() {
    if (!this.open) return html``;
    const panel = this.panel.value;
    const stats = solitaire.stats.value;
    const help = ["help1", "help2", "help3", "help4", "help5", "help6"];
    return html`
      <div class="scrim menu-scrim" @click=${(event) => this.ground(event)}>
        <section class="menu-panel" role="dialog" aria-label=${t("solitaire.menu")}>
          ${panel === "menu" ? html`
            <div class="menu-row">
              <button class="menu-item ${solitaire.draw.value === 1 ? "on" : ""}" @click=${() => solitaire.setDraw(1)}>${t("solitaire.drawOne")}</button>
              <button class="menu-item ${solitaire.draw.value === 3 ? "on" : ""}" @click=${() => solitaire.setDraw(3)}>${t("solitaire.drawThree")}</button>
            </div>
            <button class="menu-item wide" @click=${() => { this.panel.value = "stats"; }}>${t("solitaire.statistics")}</button>
            <button class="menu-item wide" @click=${() => { this.panel.value = "help"; }}>${t("solitaire.howTo")}</button>
            <button class="menu-item quiet" @click=${() => this.$emit("close")}>${t("solitaire.close")}</button>
          ` : panel === "stats" ? html`
            <h2>${t("solitaire.statsTitle")}</h2>
            <dl class="stats">
              <div><dt>${t("solitaire.won")}</dt><dd>${stats.won}</dd></div>
              <div><dt>${t("solitaire.played")}</dt><dd>${stats.played}</dd></div>
              <div><dt>${t("solitaire.bestTime")}</dt><dd>${stats.best > 0 ? clock(stats.best) : t("solitaire.none")}</dd></div>
            </dl>
            <button class="menu-item quiet" @click=${() => this.$emit("close")}>${t("solitaire.close")}</button>
          ` : html`
            <h2>${t("solitaire.helpTitle")}</h2>
            <ul class="help">${help.map((key) => html`<li>${t("solitaire." + key)}</li>`)}</ul>
            <button class="menu-item quiet" @click=${() => this.$emit("close")}>${t("solitaire.close")}</button>
          `}
        </section>
      </div>
    `;
  }
}

View.register("solitaire-menu", SolitaireMenu);
