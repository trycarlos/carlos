import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import settings from "../controllers/settings.js";
import { group, item, slider, toggle } from "./carlos-settings-parts.js";

class SettingsSound extends View {
  render() {
    const sound = settings.sound.value;
    return html`
      ${settings.soundError.value.length > 0 ? html`<p class="settings-error">${settings.soundError.value}</p>` : nothing}
      ${sound === null ? html`
        ${settings.soundError.value.length === 0 ? html`<p class="settings-note">${t("settings.sound.checking")}</p>` : nothing}
      ` : sound.present !== true ? html`
        <p class="settings-note">${t("settings.sound.noSpeaker")}</p>
      ` : html`
        ${group(null, [item(t("settings.sound.volume"), t("settings.sound.volumeCaption"), slider("volume", sound.level, 0))])}
        ${group(null, [item(t("settings.sound.mute"), t("settings.sound.muteCaption"), toggle(sound.muted, t("settings.sound.mute"), settings.soundBusy.value, () => void settings.changeMute()))])}
      `}
    `;
  }
}

View.register("carlos-settings-sound", SettingsSound);
