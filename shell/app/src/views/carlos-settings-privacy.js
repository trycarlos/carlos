import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import settings from "../controllers/settings.js";
import { formatCount } from "../lib/settings.js";
import { actionItem, endBox, group, item, toggle } from "./carlos-settings-parts.js";

class SettingsPrivacy extends View {
  render() {
    const privacy = settings.privacy.value;
    return html`
      ${settings.privacyError.value.length > 0 ? html`<p class="settings-error">${settings.privacyError.value}</p>` : nothing}
      ${privacy === null ? html`
        ${settings.privacyError.value.length === 0 ? html`<p class="settings-note">Checking…</p>` : nothing}
      ` : html`
        ${group(null, [
          item(
            "Block ads and trackers",
            "StevenBlack's list, " + formatCount(privacy.hosts) + " hosts, updated with the system",
            toggle(privacy.blocking, "Block ads and trackers", settings.privacyBusy.value, () => void settings.changeBlocking()),
          ),
          actionItem(
            "Permissions",
            "Which apps may use the camera, the microphone, your location, ...",
            endBox(html`<lc-icon name="os-right"></lc-icon>`),
            () => settings.setPage("permissions"),
          ),
        ])}
      `}
    `;
  }
}

View.register("carlos-settings-privacy", SettingsPrivacy);
