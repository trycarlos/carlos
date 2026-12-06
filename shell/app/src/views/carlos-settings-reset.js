import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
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
        item("Reset settings", "Every setting back to its default, except your name. Your apps, your data and your PIN stay.",
          endBox(button(busy === "settings" ? "Resetting…" : "Reset", () => void reset.resetSettings(), { disabled: busy.length > 0 }))),
      ])}
      ${group("Your data", [
        html`
          <div class="settings-item">
            <lc-input type="password" autocomplete="off" spellcheck="false" class="security-input" placeholder="Passphrase, or leave empty" aria-label="Passphrase for the export"
              .value=${reset.passphrase.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => reset.setPassphrase(event.detail.value)}></lc-input>
          </div>
        `,
        actionItem("Save your data", "Your tasks, contacts, messages, calls, photos' and music's records and your apps, in a tar in Downloads. Sites' logins stay on the phone. A passphrase encrypts it; empty leaves it unencrypted, so keep it safe.",
          endBox(button(busy === "export" ? "Saving…" : "Save", () => void reset.saveData(), { primary: true, disabled: busy.length > 0 })),
          () => void reset.saveData(), busy.length > 0),
        actionItem("Restore your data", "Pick an export in Downloads. It replaces what is on this phone now, and the session restarts.",
          endBox(button("Choose an export…", () => void reset.openImport(), { disabled: busy.length > 0 })),
          () => void reset.openImport(), busy.length > 0),
      ])}
      ${group("Erase", [
        item("Also erase my files", "Pictures, Music, Downloads and Documents, with everything else.", endBox(toggle(reset.keepFiles.value, "Also erase my files", busy.length > 0, () => reset.setKeepFiles(!reset.keepFiles.value)))),
        item("Erase everything", "Your data, apps, settings and the browser's data. This cannot be undone. Your PIN stays; change it in Settings › Lock.",
          endBox(button("Erase…", () => reset.beginErase(), { disabled: busy.length > 0 }))),
      ])}
      ${reset.sheet.value === "erase-first" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title="Erase everything on this phone?" caption="Your data, apps, settings and the browser's data go; sites' logins too. Your PIN stays; change it in Settings › Lock."
          @close=${() => reset.cancel()}>
          <div class="settings-row-caption">
            ${reset.keepFiles.value
              ? "Pictures, Music, Downloads and Documents go too."
              : "Your files in Pictures, Music, Downloads and Documents stay. Tick “Also erase my files” to remove them."}
          </div>
          <div slot="actions" class="settings-sheet-actions">
            ${button("Cancel", () => reset.cancel())}
            ${button("Continue", () => reset.continueErase(), { primary: true })}
          </div>
        </carlos-sheet>
      ` : nothing}
      ${reset.sheet.value === "erase-second" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title="Erase everything?" caption="This cannot be undone."
          @close=${() => reset.cancel()}>
          <div class="settings-row-caption">The phone starts again as new, and setup runs again.</div>
          <div slot="actions" class="settings-sheet-actions">
            ${button("Cancel", () => reset.cancel())}
            <lc-button variant="danger" ?disabled=${reset.countdown.value > 0} @click=${() => void reset.erase()}>
              ${reset.countdown.value > 0 ? "Erase (" + reset.countdown.value + ")" : "Erase"}
            </lc-button>
          </div>
        </carlos-sheet>
      ` : nothing}
      ${reset.sheet.value === "import-list" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title="Choose an export" caption="The carlOS exports in Downloads."
          @close=${() => reset.cancel()}>
          ${files.length === 0
            ? html`<div class="settings-row-caption">No exports in Downloads.</div>`
            : html`<div class="settings-rows">
                ${files.map((name) => key(name, item(name, "", endBox(button("Choose", () => reset.chooseImport(name), { primary: true })))))}
              </div>`}
          <div slot="actions" class="settings-sheet-actions">${button("Cancel", () => reset.cancel())}</div>
        </carlos-sheet>
      ` : nothing}
      ${reset.sheet.value === "import-confirm" ? html`
        <carlos-sheet ?open=${true} ?grip=${true} title="Restore this export?" caption=${reset.importName.value}
          @close=${() => reset.cancel()}>
          <div class="settings-row-caption">It replaces your data, apps and settings on this phone, then the session restarts.</div>
          <div class="settings-item">
            <lc-input type="password" autocomplete="off" spellcheck="false" class="security-input" placeholder="Passphrase, if it had one" aria-label="Passphrase for the export"
              .value=${reset.importPassphrase.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => reset.setImportPassphrase(event.detail.value)}></lc-input>
          </div>
          <div slot="actions" class="settings-sheet-actions">
            ${button("Cancel", () => reset.cancel())}
            ${button(busy === "import" ? "Restoring…" : "Restore", () => void reset.importData(), { primary: true, disabled: busy.length > 0 })}
          </div>
        </carlos-sheet>
      ` : nothing}
      ${listError !== null && listError !== undefined ? html`<p class="settings-error">${String(listError)}</p>` : nothing}
    `;
  }
}

View.register("carlos-settings-reset", SettingsReset);
