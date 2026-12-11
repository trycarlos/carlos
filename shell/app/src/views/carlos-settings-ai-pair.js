/**
 * @file The pairing sheet reached from Settings › AI › Pair a computer: scan the code the host
 * shows, paste the link it printed, or type its address for the six-digit code. The sheet says
 * when it is pairing, when it is done, and when the computer refuses.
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

  /** @param {string} label @param {() => void} onClick */
  word(label, onClick) {
    return html`<lc-button class="settings-btn settings-sheet-word" variant="ghost" @click=${onClick}>${label}</lc-button>`;
  }

  scanMethod() {
    const frame = carlosAi.pairPreview.value;
    return html`
      <p class="settings-note settings-ai-scan-title">${t("settings.ai.scanTitle")}</p>
      <div class="settings-ai-scan">
        ${frame.length > 0 ? html`<img class="settings-ai-scan-frame" src=${frame} alt=${t("settings.ai.scanTitle")} />` : html`<div class="settings-ai-scan-frame"></div>`}
      </div>
      <p class="settings-note">${t("settings.ai.scanHint")}</p>
      <div slot="actions" class="settings-sheet-actions">${button(t("settings.ai.cancel"), () => carlosAi.closePairing())}</div>
    `;
  }

  pasteMethod() {
    return html`
      <div class="settings-sheet-field">
        <label class="settings-sheet-label">${t("settings.ai.linkLabel")}
          <lc-input type="text" class="settings-sheet-input" autocomplete="off" autocapitalize="off" spellcheck="false"
            placeholder="carlos-pair:1?a=…" .value=${carlosAi.pairLink.value}
            @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => carlosAi.setLink(event.detail.value)}
            @keydown=${(/** @type {KeyboardEvent} */ event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void carlosAi.pairByLink(carlosAi.pairLink.value);
            }}></lc-input>
        </label>
      </div>
      <p class="settings-note">${t("settings.ai.linkCaption")}</p>
      ${carlosAi.pairError.value.length > 0 ? html`<div class="settings-error">${carlosAi.pairError.value}</div>` : nothing}
      <div slot="actions" class="settings-sheet-actions">
        ${button(t("settings.ai.cancel"), () => carlosAi.closePairing())}
        ${button(t("settings.ai.pairAction"), () => void carlosAi.pairByLink(carlosAi.pairLink.value), { primary: true, disabled: carlosAi.pairLink.value.trim().length === 0 })}
      </div>
    `;
  }

  addressMethod() {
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

  chooseStep() {
    const method = carlosAi.pairMethod.value;
    return html`
      ${method === "scan" ? this.scanMethod() : nothing}
      ${method === "paste" ? this.pasteMethod() : nothing}
      ${method === "address" ? this.addressMethod() : nothing}
      <div class="settings-sheet-switches">
        ${method !== "scan" ? this.word(t("settings.ai.useScan"), () => carlosAi.setPairMethod("scan")) : nothing}
        ${method !== "paste" ? this.word(t("settings.ai.pasteInstead"), () => carlosAi.setPairMethod("paste")) : nothing}
        ${method !== "address" ? this.word(t("settings.ai.useAddress"), () => carlosAi.setPairMethod("address")) : nothing}
      </div>
    `;
  }

  workingStep() {
    const host = carlosAi.pairHostName.value;
    return html`
      <p class="settings-note">${host.length > 0 ? t("settings.ai.pairingWith", { name: host }) : t("settings.ai.pairing")}</p>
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
        ${step === "choose" ? this.chooseStep() : nothing}
        ${step === "working" ? this.workingStep() : nothing}
        ${step === "code" ? this.codeStep() : nothing}
        ${step === "paired" ? this.pairedStep() : nothing}
        ${step === "error" ? this.errorStep() : nothing}
      </carlos-sheet>
    `;
  }
}

View.register("carlos-settings-ai-pair", SettingsAiPair);
