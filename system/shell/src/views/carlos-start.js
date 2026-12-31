import View from "@lightstart/light";
import { attachBackdrop } from "../attach/backdrop.js";
import { attachStartArrange } from "../attach/start-arrange.js";
import { element, html, key, nothing } from "@lightstart/light/html";
import { packTiles } from "@lightstart/components/utils/tile-grid.js";
import { t } from "@lightstart/i18n";
import homeLook from "../controllers/home-look.js";
import look from "../controllers/look.js";
import home from "../controllers/home.js";
import homeAdd from "../controllers/home-add.js";
import system from "../controllers/system.js";
import start, { COLUMNS } from "../controllers/start.js";
import apps from "../controllers/apps.js";
import { appById } from "../lib/apps.js";
import { foldMark, folderPage } from "./carlos-folder-parts.js";
import { doorName } from "../lib/door-name.js";

/** @import { DockApp, HomeTile } from "../lib/home.js" */

/** @typedef {import("../controllers/start.js").ListEntry} ListEntry */

/** The dock's own stroked marks, for the four a phone starts with; any other app draws its record's. @type {Readonly<Record<string, string>>} */
const DOCK_GLYPHS = Object.freeze({ phone: "phone", browser: "globe", messages: "message", camera: "camera" });

/** How far a mouse drags across Start to turn its page; a finger scrolls the pages themselves. */
const DRAG_PX = 60;

/** The gap between tiles, which the grid is given and the marked tile's frame is placed with. */
const GAP = 6;

/** What the live tiles are called. @type {Readonly<Record<string, string>>} */
const LIVE_WORDS = Object.freeze({ "tile:me": "home.add.me", "tile:messages": "home.add.messages", "tile:today": "home.add.today", "tile:player": "home.add.player", "tile:weather": "home.add.weather" });

/** @param {HomeTile} tile */
const tileName = (tile) => (Object.hasOwn(LIVE_WORDS, tile.id) ? t(LIVE_WORDS[tile.id]) : tile.door === undefined ? tile.id : doorName(tile.door));

class StartView extends View {
  /** @type {{ x: number, y: number } | null} */
  _drag = null;
  /** The place the pages were last sent to or came to rest at, so a redraw under a finger moves nothing. */
  _place = -1;
  /** How many places there were then: when a lifted tile adds or takes one, the pages do not slide. */
  _places = 0;
  _arranging = false;

  /** @param {PointerEvent} event */
  _down(event) {
    this._drag = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
  }

