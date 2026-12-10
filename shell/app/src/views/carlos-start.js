import View from "@lightstart/light";
import { attachBackdrop } from "../attach/backdrop.js";
import { element, html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import homeLook from "../controllers/home-look.js";
import look from "../controllers/look.js";
import hub from "../controllers/hub.js";
import system from "../controllers/system.js";
import start from "../controllers/start.js";
import apps from "../controllers/apps.js";
import { appById } from "../lib/apps.js";

/** @import { HomeTile } from "../lib/home.js" */
/** @import { Installed } from "../../../contract.ts" */

/** @typedef {{ name: string, app?: string, installed?: Installed }} ListEntry */

/** @param {Event} event */

class StartView extends View {
  /** @type {{ x: number, y: number } | null} */
  _drag = null;
  /** @param {PointerEvent} event */
  _down(event) {
    this._drag = { x: event.clientX, y: event.clientY };
  }

  /** @param {PointerEvent} event */
  _up(event) {
    const drag = this._drag;
    this._drag = null;
    if (drag === null) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy)) return;
    if (dx < 0) start.showList();
    else start.showTiles();
  }

  /**
   * @param {HomeTile} entry
   * @param {number} index
   */
  tile(entry, index) {
    return key(index, element("carlos-tile-" + entry.kind, {
      ".entry": entry,
      "data-cols": String(entry.cols),
      "data-steps": String(entry.steps),
      "data-priority": String(entry.priority),
    }));
  }

  /** @param {ListEntry} entry */
  mark(entry) {
    if (entry.installed !== undefined)
      return html`<carlos-app-mark slot="leading" class="app-icon" .app=${entry.installed}></carlos-app-mark>`;
    const app = entry.app === undefined ? null : appById(entry.app);
    if (app === null) return html`<span slot="leading" class="app-icon"><lc-icon name="os-globe"></lc-icon></span>`;
    return html`<carlos-app-mark slot="leading" class=${"app-icon " + app.id} .app=${app}></carlos-app-mark>`;
  }

  list() {
    let last = "";
    return start.listEntries().map((entry) => {
      const letter = entry.name.charAt(0).toUpperCase();
      const heading = letter === last ? nothing : html`<div class="letter">${letter}</div>`;
      last = letter;
      const open = () => {
        start.showTiles();
        if (entry.app !== undefined) start.launch(entry.app);
        else if (entry.installed !== undefined) void apps.launch(entry.installed.id);
      };
      return html`${heading}<lc-list-row class="app" label=${entry.name} @select=${open}>
        ${this.mark(entry)}
      </lc-list-row>`;
    });
  }

  dock() {
    const missed = start.missedCalls.value;
    const unread = hub.summary.value.apps.find((entry) => entry.id === "messages")?.count ?? 0;
    return html`
      <div class="dock4" slot="dock">
        <button type="button" class="sq" data-role="door" style="--carlos-mark:#8fdc4a" aria-label=${missed > 0 ? t("home.start.missedCall", { count: missed }) : t("home.start.phone")} @click=${() => start.launch("phone")}>
          <carlos-tile .role=${"door"} style="--carlos-tile-glyph-size:28px;--carlos-tile-glyph-inset:0"><span slot="glyph"><lc-icon name="os-phone"></lc-icon></span>${missed > 0 ? html`<span class="n">${missed}</span>` : nothing}</carlos-tile>
        </button>
        <button type="button" class="sq" data-role="door" style="--carlos-mark:#7aa7ff" aria-label=${t("home.start.browser")} @click=${() => start.launch("browser")}><carlos-tile .role=${"door"} style="--carlos-tile-glyph-size:28px;--carlos-tile-glyph-inset:0"><span slot="glyph"><lc-icon name="os-globe"></lc-icon></span></carlos-tile></button>
        <button type="button" class="sq" data-role="door" style="--carlos-mark:#4fd2c8" aria-label=${unread > 0 ? t("home.start.messagesNew", { count: unread }) : t("home.start.messages")} @click=${() => start.launch("messages")}>
          <carlos-tile .role=${"door"} style="--carlos-tile-glyph-size:28px;--carlos-tile-glyph-inset:0"><span slot="glyph"><lc-icon name="os-message"></lc-icon></span>${unread > 0 ? html`<span class="n">${unread}</span>` : nothing}</carlos-tile>
        </button>
        <button type="button" class="sq" data-role="door" style="--carlos-mark:#ff9a4d" aria-label=${t("home.start.camera")} @click=${() => start.launch("camera")}><carlos-tile .role=${"door"} style="--carlos-tile-glyph-size:28px;--carlos-tile-glyph-inset:0"><span slot="glyph"><lc-icon name="os-camera"></lc-icon></span></carlos-tile></button>
      </div>
    `;
  }

  /** @param {CustomEvent<{ unit: number, step: number, out: number }>} event */
  _layout(event) {
    const { unit, step, out } = event.detail;
    start.grid.value = { unit, step, out };
  }

  /** The home package Start shows on a phone, or null for the tiles. @returns {import("../../../contract.ts").App | null} */
  _package() {
    return system.size.value === "compact" ? homeLook.shown.value : null;
  }

  render() {
    const home = this._package();
    if (home !== null)
      return html`<carlos-component-frame component="home" .record=${home} .shown=${homeLook.shownId.value === home.id} ground=${look.packageTheme.value.ground}
        @carlos-component-frame=${(/** @type {CustomEvent<import("./carlos-component-frame.js").ComponentFrameEvent>} */ event) => {
          if (event.detail.type === "failed") homeLook.failed(home.id);
        }}></carlos-component-frame>`;
    return html`
      <div class="start-pages" @pointerdown=${(/** @type {PointerEvent} */ e) => this._down(e)} @pointerup=${(/** @type {PointerEvent} */ e) => this._up(e)} @pointercancel=${() => { this._drag = null; }}>
        <div class="start-page start-page-list"><div class="list"><div class="head">${t("home.start.allApps")}</div>${this.list()}</div></div>
        <div class="start-page start-page-tiles">
          <lc-tile-grid class="home-grid" fit columns="4" gap="6" @grid-layout=${(/** @type {CustomEvent<{ unit: number, step: number, out: number }>} */ e) => this._layout(e)}>
            ${start.tiles.value.map((entry, index) => this.tile(entry, index))}
            ${this.dock()}
          </lc-tile-grid>
        </div>
      </div>
    `;
  }

  connected() {
    this.classList.add("menu", "metro");
    this.$own(attachBackdrop(this));
  }

  updated() {
    this.classList.toggle("list-shown", start.listShown.value);
    this.classList.toggle("packaged", this._package() !== null);
  }
}

View.register("carlos-start", StartView);
