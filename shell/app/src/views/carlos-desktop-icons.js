import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import apps from "../controllers/apps.js";
import hostFiles from "../controllers/host-files.js";

class DesktopIconsView extends View {
  connected() {
    this.classList.add("desk");
    if (this.id.length === 0) this.id = "desktop-icons";
  }

  home() {
    void apps.open("files");
  }

  async downloads() {
    const places = await hostFiles.places();
    const place = places.find((entry) => entry.id === "downloads");
    void apps.open("files", "/folder/" + encodeURIComponent(place?.path ?? "Downloads"));
  }

  render() {
    return html`
      <button type="button" class="ic" @click=${() => this.home()}>
        <span class="app-icon files"><lc-icon name="os-app-files"></lc-icon></span>
        <span>${t("home.desktop.home")}</span>
      </button>
      <button type="button" class="ic" @click=${() => this.downloads()}>
        <span class="app-icon" style="background:#3d8bf2"><lc-icon name="os-download"></lc-icon></span>
        <span>${t("home.desktop.downloads")}</span>
      </button>
    `;
  }
}

View.register("carlos-desktop-icons", DesktopIconsView);
