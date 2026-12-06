import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import T from "@lightstart/light/types";
import { t } from "@lightstart/i18n";
import start from "../controllers/start.js";

/** @import { HomeTile } from "../lib/home.js" */

class SuggestedTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  /** @type {ResizeObserver | null} */
  _resize = null;
  /** @type {(() => void) | null} */
  _fit = null;

  connected() {
    this.classList.add("tile", "w", "suggested");
    this.setAttribute("role", "button");
    this.setAttribute("tabindex", "0");
    this.addEventListener("click", () => {
      if (start.suggested.value === null) start.launch("photos");
    });
    const fit = () => {
      const why = /** @type {HTMLElement | null} */ (this.querySelector(".why"));
      const tile = /** @type {HTMLElement | null} */ (this.querySelector("carlos-tile"));
      if (why === null || tile === null) return;
      why.hidden = false;
      if (tile.scrollHeight > tile.clientHeight) why.hidden = true;
    };
    this._fit = fit;
    this._resize = new ResizeObserver(() => requestAnimationFrame(fit));
    this._resize.observe(this);
    this.$own(() => { this._fit = null; this._resize?.disconnect(); });
  }

  updated() {
    requestAnimationFrame(() => this._fit?.());
  }

  render() {
    const suggested = start.suggested.value;
    if (suggested !== null) {
      this.classList.add("ai");
      this.classList.remove("has-glyph");
      this.dataset.role = "live";
      this.style.setProperty("--carlos-tile", "var(--color-primary)");
      this.style.removeProperty("--carlos-mark");
      this.setAttribute("aria-label", t("home.tile.suggested"));
      return html`
        <carlos-tile class="ai" .role=${"content"} name=${t("home.tile.suggested")}>
          <span class="eyebrow">${suggested.from !== undefined && suggested.from.length > 0 ? t("home.tile.from", { name: suggested.from }) : t("home.tile.suggested")}</span>
          <span class="q">${suggested.offer}</span>
          <span class="why">${suggested.why ?? ""}</span>
        </carlos-tile>
      `;
    }
    this.classList.remove("ai");
    this.setAttribute("aria-label", t("home.tile.photos"));
    const photo = start.latestPhoto.value;
    if (photo.length > 0) {
      this.classList.remove("has-glyph");
      this.dataset.role = "content";
      this.style.removeProperty("--carlos-mark");
      return html`<carlos-tile .role=${"content"} name=${t("home.tile.photos")}><div slot="cover" class="photo" style=${'background-image:url("' + photo + '")'}></div><div class="shade"></div></carlos-tile>`;
    }
    this.classList.add("has-glyph");
    this.dataset.role = "door";
    this.style.setProperty("--carlos-tile", "var(--color-app-photos)");
    this.style.setProperty("--carlos-mark", "#3ccf6e");
    return html`<carlos-tile .role=${"door"} name=${t("home.tile.photos")}><span slot="glyph"><lc-icon name="os-app-photos"></lc-icon></span></carlos-tile>`;
  }
}

View.register("carlos-tile-suggested", SuggestedTile);
