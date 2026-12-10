/**
 * @file The pairing sheet reached from Settings › AI › Pair a computer: the computer's address, the
 * six-digit code to type on it, and the answer when it is done or refuses.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import carlosAi from "../controllers/carlos-ai.js";
import { button } from "./carlos-settings-parts.js";

class SettingsAiPair extends View {
  codeText() {
    const code = carlosAi.pairCode.value;
    return code.length === 6 ? code.slice(0, 3) + " " + code.slice(3) : code;
  }

  addressStep() {
    return html`
      <div class="settings-sheet-field">
        <label class="settings-sheet-label">${t("settings.ai.addressLabel")}
          <lc-input type="text" class="settings-sheet-input" autocomplete="off" autocapitalize="off" spellcheck="false"
            placeholder="http://192.168.15.57:8765" .value=${carlosAi.pairAddress.value}
            @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => carlosAi.setAddress(event.detail.value)}
            @keydown=${(/** @type {KeyboardEvent} */ event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void carlosAi.pair();
            }}></lc-input>
        </label>
      </div>
      <p class="settings-note">${t("settings.ai.addressCaption")}</p>
      ${carlosAi.pairError.value.length > 0 ? html`<div class="settings-error">${carlosAi.pairError.value}</div>` : nothing}
      <div slot="actions" class="settings-sheet-actions">
        ${button(t("settings.ai.cancel"), () => carlosAi.closePairing())}
        ${button(t("settings.ai.pairAction"), () => void carlosAi.pair(), { primary: true, disabled: carlosAi.pairAddress.value.trim().length === 0 })}
      </div>
    `;
  }

  workingStep() {
    return html`
      <p class="settings-note">${t("settings.ai.pairing")}</p>
      <div slot="actions" class="settings-sheet-actions">${button(t("settings.ai.cancel"), () => carlosAi.closePairing())}</div>
    `;
  }

  codeStep() {
    return html`
      <p class="settings-note">${t("settings.ai.typeCode")}</p>
      <div class="settings-ai-code" role="status">${this.codeText()}</div>
      <p class="settings-note">${t("settings.ai.waiting")}</p>
      <div slot="actions" class="settings-sheet-actions">${button(t("settings.ai.cancel"), () => carlosAi.closePairing())}</div>
    `;
  }

  pairedStep() {
    return html`
      <p class="settings-ai-paired">${t("settings.ai.paired", { name: carlosAi.pairedHostName.value })}</p>
      <div slot="actions" class="settings-sheet-actions">${button(t("settings.ai.done"), () => carlosAi.closePairing(), { primary: true })}</div>
    `;
  }

  errorStep() {
    return html`
      <p class="settings-ai-paired">${t("settings.ai.failed")}</p>
      ${carlosAi.pairError.value.length > 0 ? html`<div class="settings-error">${carlosAi.pairError.value}</div>` : nothing}
      <div slot="actions" class="settings-sheet-actions">
        ${button(t("settings.ai.tryAgain"), () => carlosAi.openPairing())}
        ${button(t("settings.ai.done"), () => carlosAi.closePairing(), { primary: true })}
      </div>
    `;
  }

  render() {
    if (!carlosAi.pairingOpen.value) return nothing;
    const step = carlosAi.pairStep.value;
    return html`
      <carlos-sheet class="settings-sheet settings-ai-pair" ?open=${true} ?grip=${true} title=${t("settings.ai.pairTitle")} @close=${() => carlosAi.closePairing()}>
        ${step === "address" ? this.addressStep() : nothing}
        ${step === "working" ? this.workingStep() : nothing}
        ${step === "code" ? this.codeStep() : nothing}
        ${step === "paired" ? this.pairedStep() : nothing}
        ${step === "error" ? this.errorStep() : nothing}
      </carlos-sheet>
    `;
  }
}

View.register("carlos-settings-ai-pair", SettingsAiPair);
