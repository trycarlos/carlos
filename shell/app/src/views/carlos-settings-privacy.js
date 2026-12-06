import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import preferences from "../controllers/preferences.js";
import settings from "../controllers/settings.js";
import { formatCount } from "../lib/settings.js";
import { actionItem, choices, endBox, group, item, toggle } from "./carlos-settings-parts.js";

/** The search engines Settings offers, with the `setting` row's names. @type {ReadonlyArray<{ value: string, label: string }>} */
const ENGINES = [
  { value: "duckduckgo", label: "DuckDuckGo" },
  { value: "google", label: "Google" },
  { value: "kagi", label: "Kagi" },
];

class SettingsPrivacy extends View {
  render() {
    const privacy = settings.privacy.value;
    const engine = preferences.saved.value?.searchEngine ?? "duckduckgo";
    const chosen = ENGINES.some((entry) => entry.value === engine) ? engine : "duckduckgo";
    return html`
      ${settings.privacyError.value.length > 0 ? html`<p class="settings-error">${settings.privacyError.value}</p>` : nothing}
      ${privacy === null ? html`
        ${settings.privacyError.value.length === 0 ? html`<p class="settings-note">${t("settings.privacy.checking")}</p>` : nothing}
      ` : html`
        ${group(null, [
          item(
            t("settings.privacy.blockLabel"),
            t("settings.privacy.blockCaption", { count: formatCount(privacy.hosts) }),
            toggle(privacy.blocking, t("settings.privacy.blockLabel"), settings.privacyBusy.value, () => void settings.changeBlocking()),
          ),
          actionItem(
            t("settings.privacy.permissions"),
            t("settings.privacy.permissionsCaption"),
            endBox(html`<lc-icon name="os-right"></lc-icon>`),
            () => settings.setPage("permissions"),
          ),
          item(
            t("settings.privacy.searchEngine"),
            t("settings.privacy.searchEngineCaption"),
            endBox(choices(t("settings.privacy.searchEngine"), ENGINES, chosen, (value) => void preferences.save({ searchEngine: value }))),
          ),
        ])}
      `}
    `;
  }
}

View.register("carlos-settings-privacy", SettingsPrivacy);
