import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withClickOutside } from "@lightstart/components/mixins/click-outside.js";
import { withEscapeKey } from "@lightstart/components/mixins/escape-key.js";
import { withKeyTap } from "@lightstart/components/mixins/key-tap.js";
import browser from "../controllers/browser.js";
import clock from "../controllers/clock.js";
import desktop from "../controllers/desktop.js";
import hub from "../controllers/hub.js";
import pageScreen from "../controllers/page-screen.js";
import power from "../controllers/power.js";
import start from "../controllers/start.js";
import apps from "../controllers/apps.js";
import system from "../controllers/system.js";
import preferences from "../controllers/preferences.js";
import { appById } from "../lib/apps.js";
import { dateParts, groupByLetter, isPageScreenStart, tabLabel } from "../lib/desktop.js";
import { searchEntries } from "../lib/folders.js";
import { foldMark, folderPage } from "./carlos-folder-parts.js";
import { markOf } from "../lib/mark.js";

/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { ShellApp } from "../slots.js" */
/** @typedef {import("../controllers/start.js").ListEntry} ListEntry */

/** @typedef {{ text: string, big?: boolean, dim?: boolean, size?: string, color?: string }} LiveLine */
/** @typedef {{ wide?: boolean, tall?: boolean, ink?: boolean, color?: string, mark?: string, role?: string, glyph?: string, glyphText?: string, glyphFont?: string, glyphColor?: string, image?: string, name?: string, nameColor?: string, live?: LiveLine[], count?: string, label?: string, onClick?: () => void }} TileOptions */

const EVERYDAY = Object.freeze(["browser", "files", "people", "settings", "messages", "store", "games"]);

const StartBase = View.createClass("carlos-desktop-start", {
  mixins: [withClickOutside({ events: "pointerdown" }), withEscapeKey, withKeyTap({ key: "Meta", enabled: "_onDesktop" })],
});

class DesktopStartView extends StartBase {
  static $methodHooks = true;
  static $trackRender = true;

  connected() {
    this.classList.add("menu", "metro");
    this.hidden = true;
  }