  /** @param {PointerEvent} event */
  _up(event) {
    const drag = this._drag;
    this._drag = null;
    if (drag === null || start.arranging.value) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) < DRAG_PX || Math.abs(dx) <= Math.abs(dy)) return;
    start.goTo(start.place() + (dx < 0 ? 1 : -1));
  }

  /** @returns {HTMLElement | null} */
  _track() {
    return this.querySelector(":scope > .start-pages");
  }

  /** From one page to the next: the screen's width, or less while the pages are stepped back. @param {HTMLElement} track */
  _pitch(track) {
    const page = /** @type {HTMLElement | null} */ (track.firstElementChild);
    return page === null ? track.clientWidth : page.getBoundingClientRect().width;
  }

  /** The foot (the dock and the pages' marks) stays put between the pages of tiles and leaves with the last one for All apps. */
  _scrolled() {
    const track = this._track();
    const foot = /** @type {HTMLElement | null} */ (this.querySelector(":scope > .start-foot"));
    if (track === null || foot === null) return;
    const over = start.arranging.value ? 0 : Math.max(0, track.scrollLeft - (start.pages.value.length - 1) * track.clientWidth);
    foot.style.transform = over > 0 ? "translateX(" + String(-over) + "px)" : "";
  }

  /** The pages came to rest: Start is where they are. */
  _rested() {
    const track = this._track();
    if (track === null || track.clientWidth === 0) return;
    this._scrolled();
    this._place = Math.round(track.scrollLeft / this._pitch(track));
    start.goTo(this._place);
  }

  /** Bring the pages to where Start is, unless they are there or on their way. @param {boolean} [atOnce] */
  _follow(atOnce = false) {
    const track = this._track();
    if (track === null || track.clientWidth === 0) return;
    const place = start.place();
    const places = track.childElementCount;
    const changed = places !== this._places && start.arranging.value;
    this._places = places;
    if (place === this._place && !atOnce && !changed) return;
    const first = this._place === -1;
    this._place = place;
    track.scrollTo({ left: place * this._pitch(track), behavior: atOnce || first || changed || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    this._scrolled();
  }

  /** @param {HomeTile} entry */
  tile(entry) {
    return key(entry.id, element("carlos-tile-" + entry.kind, {
      ".entry": entry,
      "data-cols": String(entry.cols),
      "data-steps": String(entry.steps),
      "data-id": entry.id,
      "data-slot": start.lifted.value !== null && !start.lifted.value.dock && start.lifted.value.id === entry.id ? "" : nothing,
      "data-held": this._marked(entry.id, false) ? "" : nothing,
    }));
  }

  /** @param {string} id @param {boolean} dock */
  _marked(id, dock) {
    const held = start.held.value;
    return start.arranging.value && start.lifted.value === null && held !== null && held.id === id && held.dock === dock;
  }

  /**
   * What can be done to the marked item, over it: a cross, a corner for its next size, and, for a
   * keyboard or a screen reader, a place earlier and later.
   * @param {{ id: string, name: string, dock: boolean, box: string }} item
   */
  handles({ id, name, dock, box }) {
    return key("handles", html`<div class="start-handles" role="group" aria-label=${name} style=${box}>
      <button type="button" class="start-remove" aria-label=${t("home.arrange.remove", { name })} @click=${() => void start.remove(id, dock)}><lc-icon name="os-x"></lc-icon></button>
      <button type="button" class="start-step" aria-label=${t("home.arrange.earlier", { name })} @click=${() => void start.step(id, dock, -1)}><lc-icon name="os-left"></lc-icon></button>
      <button type="button" class="start-step later" aria-label=${t("home.arrange.later", { name })} @click=${() => void start.step(id, dock, 1)}><lc-icon name="os-right"></lc-icon></button>
      ${dock || !start.resizes(id) ? nothing : html`<button type="button" class="start-resize" aria-label=${t("home.arrange.resize", { name })} @click=${() => void start.resize(id)}><i></i></button>`}
    </div>`);
  }

  /** The marked tile's handles, when it is on this page. @param {HomeTile[]} tiles */
  pageHandles(tiles) {
    const tile = tiles.find((entry) => this._marked(entry.id, false));
    if (tile === undefined) return nothing;
    const { unit, step } = start.grid.value;
    const placed = packTiles(tiles.map((entry) => ({ cols: entry.cols, steps: entry.steps, priority: 0, id: entry.id })), COLUMNS).find((entry) => entry.id === tile.id);
    if (placed === undefined) return nothing;
    const px = (/** @type {number} */ value) => String(Math.round(value * 100) / 100) + "px";
    return this.handles({
      id: tile.id,
      name: tileName(tile),
      dock: false,
      box: `left:calc(var(--layout-margin) + ${px(placed.col * (unit + GAP))});top:${px(6 + placed.row * step)};width:${px(placed.cols * (unit + GAP) - GAP)};height:${px(placed.steps * step - GAP)}`,
    });
  }

  /** The lifted item, under the finger. */
  lift() {
    const lifted = start.lifted.value;
    if (lifted === null) return nothing;
    const { unit, step } = start.grid.value;
    const size = (/** @type {number} */ cols, /** @type {number} */ steps) => `width:${String(cols * (unit + GAP) - GAP)}px;height:${String(steps * step - GAP)}px`;
    if (lifted.dock) {
      const app = home.dock.value.find((entry) => entry.door.app === lifted.id);
      return app === undefined ? nothing : html`<div class="start-lift dock4" aria-hidden="true" style=${size(1, 1)}>${this.dockApp(app, true)}</div>`;
    }
    const tile = home.tiles(start.screen.value.pages.flat().filter((item) => item.id === lifted.id))[0];
    return tile === undefined ? nothing : html`<div class="start-lift" aria-hidden="true" style=${size(tile.cols, tile.steps)}>
      <lc-tile-grid columns=${tile.cols} gap=${GAP}>${this.tile({ ...tile, id: "lifted" })}</lc-tile-grid>
    </div>`;
  }

  /** Under the pages while they are arranged: Add, what was just removed with Undo, and Done. */
  commands() {
    const removed = home.removed.value;
    const entry = removed === null ? undefined : home.tiles([{ id: removed.id }])[0];
    const said = start.failed.value ? t("home.arrange.failed") : entry === undefined ? "" : t("home.arrange.removed", { name: tileName(entry) });
    return html`<div class="start-cmds">
      <button type="button" class="start-cmd" @click=${() => this.add()}><lc-icon name="os-plus"></lc-icon>${t("home.arrange.add")}</button>
      <div class="start-said" role="status">${said}</div>
      ${removed === null ? nothing : html`<button type="button" class="start-cmd undo" @click=${() => void home.undo()}>${t("home.arrange.undo")}</button>`}
      <button type="button" class="start-cmd on" @click=${() => start.done()}><lc-icon name="os-check"></lc-icon>${t("home.arrange.done")}</button>
    </div>`;
  }

  /** The Add sheet, which puts what is chosen on the page that shows. */
  add() {
    homeAdd.placer = async (change) => {
      if (!start.arranging.peek()) return home.change(change);
      const added = await start.add(change);
      if (!added && start.failed.peek()) throw new Error("the change could not be saved");
      return added;
    };
    homeAdd.show();
  }

  /** What All apps offers for the app held in it. */
  menu() {
    const menu = start.menu.value;
    if (menu === null) return nothing;
    return html`<carlos-sheet ?open=${true} ?grip=${true} title=${menu.name} @close=${() => { start.menu.value = null; }}>
      <button slot="actions" type="button" class="start-cmd on" @click=${() => void start.togglePin(menu.id)}>${start.pinned(menu.id) ? t("home.arrange.unpin") : t("home.arrange.pin")}</button>
    </carlos-sheet>`;
  }

  /** @param {ListEntry} entry */
  mark(entry) {
    if (entry.installed !== undefined)
      return html`<carlos-app-mark slot="leading" class="app-icon" .app=${entry.installed}></carlos-app-mark>`;
    const app = entry.app === undefined ? null : appById(entry.app);
    if (app === null) return html`<span slot="leading" class="app-icon"><lc-icon name="os-globe"></lc-icon></span>`;
    return html`<carlos-app-mark slot="leading" class=${"app-icon " + app.id} .app=${app}></carlos-app-mark>`;
  }

  /** @param {ListEntry} entry */
  row(entry) {
    const open = () => {
      start.showTiles();
      start.folder.value = "";
      if (entry.app !== undefined) start.launch(entry.app);
      else if (entry.installed !== undefined) void apps.launch(entry.installed.id);
    };
    return html`<lc-list-row class="app" data-id=${entry.app ?? entry.installed?.id ?? ""} label=${entry.name} @select=${open}>${this.mark(entry)}</lc-list-row>`;
  }

  list() {
    const open = start.openFolder();
    if (open !== null) return folderPage(open, (entry) => this.row(entry), () => { start.folder.value = ""; });
    let last = "";
    return start.listEntries().map((entry) => {
      const letter = entry.name.charAt(0).toUpperCase();
      const heading = letter === last ? nothing : html`<div class="letter">${letter}</div>`;
      last = letter;
      if (entry.folder !== undefined) {
        const folder = entry.folder;
        return html`${heading}<lc-list-row class="app folder" data-id=${"folder:" + folder.id} label=${entry.name} hint=${t("folders.apps", { n: folder.entries.length })} @select=${() => start.showFolder(folder.id)}>
          ${foldMark(folder.entries)}<lc-icon slot="trailing" name="os-chevron"></lc-icon>
        </lc-list-row>`;
      }
      return html`${heading}${this.row(entry)}`;
    });
  }

  /** @param {DockApp} entry @param {boolean} [lifted] whether this is the one under the finger */
  dockApp({ door, count }, lifted = false) {
    const name = doorName(door);
    const label = count === 0 ? name : door.app === "phone" ? t("home.start.missedCall", { count }) : t("home.hub.appNew", { name, count });
    const glyph = Object.hasOwn(DOCK_GLYPHS, door.app) ? DOCK_GLYPHS[door.app] : door.glyph;
    return key(door.app, html`<button type="button" class="sq" data-role="door" data-id=${lifted ? nothing : door.app}
      data-slot=${!lifted && start.lifted.value !== null && start.lifted.value.id === door.app && (start.lifted.value.dock || start.going.value?.dock !== undefined) ? "" : nothing}
      data-held=${this._marked(door.app, true) ? "" : nothing} style=${"--carlos-mark:" + door.mark} aria-label=${label} @click=${() => start.launch(door.app)}>
      <carlos-tile .role=${"door"} style="--carlos-tile-glyph-size:28px;--carlos-tile-glyph-inset:0"><span slot="glyph">${glyph !== undefined ? html`<lc-icon name=${"os-" + glyph}></lc-icon>` : door.image !== undefined ? html`<img src=${door.image} alt="" />` : html`<b class="letter-mark">${door.text ?? ""}</b>`}</span>${count > 0 ? html`<span class="n">${count}</span>` : nothing}</carlos-tile>
    </button>`);
  }

  /** The pages' marks: one for each page of tiles and one for All apps; none while there is only one page. @param {number} pages */
  marks(pages) {
    const arranging = start.arranging.value;
    if (pages < 2 && !arranging) return nothing;
    const place = start.place();
    return html`<div class="start-marks">
      ${Array.from({ length: pages }, (_, index) => html`<button type="button" aria-label=${t("home.start.page", { n: index + 1, total: pages })} aria-current=${index === place ? "page" : nothing} @click=${() => start.goTo(index)}><i></i></button>`)}
      <button type="button" aria-label=${arranging ? t("home.arrange.newPage") : t("home.start.allApps")} aria-current=${place === pages ? "page" : nothing} @click=${() => start.goTo(pages)}><lc-icon name=${arranging ? "os-plus" : "os-list"} size="12"></lc-icon></button>
    </div>`;
  }

  /** @param {CustomEvent<{ unit: number, step: number, steps: number }>} event */
  _layout(event) {
    // Stepped back, the pages are the same ones drawn smaller: they keep the grid they had.
    if (start.arranging.value) return;
    const { unit, step, steps } = event.detail;
    const last = start.grid.peek();
    if (last.unit !== unit || last.step !== step || last.steps !== steps) start.grid.value = { unit, step, steps };
  }

  /** The home package Start shows on a phone, or null for the tiles. @returns {import("../../../backend/contract.ts").App | null} */
  _package() {
    return system.size.value === "compact" ? homeLook.shown.value : null;
  }

  render() {
    const shown = this._package();
    if (shown !== null)
      return html`<carlos-component-frame component="home" .record=${shown} .shown=${homeLook.shownId.value === shown.id} ground=${look.packageTheme.value.ground}
        @carlos-component-frame=${(/** @type {CustomEvent<import("./carlos-component-frame.js").ComponentFrameEvent>} */ event) => {
          if (event.detail.type === "failed") homeLook.failed(shown.id);
        }}></carlos-component-frame>`;
    const pages = start.pages.value;
    const { step } = start.grid.value;
    const arranging = start.arranging.value;
    const dock = start.dock.value;
    const inDock = dock.findIndex((entry) => this._marked(entry.door.app, true));
    return html`
      <div class="start-pages" style=${step > 0 ? "--carlos-start-step:" + String(step) + "px" : ""}
        @scroll=${() => this._scrolled()} @scrollend=${() => this._rested()}
        @pointerdown=${(/** @type {PointerEvent} */ e) => this._down(e)} @pointerup=${(/** @type {PointerEvent} */ e) => this._up(e)} @pointercancel=${() => { this._drag = null; }}>
        ${pages.map((tiles, index) => key(index, html`<div class="start-page start-page-tiles">
          <lc-tile-grid class="home-grid" columns=${COLUMNS} gap=${GAP} @grid-layout=${(/** @type {CustomEvent<{ unit: number, step: number, steps: number }>} */ e) => { if (index === 0) this._layout(e); }}>
            ${tiles.map((entry) => this.tile(entry))}
          </lc-tile-grid>
          ${this.pageHandles(tiles)}
        </div>`))}
        ${arranging ? key("new", html`<div class="start-page start-page-new"><span>${t("home.arrange.newPage")}</span></div>`) : key("list", html`<div class="start-page start-page-list"><div class="list"><div class="head">${t("home.start.allApps")}</div>${this.list()}</div></div>`)}
      </div>
      <div class="start-foot" style=${step > 0 ? "--carlos-start-step:" + String(step) + "px" : ""}>
        ${this.marks(pages.length)}
        <div class="dock4">${dock.map((entry) => this.dockApp(entry))}${inDock < 0 ? nothing : this.handles({ id: dock[inDock].door.app, name: doorName(dock[inDock].door), dock: true, box: `left:calc(${String(inDock)} * (100% + ${String(GAP)}px) / 4);width:calc((100% - ${String(3 * GAP)}px) / 4);top:0;height:100%` })}</div>
      </div>
      ${arranging ? html`${this.commands()}${this.lift()}` : this.menu()}
    `;
  }

  connected() {
    this.classList.add("menu", "metro");
    this.$own(attachBackdrop(this));
    this.$own(attachStartArrange(this));
    const resized = new ResizeObserver(() => this._follow(true));
    resized.observe(this);
    this.$own(() => resized.disconnect());
  }

  updated() {
    const packaged = this._package() !== null;
    this.classList.toggle("list-shown", start.listShown.value);
    this.classList.toggle("packaged", packaged);
    const arranging = !packaged && start.arranging.value;
    if (this.classList.toggle("arranging", arranging) !== this._arranging) {
      // The pages step back, or come forward, about the page that shows.
      this._arranging = arranging;
      this._follow(true);
    }
    if (packaged) this._place = -1;
    else this._follow();
  }
}

View.register("carlos-start", StartView);
