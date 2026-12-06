/**
 * @file The PIN sheet: set, change or remove the password the lock asks for. The same sheet is
 * shown from Settings › Lock and from the last step of setup.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import pin from "../controllers/pin.js";
import { button } from "./carlos-settings-parts.js";

/** @import { PinSheet } from "../controllers/pin.js" */

class SettingsPin extends View {
  /**
   * @param {string} label
   * @param {"current" | "next" | "repeat"} field
   * @param {PinSheet} sheet
   * @returns {ReturnType<typeof html>}
   */
  field(label, field, sheet) {
    return html`
      <label class="settings-sheet-label">${label}
        <lc-input type="password" class="settings-sheet-input" inputmode="numeric" autocomplete="off" spellcheck="false"
          aria-label=${label} .value=${sheet[field]}
          @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => pin.field(field, event.detail.value)}></lc-input>
      </label>
    `;
  }

  /** @param {PinSheet} sheet @returns {ReturnType<typeof html>} */
  body(sheet) {
    if (sheet.done.length > 0) {
      return html`
        <p class="settings-sheet-caption">${sheet.done}</p>
        <div slot="actions" class="settings-sheet-actions">${button(t("settings.pin.done"), () => pin.close(), { primary: true })}</div>
      `;
    }
    return html`
      ${sheet.mode === "set" ? nothing : this.field(t("settings.pin.current"), "current", sheet)}
      ${sheet.mode === "remove" ? nothing : this.field(t("settings.pin.next"), "next", sheet)}
      ${sheet.mode === "remove" ? nothing : this.field(t("settings.pin.repeat"), "repeat", sheet)}
      ${sheet.error.length > 0 ? html`<div class="settings-error">${sheet.error}</div>` : nothing}
      <div slot="actions" class="settings-sheet-actions">
        ${button(t("settings.pin.cancel"), () => pin.close())}
        ${button(sheet.busy ? t("settings.pin.saving") : sheet.mode === "remove" ? t("settings.pin.remove") : t("settings.pin.save"),
          () => void pin.submit(), { primary: true, disabled: sheet.busy })}
      </div>
    `;
  }

  render() {
    const sheet = pin.sheet.value;
    if (sheet === null) return nothing;
    const title = sheet.mode === "set" ? t("settings.pin.titleSet") : sheet.mode === "change" ? t("settings.pin.titleChange") : t("settings.pin.titleRemove");
    const caption = sheet.mode === "remove"
      ? t("settings.pin.captionRemove")
      : t("settings.pin.captionSet");
    return html`
      <carlos-sheet class="settings-sheet settings-pin" ?open=${true} ?grip=${true} title=${title} caption=${caption}
        @close=${() => pin.close()}>
        ${this.body(sheet)}
      </carlos-sheet>
    `;
  }
}

View.register("carlos-settings-pin", SettingsPin);