  /** @param {Event} event */
  onClickOutside(event) {
    if (!desktop.shown.value) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-start]") !== null) return;
    if (target.closest(".taskbar .search") !== null) return;
    desktop.close();
  }

  get _onDesktop() {
    return system.size.value !== "compact";
  }

  onKeyTap() {
    desktop.toggle();
  }

  /** @param {KeyboardEvent} event */
  onEscape(event) {
    if (!desktop.shown.value) return;
    const target = event.target;
    if (target instanceof Element && target.closest(".taskbar .search") !== null) return;
    event.preventDefault();
    desktop.back();
  }

  updated() {
    const opening = this.hidden;
    this.hidden = !desktop.shown.value || system.size.value === "compact";
    if (opening && !this.hidden) {
      const input = document.querySelector("carlos-taskbar input[data-search]");
      if (input instanceof HTMLInputElement) input.focus({ preventScroll: true });
    }
  }

  /** @param {TileOptions} options */
  tile(options) {
    const wide = options.wide === true;
    const style = [
      wide ? "grid-column:span 2" : "",
      options.tall === true ? "grid-row:span 2" : "",
      options.color !== undefined ? "--carlos-tile:" + options.color : "",
      options.mark !== undefined ? "--carlos-mark:" + options.mark : "",
      options.nameColor !== undefined ? "--carlos-tile-name-color:" + options.nameColor : "",
    ].filter((part) => part.length > 0).join(";");
    const glyphStyle = [options.glyphFont !== undefined ? "font:" + options.glyphFont : "", options.glyphColor !== undefined ? "color:" + options.glyphColor : ""].filter((part) => part.length > 0).join(";");
    const role = options.role ?? "door";
    return html`
      <button type="button" class="tile" data-role=${role} style=${style} aria-label=${options.label ?? options.name ?? nothing}
        @click=${options.onClick ?? (() => undefined)}>
        <carlos-tile .role=${role} .name=${options.name ?? ""} .count=${options.count ?? ""} ?ink=${options.ink === true} ?data-wide=${wide}>
          ${options.image !== undefined
            ? html`<span slot="glyph" style=${glyphStyle}><img src=${options.image} alt="" /></span>`
            : options.glyphText !== undefined
              ? html`<span slot="glyph" style=${glyphStyle}>${options.glyphText}</span>`
              : options.glyph !== undefined
                ? html`<span slot="glyph" style=${glyphStyle}><lc-icon name=${"os-" + options.glyph}></lc-icon></span>`
                : nothing}
          ${options.live === undefined ? nothing : options.live.map((line) => html`<span slot="live" class=${line.big === true ? "big" : "line" + (line.dim === true ? " dim" : "")} style=${[line.size !== undefined ? "font-size:" + line.size : "", line.color !== undefined ? "color:" + line.color : ""].filter((part) => part.length > 0).join(";")}>${line.text}</span>`)}
        </carlos-tile>
      </button>
    `;
  }

  /** @param {ShellApp | Installed} app */
  appTile(app) {
    const mark = markOf(app);
    const downloads = desktop.downloads.value;
    const messages = hub.summary.value.apps.find((entry) => entry.id === "messages")?.count ?? 0;
    if (app.id === "browser")
      return this.tile({
        wide: true,
        color: mark.color,
        role: "live",
        glyph: mark.glyph,
        live: [{ big: true, text: tabLabel(browser.tabCount.value) }, { dim: true, text: browser.activeTitle.value }],
        name: app.name,
        onClick: () => desktop.launch(app.id),
      });
    if (app.id === "files")
      return this.tile({
        color: mark.color,
        role: "door",
        glyph: mark.glyph,
        name: app.name,
        count: downloads === null ? "" : String(downloads),
        onClick: () => desktop.launch(app.id),
      });
    if (app.id === "messages")
      return this.tile({
        color: mark.color,
        role: "live",
        glyph: mark.glyph,
        name: app.name,
        count: messages > 0 ? String(messages) : "",
        onClick: () => desktop.launch(app.id),
      });
    return this.tile({
      color: mark.color,
      ink: mark.ink,
      role: "door",
      glyph: mark.glyph,
      name: app.name,
      onClick: () => desktop.launch(app.id),
    });
  }

  everyday() {
    const date = dateParts(clock.now.value);
    return html`
      <div class="desktop-group">
        <h2>${t("home.desktop.everyday")}</h2>
        <div class="tiles">
          ${EVERYDAY.map((id) => appById(id) ?? apps.byId(id)).map((app) => (app === null ? nothing : this.appTile(app)))}
          ${this.tile({
            wide: true,
            color: "var(--color-app-calendar)",
            role: "live",
            live: [{ big: true, text: date.day, size: "30px" }, { text: date.weekday }],
            name: date.month,
            onClick: () => undefined,
          })}
        </div>
      </div>
    `;
  }

  /** @param {Installed} record */
  pinnedTile(record) {
    const mark = markOf(record);
    const tiles = /** @type {Record<string, { eyebrow?: string, text: string, sub?: string }>} */ (preferences.saved.value?.gameTiles ?? {});
    const live = tiles[record.id];
    return this.tile({
      color: mark.color,
      ink: mark.ink,
      role: live === undefined ? "door" : "live",
      image: live === undefined && mark.image.length > 0 ? mark.image : undefined,
      glyph: live === undefined && mark.image.length === 0 && mark.glyph.length > 0 ? mark.glyph : undefined,
      glyphText: live === undefined && mark.image.length === 0 && mark.glyph.length === 0 ? mark.text : undefined,
      glyphFont: "600 40px 'Noto Sans', sans-serif",
      name: record.name,
      live: live === undefined ? undefined : [
        ...(live.text.length > 0 ? [{ text: live.text, big: true, size: "17px" }] : []),
        ...(live.sub !== undefined && live.sub.length > 0 ? [{ text: live.sub, dim: true }] : []),
      ],
      onClick: () => desktop.launch(record.id),
    });
  }

  pinned() {
    return html`
      <div class="desktop-group">
        <h2>${t("home.desktop.pinnedSites")}</h2>
        <div class="tiles">${apps.installed.value.filter((record) => record.start === true).map((record) => this.pinnedTile(record))}</div>
      </div>
    `;
  }

  /** @param {ListEntry} entry @param {boolean} [chosen] */
  row(entry, chosen = false) {
    const open = () => {
      if (entry.app !== undefined) desktop.launch(entry.app);
      else if (entry.installed !== undefined) desktop.launch(entry.installed.id);
    };
    const app = entry.installed === undefined && entry.app !== undefined ? appById(entry.app) : null;
    const record = entry.installed ?? app;
    const mark = record === null ? null : markOf(record);
    return html`
      <lc-list-row class="app" label=${entry.name} ?selected=${chosen} @select=${open}>
        ${mark === null
          ? html`<span slot="leading" class="app-icon"><lc-icon name="os-apps"></lc-icon></span>`
          : entry.installed !== undefined
            ? html`<carlos-app-mark slot="leading" class="app-icon" .app=${entry.installed}></carlos-app-mark>`
            : html`<carlos-app-mark slot="leading" class=${"app-icon " + (entry.app ?? "")} .app=${record}></carlos-app-mark>`}
      </lc-list-row>
    `;
  }

  /** @param {ListEntry} entry */
  folderRow(entry) {
    const folder = entry.folder;
    if (folder === undefined) return nothing;
    return html`
      <lc-list-row class="app folder" label=${entry.name} hint=${t("folders.apps", { n: folder.entries.length })} @select=${() => desktop.openFolder(folder.id)}>
        ${foldMark(folder.entries)}<lc-icon slot="trailing" name="os-chevron"></lc-icon>
      </lc-list-row>
    `;
  }

  /** @param {boolean} [chosen] */
  commandRow(chosen = false) {
    return html`
      <lc-list-row class="app" label=${t("shell.pageScreen.title")} ?selected=${chosen} @select=${() => desktop.runPageScreen()}>
        <span slot="leading" class="app-icon"><lc-icon name="os-max"></lc-icon></span>
      </lc-list-row>
    `;
  }

  /** @param {string} text @param {boolean} chosen */
  webRow(text, chosen) {
    return html`
      <lc-list-row class="app web" label=${t("home.desktop.searchWeb", { text })} ?selected=${chosen} @select=${() => desktop.openUrl(text)}>
        <span slot="leading" class="app-icon"><lc-icon name="os-search"></lc-icon></span>
      </lc-list-row>
    `;
  }

  list() {
    const filter = desktop.filter.value.trim();
    const command = pageScreen.offered.value && isPageScreenStart(desktop.filter.value);
    if (filter.length > 0) {
      const matched = searchEntries(apps.list.value, (entry) => entry.installed ?? { name: entry.name }, desktop.filter.value);
      const found = groupByLetter(matched);
      const choice = desktop.choice.value;
      let at = 0;
      const commandAt = command ? at++ : -1;
      return html`<div class="list">
        <div class="head">${t("home.desktop.allApps")}</div>
        ${command ? this.commandRow(choice === commandAt) : nothing}
        ${found.map((group) => html`<div class="letter">${group.letter}</div>${group.entries.map((entry) => {
          const index = at++;
          return key(entry.name, this.row(entry, choice === index));
        })}`)}
        ${this.webRow(filter, choice === at)}
      </div>`;
    }
    const open = start.openFolder();
    if (open !== null) return html`<div class="list">${folderPage(open, (entry) => this.row(entry), () => desktop.closeFolder())}</div>`;
    const groups = groupByLetter(start.listEntries());
    return html`<div class="list">
      <div class="head">${t("home.desktop.allApps")}</div>
      ${command ? this.commandRow() : nothing}
      ${groups.map((group) => html`<div class="letter">${group.letter}</div>${group.entries.map((entry) => key(entry.name, entry.folder !== undefined ? this.folderRow(entry) : this.row(entry)))}`)}
    </div>`;
  }

  /**
   * A rail button that opens an app, named for it.
   * @param {string} glyph
   * @param {string} id
   */
  railApp(glyph, id) {
    return html`<button type="button" aria-label=${appById(id)?.name ?? id} @click=${() => desktop.launch(id)}><lc-icon name=${glyph}></lc-icon></button>`;
  }

  render() {
    const visible = desktop.shown.value && system.size.value !== "compact";
    return html`
      <div class="rail" data-visible=${visible ? "true" : "false"}>
        <span><lc-icon name="os-list"></lc-icon></span>
        <span class="spacer"></span>
        <div class="me"><lc-icon name="os-user"></lc-icon></div>
        ${this.railApp("os-doc", "files")}
        ${this.railApp("os-image", "gallery")}
        ${this.railApp("os-settings", "settings")}
        <button type="button" aria-label=${t("shell.power.title")} @click=${() => { desktop.close(); power.openSheet(); }}><lc-icon name="os-power"></lc-icon></button>
      </div>
      ${this.list()}
      <div class="tilescol"><div class="groups">${this.everyday()}${this.pinned()}</div></div>
    `;
  }
}

View.register("carlos-desktop-start", DesktopStartView);
