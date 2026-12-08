/**
 * @file Settings' Look page (design/mobile SettingsLook): the whole look in one place. The layout,
 * each as a preview of its home (Android listed as coming); the theme, the presets as swatches of
 * their ground and ink, and what comes up over them (Calm or Bold); then the layout's own settings
 * (Mustache: its home's choices; Metro: the tiles' style and the background picture); the lock
 * screen and the home picked apart from the layout; the typeface.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { appUrl } from "@lightstart/app";
import { effect } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import appearance from "../controllers/appearance.js";
import homeLook from "../controllers/home-look.js";
import lockLook from "../controllers/lock-look.js";
import preferences from "../controllers/preferences.js";
import look from "../controllers/look.js";
import { BACKGROUNDS, FONTS, TILE_STYLES } from "../lib/appearance.js";
import apps from "../controllers/apps.js";
import device from "../controllers/device.js";
import { LAYOUTS, TILES } from "../lib/layouts.js";
import { THEMES } from "../lib/themes.js";
import { endBox, group, item } from "./carlos-settings-parts.js";

/** @import { App, HomeOption } from "../../../contract.ts" */
/** @import { Layout } from "../lib/layouts.js" */

/** The presets in the order Settings offers them. @type {string[]} */
const THEME_ORDER = ["cobalt", "palette", "night", "day", "forest", "crimson", "graphite", "plum"];

const CHECK = html`<span class="lock-look-check">
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5"></path>
  </svg>
</span>`;

class SettingsLook extends View {
  /** @type {Map<string, string>} */
  _origins = new Map();

  connected() {
    const load = effect(() => {
      const homes = homeLook.homes.value;
      if (device.native) void this._loadOrigins(homes);
    });
    this.$own(() => load.dispose());
    return null;
  }

  /** @param {ReadonlyArray<App>} homes */
  async _loadOrigins(homes) {
    let changed = false;
    for (const home of homes) {
      if (this._origins.has(home.id) || (home.home?.preview ?? "").length === 0) continue;
      try {
        const origin = await apps.originOf(home.id);
        if (typeof origin === "string" && origin.length > 0) {
          this._origins.set(home.id, origin);
          changed = true;
        }
      } catch {}
    }
    if (changed && this.isConnected) await this.$requestUpdate();
  }

  /** @param {string} homeId @returns {string} */
  previewUrl(homeId) {
    const home = homeLook.homes.value.find((entry) => entry.id === homeId);
    const preview = home?.home?.preview ?? "";
    if (home === undefined || preview.length === 0) return "";
    if (!device.native) return appUrl("/homes/" + home.id + "/" + preview);
    const origin = this._origins.get(home.id) ?? "";
    return origin.length > 0 ? origin + preview : "";
  }

  /** @param {string} title @param {ReadonlyArray<unknown>} nodes */
  section(title, nodes) {
    return html`<div class="look-section"><div class="settings-eyebrow">${title}</div>${nodes}</div>`;
  }

  /** @param {Layout} layout @param {boolean} on */
  layoutCard(layout, on) {
    const preview = layout.home === TILES || layout.soon ? "" : this.previewUrl(layout.home);
    const ground = look.theme.value.roles.ground;
    const face = layout.soon
      ? html`<span class="lock-look-fallback">${t("settings.look.coming")}</span>`
      : layout.home === TILES
        ? Array.from({ length: 10 }, (_, index) => html`<i class=${"t" + String(index)}></i>`)
        : html`<span class="lock-look-fallback">${layout.name}</span>${preview.length > 0 ? html`<img src=${preview} alt="" loading="lazy">` : nothing}`;
    return html`
      <button type="button" class=${"lock-look" + (on ? " on" : "") + (layout.soon ? " soon" : "")} aria-label=${layout.soon ? t("settings.look.comingLayout", { name: layout.name }) : t("settings.look.useLayout", { name: layout.name })}
        aria-pressed=${on ? "true" : "false"} ?disabled=${layout.soon} @click=${() => void look.setLayout(layout.id)}>
        <span class=${"lock-look-preview" + (layout.home === TILES ? " home-tiles-preview" : "")} style=${layout.home === TILES ? "" : "background:" + ground}>
          ${face}${on ? CHECK : nothing}
        </span>
        <span class="lock-look-name">${layout.name}</span>
      </button>
    `;
  }

  /** @param {string} id @param {string} chosen */
  themeSwatch(id, chosen) {
    const theme = THEMES[id];
    const on = id === chosen;
    return html`
      <button type="button" class=${"look-theme" + (on ? " on" : "")} aria-label=${theme.name} aria-pressed=${on ? "true" : "false"} @click=${() => void look.setTheme(id)}>
        <span class="look-theme-swatch" style=${"background:" + theme.ground + ";color:" + theme.ink}>Aa</span>
        <span class="look-theme-name">${theme.name}</span>
      </button>
    `;
  }

