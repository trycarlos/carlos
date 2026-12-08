import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import apps from "../controllers/apps.js";
import settings from "../controllers/settings.js";
import { button, endBox, group, item, toggle } from "./carlos-settings-parts.js";

class SettingsDeveloper extends View {
  render() {
    const installed = apps.installed.value.filter((entry) => entry.source === "developer");
    return html`
      ${settings.developerError.value.length > 0 ? html`<p class="settings-error">${settings.developerError.value}</p>` : nothing}
      ${group(t("settings.developer.group"), [
        html`<div class="settings-item">
          <lc-input type="url" class="security-input" inputmode="url" autocomplete="off" spellcheck="false"
            placeholder=${t("settings.developer.addressPlaceholder")} aria-label=${t("settings.developer.addressAria")} .value=${settings.developerAddress.value}
            @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { settings.developerAddress.value = event.detail.value; }}
            @keydown=${(/** @type {KeyboardEvent} */ event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void settings.installDeveloper(settings.developerAddress.value);
            }}></lc-input>
        </div>`,
        item(
          t("settings.developer.expect"),
          t("settings.developer.expectCaption"),
          endBox(button(settings.developerBusy.value ? t("settings.developer.installing") : t("settings.developer.install"), () => void settings.installDeveloper(settings.developerAddress.value), { primary: true, disabled: settings.developerBusy.value })),
        ),
      ])}
      ${installed.length === 0
        ? nothing
        : group(t("settings.developer.appsGroup"), installed.map((entry) =>
            item(entry.name, entry.entry, endBox(button(t("settings.developer.reinstall"), () => void settings.installDeveloper(entry.entry), { disabled: settings.developerBusy.value }))),
          ))}
      ${group(t("settings.developer.sleepGroup"), [
        item(t("settings.developer.sleepAtOnce"), t("settings.developer.sleepAtOnceCaption"), endBox(toggle(settings.sleepAtOnce.value, t("settings.developer.sleepAtOnce"), false, () => void settings.setSleepAtOnce(!settings.sleepAtOnce.value)))),
      ])}
    `;
  }
}

View.register("carlos-settings-developer", SettingsDeveloper);
