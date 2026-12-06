import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import apps from "../controllers/apps.js";
import settings from "../controllers/settings.js";
import { button, endBox, group, item } from "./carlos-settings-parts.js";

class SettingsDeveloper extends View {
  render() {
    const installed = apps.installed.value.filter((entry) => entry.source === "developer");
    return html`
      ${settings.developerError.value.length > 0 ? html`<p class="settings-error">${settings.developerError.value}</p>` : nothing}
      ${group("Install from an address", [
        html`<div class="settings-item">
          <lc-input type="url" class="security-input" inputmode="url" autocomplete="off" spellcheck="false"
            placeholder="http://192.168.1.5:8000/" aria-label="Address of a Light app folder" .value=${settings.developerAddress.value}
            @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { settings.developerAddress.value = event.detail.value; }}
            @keydown=${(/** @type {KeyboardEvent} */ event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void settings.installDeveloper(settings.developerAddress.value);
            }}></lc-input>
        </div>`,
        item(
          "This address's app.json and files.json",
          "A folder on your computer on the same Wi-Fi. A developer build is not reviewed or signed; its permissions are still asked for.",
          endBox(button(settings.developerBusy.value ? "Installing…" : "Install", () => void settings.installDeveloper(settings.developerAddress.value), { primary: true, disabled: settings.developerBusy.value })),
        ),
      ])}
      ${installed.length === 0
        ? nothing
        : group("Developer apps", installed.map((entry) =>
            item(entry.name, entry.entry, endBox(button("Reinstall", () => void settings.installDeveloper(entry.entry), { disabled: settings.developerBusy.value }))),
          ))}
    `;
  }
}

View.register("carlos-settings-developer", SettingsDeveloper);
