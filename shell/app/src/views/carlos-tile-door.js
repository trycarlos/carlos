import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import start from "../controllers/start.js";
import apps from "../controllers/apps.js";

/** @import { HomeTile } from "../lib/home.js" */

class DoorTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {

  connected() {
    this.classList.add("tile", "has-glyph");
    this.setAttribute("role", "button");
    this.setAttribute("tabindex", "0");
    this.dataset.role = "door";
    this.addEventListener("click", () => this.open());
  }

  /** @param {{ name: string, app?: string }} door @returns {string} */
  _nameOf(door) {
    if (door.app === "store") return t("home.tile.store");
    if (door.app === "files") return t("home.tile.files");
    if (door.app === "settings") return t("home.tile.settings");
    if (door.name === "Workshop") return t("home.tile.workshop");
    return door.name;
  }

  open() {
    const door = this.entry?.door;
    if (door === undefined) return;
    if (door.installed !== undefined) void apps.open(door.installed);
    else if (door.app !== undefined && apps.byId(door.app) !== null) void apps.open(door.app);
    else if (door.app !== undefined) start.launch(door.app);
    else if (door.url !== undefined) void start.openUrl(door.url);
  }

  render() {
    const door = this.entry?.door;
    if (door === undefined) return nothing;
    const name = this._nameOf(door);
    this.style.setProperty("--carlos-tile", door.color);
    this.style.setProperty("--carlos-mark", door.mark);
    this.classList.toggle("ink", door.ink === true);
    this.setAttribute("aria-label", name);
    return html`
      <carlos-tile .role=${"door"} name=${name} ?ink=${door.ink === true}>
        <span slot="glyph">${door.image !== undefined ? html`<img src=${door.image} alt="" />` : door.glyph !== undefined ? html`<lc-icon name=${"os-" + door.glyph}></lc-icon>` : door.text !== undefined ? html`<span style="font:600 40px 'Noto Sans', sans-serif">${door.text}</span>` : html`<lc-icon name="os-apps"></lc-icon>`}</span>
      </carlos-tile>
    `;
  }
}

View.register("carlos-tile-door", DoorTile);
