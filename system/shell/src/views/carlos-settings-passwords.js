/**
 * @file Settings › Passwords: saved logins by site, one login's site, username, password (shown or
 * copied after the PIN), Remove, and the sites carlOS never saves for. The backend keeps every
 * secret; this page asks for one only when the person shows or copies it.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import passwords from "../controllers/passwords.js";
import { hostOfOrigin, loginLabel } from "../lib/passwords.js";
import { pinWords } from "../lib/pin.js";
import { actionItem, button, endBox, group, item, valueText } from "./carlos-settings-parts.js";

/** @import { SavedLogin } from "../lib/passwords.js" */
/** @import { Template } from "./carlos-settings-parts.js" */

class SettingsPasswords extends View {
  connected() {
    passwords.enter();
    return null;
  }

  disconnected() {
    passwords.leave();
  }

  /**
   * @param {string} text
   * @returns {Promise<void>}
   */
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
  }

  async copyPassword() {
    const text = await passwords.copy();
    if (text !== null) await this.copy(text);
  }

  /** @param {SavedLogin} login */
  row(login) {
    return key(login.id, html`
      <lc-list-row class="settings-row" label=${loginLabel(login, t("passwords.savedPassword"))} @select=${() => passwords.select(login)}>
        <span slot="leading" class="settings-list-icon">${html`<lc-icon name="os-lock"></lc-icon>`}</span>
      </lc-list-row>
    `);
  }

  list() {
    const groups = passwords.groups.value;
    const never = passwords.never.value;
    if (!passwords.loaded.value) return html`<p class="settings-note">${t("passwords.settings.checking")}</p>`;
    return html`
      ${groups.length === 0
        ? html`<lc-empty-state .title=${t("passwords.settings.emptyTitle")} .description=${t("passwords.settings.empty")}></lc-empty-state>`
        : groups.map((entry) => key(entry.origin, html`
          <div class="settings-group">
            <div class="settings-eyebrow">${entry.host}</div>
            <div class="settings-rows">${entry.logins.map((login) => this.row(login))}</div>
          </div>
        `))}
      ${never.length === 0 ? nothing : html`
        <div class="settings-group">
          <div class="settings-eyebrow">${t("passwords.settings.never")}</div>
          <div class="settings-rows">
            ${never.map((origin) => key(origin, html`
              <div class="settings-item">
                <lc-setting-row inline label=${hostOfOrigin(origin)} description=${origin}>
                  ${endBox(button(t("passwords.settings.allow"), () => void passwords.release(origin)))}
                </lc-setting-row>
              </div>
            `))}
          </div>
        </div>
      `}
    `;
  }

  /** @param {SavedLogin} login */
  detail(login) {
    const revealed = passwords.revealed.value;
    return html`
      ${group(hostOfOrigin(login.origin), [
        item(t("passwords.settings.username"), "", endBox(
          valueText(loginLabel(login, t("passwords.savedPassword"))),
          login.username.length > 0 ? button(t("passwords.settings.copy"), () => void this.copy(login.username)) : nothing,
        )),
        item(t("passwords.settings.password"), "", endBox(
          valueText(revealed ?? "••••••••"),
          button(revealed === null ? t("passwords.settings.show") : t("passwords.settings.hide"), () => (revealed === null ? void passwords.reveal() : passwords.hide())),
          button(t("passwords.settings.copy"), () => void this.copyPassword()),
        )),
        passwords.removeConfirm.value
          ? item(t("passwords.settings.removeAsk"), "", endBox(
            button(t("passwords.settings.cancel"), () => (passwords.removeConfirm.value = false)),
            button(t("passwords.settings.remove"), () => void passwords.remove(), { primary: true }),
          ))
          : actionItem(t("passwords.settings.remove"), t("passwords.settings.removeCaption"), endBox(html`<lc-icon name="os-right"></lc-icon>`), () => (passwords.removeConfirm.value = true)),
      ])}
      ${this.pin()}
    `;
  }

  /** The lock secret asked in place before a password is shown or copied. @returns {Template | typeof nothing} */
  pin() {
    const sheet = passwords.pinSheet.value;
    if (sheet === null) return nothing;
    /** @param {string} key */
    const words = (key) => t(pinWords(key, sheet.kind));
    return group(words("passwords.settings.unlockTitle"), [
      html`
        <div class="settings-item">
          <lc-input type="password" class="passwords-pin" inputmode=${sheet.kind === "pin" ? "numeric" : "text"} autocomplete="off" spellcheck="false" aria-label=${words("passwords.settings.pin")}
            @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => passwords.setPin(event.detail.value)}
            @keydown=${(/** @type {KeyboardEvent} */ event) => { if (event.key === "Enter") void passwords.submitPin(); }}></lc-input>
        </div>
      `,
      item(sheet.error.length > 0 ? sheet.error : words("passwords.settings.unlockCaption"), "", endBox(
        button(t("passwords.settings.cancel"), () => passwords.cancelPin()),
        button(sheet.busy ? t("passwords.settings.checkingPin") : t("passwords.settings.unlock"), () => void passwords.submitPin(), { primary: true, disabled: sheet.busy }),
      )),
    ]);
  }

  render() {
    const login = passwords.selected.value;
    return login === null ? this.list() : this.detail(login);
  }
}

View.register("carlos-settings-passwords", SettingsPasswords);