  /**
   * @param {string} label
   * @param {string} chosen
   * @param {ReadonlyArray<{ id: string, name: string }>} choices
   * @param {(id: string) => void} pick
   */
  choice(label, chosen, choices, pick) {
    return html`<lc-segmented class="lock-seg" label=${label} .options=${choices.map((choice) => ({ value: choice.id, label: choice.name }))} value=${chosen}
      @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => pick(String(event.detail.value))}></lc-segmented>`;
  }

  /** @param {HomeOption} option @param {string} chosen */
  option(option, chosen) {
    return item(option.name, "", endBox(this.choice(option.name, chosen, option.choices, (id) => void homeLook.setOption(option.id, id))));
  }

  /** The chosen layout's own settings: its home's choices, or Metro's tiles and background. @param {Layout} layout */
  layoutOptions(layout) {
    const home = homeLook.home.value;
    if (layout.home !== TILES) {
      const options = home?.home?.options ?? [];
      if (options.length === 0) return nothing;
      return group(layout.name, options.map((option) => this.option(option, homeLook.options.value[option.id] ?? option.default)));
    }
    const background = BACKGROUNDS.find((entry) => entry.id === appearance.background.value) ?? BACKGROUNDS[0];
    return html`
      ${group(layout.name, [item(t("settings.look.tiles"), t("settings.look.tilesCaption"), endBox(this.choice(t("settings.look.tiles"), appearance.tiles.value, TILE_STYLES, (id) => void appearance.setTiles(id))))])}
      ${appearance.tiles.value === "themed" ? nothing : this.section(t("settings.look.backgroundGroup"), [
        html`<div class="look-backgrounds">
          ${BACKGROUNDS.map((entry) => key(entry.id, html`
            <button type="button" class=${"look-bg" + (entry.id === background.id ? " on" : "")} aria-label=${entry.name} aria-pressed=${entry.id === background.id ? "true" : "false"}
              @click=${() => void appearance.setBackground(entry.id)}>
              <img src=${appUrl("/assets/wallpapers/thumbs/" + entry.file)} alt="" loading="lazy">
            </button>`))}
        </div>`,
        html`<p class="look-credit">${t("settings.look.credit", { name: background.name, credit: background.credit })}</p>`,
      ])}
    `;
  }

  /** The lock screen and the home picked apart from the layout ("" is the layout's own). @param {Layout} layout */
  parts(layout) {
    const layoutsOwn = { id: "", name: t("settings.look.layoutsOwn") };
    const locks = [layoutsOwn, ...lockLook.looks.value.map((entry) => ({ id: entry.id, name: entry.name }))];
    const homes = [layoutsOwn, { id: TILES, name: t("settings.look.tilesHome") }, ...homeLook.homes.value.map((entry) => ({ id: entry.id, name: entry.name }))];
    const savedLock = preferences.saved.value?.lockLook ?? "";
    const savedHome = preferences.saved.value?.homeLook ?? "";
    const own = t("settings.look.layoutOwnCaption", { name: layout.name });
    return group(t("settings.look.partsGroup"), [
      item(t("settings.look.lockScreen"), own, endBox(this.choice(t("settings.look.lockScreen"), savedLock, locks, (id) => void lockLook.setLook(id)))),
      item(t("settings.look.home"), own, endBox(this.choice(t("settings.look.home"), savedHome, homes, (id) => void homeLook.setHome(id)))),
    ]);
  }

  /** The style of what comes up over the ground: Calm or Bold. */
  layersRow() {
    const chosen = preferences.saved.value?.layers ?? "calm";
    const choices = [
      { id: "calm", name: t("settings.look.layersCalm") },
      { id: "bold", name: t("settings.look.layersBold") },
    ];
    return item(t("settings.look.layers"), t("settings.look.layersCaption"), endBox(this.choice(t("settings.look.layers"), chosen, choices, (id) => void look.setLayers(id))));
  }

  render() {
    const layout = look.layout.value;
    const theme = look.theme.value;
    const font = appearance.font.value;
    return html`
      ${this.section(t("settings.look.layoutGroup"), [html`<div class="lock-looks">${LAYOUTS.map((entry) => key(entry.id, this.layoutCard(entry, entry.id === layout.id)))}</div>`])}
      ${this.section(t("settings.look.themeGroup"), [html`<div class="look-themes">${THEME_ORDER.map((id) => key(id, this.themeSwatch(id, theme.id)))}</div>`, this.layersRow()])}
      ${this.layoutOptions(layout)}
      ${this.parts(layout)}
      ${this.section(t("settings.look.typeGroup"), [
        html`<div class="look-fonts">
          ${FONTS.map((entry) => html`
            <button type="button" class=${"look-font" + (entry.id === font ? " on" : "")} aria-label=${entry.name} aria-pressed=${entry.id === font ? "true" : "false"}
              style=${"font-family: \"" + entry.family + "\", sans-serif"} @click=${() => void appearance.setFont(entry.id)}>
              <span class="look-font-aa">Aa</span>
              <span class="look-font-name">${entry.name}</span>
            </button>
          `)}
        </div>`,
      ])}
    `;
  }
}

View.register("carlos-settings-look", SettingsLook);
