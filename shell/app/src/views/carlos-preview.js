/**
 * @file The miniature of Start the first-use steps show: the same new home and grid as the Look
 * page's preview, with the person being made (their name and picture) in place of the sample one.
 */

import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { appUrl } from "@lightstart/app";
import appearance from "../controllers/appearance.js";
import { FONTS, backgroundFile } from "../lib/appearance.js";
import { localeOf } from "../lib/locale.js";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH, previewLayout } from "../lib/settings-preview.js";

/**
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {string} [extra]
 * @returns {string}
 */
const place = (box, extra = "") => `left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;${extra}`;

class CarlosPreview extends View.props({
  width: 200,
  name: "",
  picture: "",
}) {
  static icons = ["os-app-browser", "os-github", "os-folder", "os-wrench", "os-phone", "os-camera"];

  render() {
    const width = Number.isFinite(this.width) && this.width > 0 ? this.width : 200;
    const scale = width / PREVIEW_WIDTH;
    const layout = previewLayout();
    const tiles = appearance.tiles.value;
    const font = FONTS.find((entry) => entry.id === appearance.font.value) ?? FONTS[0];
    const background = appUrl("/assets/wallpapers/" + backgroundFile(appearance.background.value));
    const picture = this.picture.length > 0 ? 'url("' + this.picture + '")' : "var(--carlos-img)";
    return html`
      <div class="preview" data-tiles=${tiles} style=${"width:" + width + "px;height:" + (PREVIEW_HEIGHT * scale) + "px;font-family:'" + font.family + "', 'Selawik', sans-serif;--carlos-img:url(\"" + background + "\")"}>
        <div class="preview-phone" style=${"transform:scale(" + scale + ")"}>
          <div class="st"><span>14:32</span><span>4G · 82%</span></div>
          ${layout.tiles.map((tile) => key(tile.id, this.tile(tile.id, place(tile.box, "--carlos-pos:" + tile.pos), picture)))}
          ${layout.dock.map((entry) => key(entry.id, entry.id === "field"
            ? html`<div class="fld" data-id="field" style=${place(entry.box)}>${t("home.preview.searchOrAsk")}</div>`
            : this.dockDoor(entry.id, place(entry.box))))}
          <div class="nav"><i></i><i></i><i class="recents"></i></div>
        </div>
      </div>
    `;
  }

  /**
   * @param {string} id
   * @param {string} style
   * @param {string} picture
   */
  tile(id, style, picture) {
    if (id === "me") return html`
      <div class="t me" data-id="me" style=${style}>
        <div style=${"position:absolute;inset:0;background-image:" + picture + ";background-size:cover;background-position:center"}></div>
        <span class="greet">${t("home.preview.greet")}</span>
        <span class="huge">${this.name}</span>
        <span class="when">${new Intl.DateTimeFormat(localeOf(), { weekday: "long", day: "numeric", month: "long" }).format(new Date(2026, 10, 22))} · 27°</span>
      </div>
    `;
    if (id === "messages") return html`
      <div class="t live" data-id="messages" style=${style + "--carlos-c:#00aba9"}>
        <span class="eb">${t("home.preview.messages")}</span>
        <span class="big spaced">${t("home.preview.newCount", { count: 6 })}</span>
        <span class="small-line">Mãe, Ana, Bruno</span>
      </div>
    `;
    if (id === "today") return html`
      <div class="t live" data-id="today" style=${style + "--carlos-c:#a20025"}>
        <span class="eb">${t("home.preview.today")}</span>
        <div class="items">
          <div class="it"><i class="bx"></i><span>Book the flat</span><span class="m">Lisbon trip</span></div>
          <div class="it"><i class="bx"></i><span>Dentist</span><span class="m">16:00 · leave 15:20</span></div>
          <div class="it"><i class="bx"></i><span>Read 30 minutes</span><span class="m">21:00</span></div>
        </div>
        <div class="prog"><i><b></b></i><span>${t("home.preview.done", { done: 3, total: 7 })}</span></div>
      </div>
    `;
    if (id === "player") return html`
      <div class="t strip live" data-id="player" style=${style + "--carlos-c:#d80073"}>
        <span class="cover"><lc-icon name="os-play"></lc-icon></span>
        <span class="tx"><span>Night Lines</span><small>The Static Field · 3:02 of 8:08</small></span>
        <span class="ctl"><lc-icon name="os-prev"></lc-icon></span>
        <span class="ctl"><lc-icon name="os-next"></lc-icon></span>
        <span class="ctl off"><lc-icon name="os-shuffle"></lc-icon></span>
        <span class="pbar"><i></i></span>
      </div>
    `;
    if (id === "runs") return html`
      <div class="t live" data-id="runs" style=${style + "--carlos-c:#1ba1e2"}>
        <span class="big" style="font-size:26px">12.4</span>
        <span class="small-line">${"km · " + t("home.preview.week")}</span>
        <span class="nm">${t("home.preview.runs")}</span>
      </div>
    `;
    if (id === "suggested") return html`
      <div class="t live" data-id="suggested" style=${style + "--carlos-c:#2d7dff"}>
        <span class="eb">${t("home.preview.from", { name: t("home.preview.messages") })}</span>
        <span class="suggest-line">Make an app for the Lisbon bills?</span>
        <span class="nm">${t("home.preview.suggested")}</span>
      </div>
    `;
    if (id === "browser") return this.door("browser", t("home.preview.browser"), "#0050ef", "#7aa7ff", "app-browser", "", style);
    if (id === "hn") return this.door("hn", "Hacker News", "#ff6600", "#ff8a3d", "", "Y", style);
    if (id === "github") return this.door("github", "GitHub", "#24292f", "#ffffff", "github", "", style);
    if (id === "files") return this.door("files", t("home.preview.files"), "#f0a30a", "#f6c454", "folder", "", style);
    if (id === "workshop") return this.door("workshop", t("home.preview.workshop"), "#4b5563", "#d7dde8", "wrench", "", style);
    return nothing;
  }

  /** @param {string} id @param {string} style */
  dockDoor(id, style) {
    if (id === "phone") return this.door("phone", t("home.preview.phone"), "#60a917", "#8fdc4a", "phone", "", style, "dk");
    return this.door("camera", t("home.preview.camera"), "#fa6800", "#ff9a4d", "camera", "", style, "dk");
  }

  /**
   * @param {string} id
   * @param {string} name
   * @param {string} brand
   * @param {string} mark
   * @param {string} glyph
   * @param {string} text
   * @param {string} style
   * @param {string} [extra]
   */
  door(id, name, brand, mark, glyph, text, style, extra = "") {
    return html`
      <div class=${"t door" + (extra.length > 0 ? " " + extra : "")} data-id=${id} style=${style + "--carlos-brand:" + brand}>
        <span class="gl" style=${"color:" + mark}>
          ${text.length > 0 ? html`<span class="gl-text">${text}</span>` : html`<lc-icon name=${"os-" + glyph}></lc-icon>`}
        </span>
        ${extra.length > 0 ? nothing : html`<span class="nm">${name}</span>`}
      </div>
    `;
  }
}

View.register("carlos-preview", CarlosPreview);
