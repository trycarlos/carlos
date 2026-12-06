import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import settings from "../controllers/settings.js";
import { endBox, group, item } from "./carlos-settings-parts.js";

/**
 * Settings' Security page, told by the system rather than a root runner: on postmarketOS/Alpine,
 * /dev/mapper/root and /etc/crypttab say whether the storage was installed encrypted. The old
 * NixOS controls (TPM, recovery key, powerwash) have nothing behind them here and are gone.
 */
class SettingsSecurity extends View {
  render() {
    const state = settings.security.value;
    const error = settings.securityError.value;
    if (state === null)
      return error.length > 0
        ? html`<p class="settings-error">${error}</p>`
        : html`<p class="settings-note">${t("settings.security.checking")}</p>`;

    const encrypted = state.encrypted;
    const rows = [
      item(
        t("settings.security.encryption"),
        encrypted ? t("settings.security.encryptedCaption") : t("settings.security.notEncryptedCaption"),
        endBox(html`<span class="settings-state">${encrypted ? t("settings.security.yes") : t("settings.security.no")}</span>`),
      ),
    ];
    if (encrypted)
      rows.push(
        item(
          t("settings.security.unlocksWith"),
          t("settings.security.unlockCaption"),
          endBox(html`<span class="settings-state">${t("settings.security.passphrase")}</span>`),
        ),
      );

    return html`
      ${error.length > 0 ? html`<p class="settings-error">${error}</p>` : nothing}
      ${state.state === "error" && state.message.length > 0
        ? html`<p class="settings-error">${state.message}</p>`
        : nothing}
      ${group(t("settings.security.encryptionGroup"), rows)}
      <p class="settings-note">
        ${encrypted ? t("settings.security.noteEncrypted") : t("settings.security.noteNotEncrypted")}
      </p>
    `;
  }
}

View.register("carlos-settings-security", SettingsSecurity);
