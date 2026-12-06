import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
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
        : html`<p class="settings-note">Checking…</p>`;

    const encrypted = state.encrypted;
    const rows = [
      item(
        "Encryption",
        "This phone's storage is " + (encrypted ? "" : "not ") +
          "encrypted. Encryption is chosen when the phone is installed.",
        endBox(html`<span class="settings-state">${encrypted ? "Yes" : "No"}</span>`),
      ),
    ];
    if (encrypted)
      rows.push(
        item(
          "Unlocks with",
          "The disk passphrase, typed on unl0kr's on-screen keyboard at boot. The lock's PIN is a second, separate secret.",
          endBox(html`<span class="settings-state">Passphrase</span>`),
        ),
      );

    return html`
      ${error.length > 0 ? html`<p class="settings-error">${error}</p>` : nothing}
      ${state.state === "error" && state.message.length > 0
        ? html`<p class="settings-error">${state.message}</p>`
        : nothing}
      ${group("Encryption", rows)}
      <p class="settings-note">
        ${encrypted
          ? "A lost phone's storage cannot be read without the passphrase. A running, unlocked phone can still be."
          : "Without encryption, a lost phone's storage can be read."}
        Encryption is chosen when the phone is installed. See docs/encryption.md.
      </p>
    `;
  }
}

View.register("carlos-settings-security", SettingsSecurity);
