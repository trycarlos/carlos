import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import reset from "../controllers/reset.js";
import { actionItem, button, endBox, group, item, toggle } from "./carlos-settings-parts.js";

class SettingsReset extends View {
  render() {
    const busy = reset.busy.value;
    const files = /** @type {string[]} */ (reset.exportFiles.value.value ?? []);
    const listError = reset.exportFiles.error.value;
    return html`
      ${reset.error.value.length > 0 ? html`<p class="settings-error">${reset.error.value}</p>` : nothing}
      ${reset.note.value.length > 0 ? html`<p class="settings-note">${reset.note.value}</p>` : nothing}
      ${group(null, [
        item(t("settings.reset.resetLabel"), t("settings.reset.resetCaption"),
          endBox(button(busy === "settings" ? t("settings.reset.resetting") : t("settings.reset.reset"), () => void reset.resetSettings(), { disabled: busy.length > 0 }))),
      ])}
      ${group(t("settings.reset.yourData"), [
        html`
          <div class="settings-item">
            <lc-input type="password" autocomplete="off" spellcheck="false" class="security-input" placeholder=${t("settings.reset.passphrasePlaceholder")} aria-label=${t("settings.reset.passphraseAria")}
              .value=${reset.passphrase.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => reset.setPassphrase(event.detail.value)}></lc-input>
          </div>
        `,
        actionItem(t("settings.reset.saveLabel"), t("settings.reset.saveCaption"),
          endBox(button(busy === "export" ? t("settings.reset.saving") : t("settings.reset.save"), () => void reset.saveData(), { primary: true, disabled: busy.length > 0 })),
          () => void reset.saveData(), busy.length > 0),
        actionItem(t("settings.reset.restoreLabel"), t("settings.reset.restoreCaption"),
          endBox(button(t("settings.reset.chooseExport"), () => void reset.openImport(), { disabled: busy.length > 0 })),
          () => void reset.openImport(), busy.length > 0),
      ])}
      ${group(t("settings.reset.eraseGroup"), [
        item(t("settings.reset.keepFiles"), t("settings.reset.keepFilesCaption"), endBox(toggle(reset.keepFiles.value, t("settings.reset.keepFiles"), busy.length > 0, () => reset.setKeepFiles(!reset.keepFiles.value)))),
        item(t("settings.reset.eraseEverything"), t("settings.reset.eraseEverythingCaption"),
          endBox(button(t("settings.reset.eraseEllipsis"), () => reset.beginErase(), { disabled: busy.length > 0 }))),
      ])}
      ${reset.sheet.value === "erase-first" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title=${t("settings.reset.eraseTitle")} caption=${t("settings.reset.eraseCaption")}
          @close=${() => reset.cancel()}>
          <div class="settings-row-caption">
            ${reset.keepFiles.value ? t("settings.reset.keepFilesToo") : t("settings.reset.filesStay")}
          </div>
          <div slot="actions" class="settings-sheet-actions">
            ${button(t("settings.reset.cancel"), () => reset.cancel())}
            ${button(t("settings.reset.continue"), () => reset.continueErase(), { primary: true })}
          </div>
        </carlos-sheet>
      ` : nothing}
      ${reset.sheet.value === "erase-second" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title=${t("settings.reset.eraseSecondTitle")} caption=${t("settings.reset.eraseSecondCaption")}
          @close=${() => reset.cancel()}>
          <div class="settings-row-caption">${t("settings.reset.eraseSecondBody")}</div>
          <div slot="actions" class="settings-sheet-actions">
            ${button(t("settings.reset.cancel"), () => reset.cancel())}
            <lc-button variant="danger" ?disabled=${reset.countdown.value > 0} @click=${() => void reset.erase()}>
              ${reset.countdown.value > 0 ? t("settings.reset.eraseCountdown", { count: String(reset.countdown.value) }) : t("settings.reset.erase")}
            </lc-button>
          </div>
        </carlos-sheet>
      ` : nothing}
      ${reset.sheet.value === "import-list" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title=${t("settings.reset.chooseExportTitle")} caption=${t("settings.reset.chooseExportCaption")}
          @close=${() => reset.cancel()}>
          ${files.length === 0
            ? html`<div class="settings-row-caption">${t("settings.reset.noExports")}</div>`
            : html`<div class="settings-rows">
                ${files.map((name) => key(name, item(name, "", endBox(button(t("settings.reset.choose"), () => reset.chooseImport(name), { primary: true })))))}
              </div>`}
          <div slot="actions" class="settings-sheet-actions">${button(t("settings.reset.cancel"), () => reset.cancel())}</div>
        </carlos-sheet>
      ` : nothing}
      ${reset.sheet.value === "import-confirm" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title=${t("settings.reset.restoreTitle")} caption=${reset.importName.value}
          @close=${() => reset.cancel()}>
          <div class="settings-row-caption">${t("settings.reset.restoreBody")}</div>
          <div class="settings-item">
            <lc-input type="password" autocomplete="off" spellcheck="false" class="security-input" placeholder=${t("settings.reset.restorePassphrasePlaceholder")} aria-label=${t("settings.reset.passphraseAria")}
              .value=${reset.importPassphrase.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => reset.setImportPassphrase(event.detail.value)}></lc-input>
          </div>
          <div slot="actions" class="settings-sheet-actions">
            ${button(t("settings.reset.cancel"), () => reset.cancel())}
            ${button(busy === "import" ? t("settings.reset.restoring") : t("settings.reset.restore"), () => void reset.importData(), { primary: true, disabled: busy.length > 0 })}
          </div>
        </carlos-sheet>
      ` : nothing}
      ${listError !== null && listError !== undefined ? html`<p class="settings-error">${String(listError)}</p>` : nothing}
    `;
  }
}

View.register("carlos-settings-reset", SettingsReset);
