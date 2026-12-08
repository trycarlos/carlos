import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import volumeHud from "../controllers/volume-hud.js";

class VolumeHudView extends View {
  render() {
    const shown = volumeHud.shown.value;
    if (shown === null) return nothing;
    return html`
      <div class="volume-hud on-layer" role="status" aria-label=${shown.muted ? t("shell.volume.off") : t("shell.volume.level", { level: shown.level })}>
        <span class="volume-hud-value">${shown.muted ? "" : String(shown.level)}</span>
        <span class="volume-hud-track"><span class="volume-hud-fill" style=${"height:" + String(shown.level) + "%"}></span></span>
        <lc-icon name=${shown.muted ? "os-mute" : "os-volume"} size="20"></lc-icon>
      </div>
    `;
  }
}

View.register("carlos-volume-hud", VolumeHudView);
