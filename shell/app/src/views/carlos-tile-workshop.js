import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import T from "@lightstart/light/types";
import { t } from "@lightstart/i18n";
import start from "../controllers/start.js";

/** @import { HomeTile } from "../lib/home.js" */

class WorkshopTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  connected() {
    this.classList.add("tile", "has-glyph", "workshop");
    this.setAttribute("role", "button");
    this.setAttribute("tabindex", "0");
    this.dataset.role = "door";
    this.addEventListener("click", () => {
      if (start.workshop.value !== true) start.launch("settings");
    });
  }

  render() {
    const door = this.entry?.door;
    const workshop = start.workshop.value === true && door !== undefined;
    const name = workshop ? (door.name === "Workshop" ? t("home.tile.workshop") : door.name) : t("home.tile.settings");
    this.style.setProperty("--carlos-tile", workshop ? door.color : "var(--color-app-settings)");
    this.style.setProperty("--carlos-mark", workshop ? door.mark : "#c8d1de");
    this.setAttribute("aria-label", name);
    return html`<carlos-tile .role=${"door"} name=${name}><span slot="glyph"><lc-icon name=${"os-" + (workshop ? door.glyph ?? "wrench" : "settings")}></lc-icon></span></carlos-tile>`;
  }
}

View.register("carlos-tile-workshop", WorkshopTile);
