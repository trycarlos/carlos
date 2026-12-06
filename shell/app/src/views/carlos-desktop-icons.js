import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import files from "../controllers/files.js";
import windows from "../controllers/windows.js";

class DesktopIconsView extends View {
  connected() {
    this.classList.add("desk");
    if (this.id.length === 0) this.id = "desktop-icons";
  }

  home() {
    windows.open("files");
    void files.open().then(() => files.navigate(""));
  }

  downloads() {
    windows.open("files");
    void files.open().then(() => {
      const place = files.places.value.find((entry) => entry.id === "downloads");
      void files.navigate(place?.path ?? "Downloads");
    });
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
