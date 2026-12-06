import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import settings from "../controllers/settings.js";
import { formatCount } from "../lib/settings.js";
import { actionItem, endBox, group, item, toggle } from "./carlos-settings-parts.js";

class SettingsPrivacy extends View {
  render() {
    const privacy = settings.privacy.value;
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
        ])}
      `}
    `;
  }
}

View.register("carlos-settings-privacy", SettingsPrivacy);
