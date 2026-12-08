/**
 * @file The PIN sheet: set, change or remove the password the lock asks for, one step at a time.
 * The same sheet is shown from Settings › Lock and from the last step of setup.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import pin from "../controllers/pin.js";
import { pinReady, pinReasonText, pinStepText } from "../lib/pin.js";
import { button } from "./carlos-settings-parts.js";

/** @import { PinSheet } from "../controllers/pin.js" */

class SettingsPin extends View {
  updated() {
    this.focusSoon(20);
  }

  /**
   * The step's field takes the focus, which opens the keyboard: on the sheet's first frame the
   * field is not drawn yet, so it is tried again on the next frames until it is.
   * @param {number} tries
   */
  focusSoon(tries) {
    if (!this.isConnected || pin.sheet.peek() === null) return;
    const input = this.$(".pin-input input");
    if (input instanceof HTMLInputElement) {
      if (document.activeElement !== input) input.focus();
      if (document.activeElement === input) return;
    }
    if (tries > 0) requestAnimationFrame(() => this.focusSoon(tries - 1));
  }

  focusInput() {
    const input = this.$(".pin-input input");
    if (input instanceof HTMLInputElement) input.focus();
  }

  /** @param {PinSheet} sheet @returns {string} */
  actionLabel(sheet) {
    if (sheet.step === "confirm") return t("settings.pin.save");
    if (sheet.mode === "remove") return t("settings.pin.remove");
    return t("settings.pin.next");
  }

  /** @param {PinSheet} sheet @returns {ReturnType<typeof html>} */
  entry(sheet) {
    const hint = sheet.step === "confirm" || sheet.mode === "remove" ? "done" : "next";
    return html`
      <div class="pin-field" @click=${() => this.focusInput()}>
        <div class="pin-dots" aria-hidden="true">
          ${[...sheet.value].map((_, index) => key(String(index), html`<span class="pin-dot"></span>`))}
        </div>
        <lc-input type="password" class="pin-input" inputmode="numeric" enterkeyhint=${hint} autocomplete="off" spellcheck="false"
          aria-label=${t(pinStepText(sheet.step, sheet.mode).title)} .value=${sheet.value}
          @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => pin.type(event.detail.value)}
          @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (pinReady(sheet.value)) void pin.next();
          }}></lc-input>
      </div>
      ${sheet.error.length > 0 ? html`<p class="pin-error">${sheet.error}</p>` : nothing}
      ${sheet.wait > 0 ? html`<p class="pin-note">${t("settings.pin.error.wait", { seconds: String(sheet.wait) })}</p>` : nothing}
    `;
  }

  /** @param {PinSheet} sheet @returns {ReturnType<typeof html> | typeof nothing} */
  body(sheet) {
    if (sheet.step === "saving") return nothing;
    if (sheet.step === "done") {
      return html`<div slot="actions" class="pin-actions">${button(t("settings.pin.done"), () => pin.close(), { primary: true })}</div>`;
    }
    if (sheet.step === "error") {
      const reason = pinReasonText(sheet.reason);
      return html`
        ${reason.length > 0 ? html`<p class="pin-note">${t(reason)}</p>` : nothing}
        <div slot="actions" class="pin-actions">
          ${button(t("settings.pin.cancel"), () => pin.close())}
          ${button(t("settings.pin.tryAgain"), () => pin.restart(), { primary: true })}
        </div>
      `;
    }
    return html`
      ${this.entry(sheet)}
      <div slot="actions" class="pin-actions">
        ${button(t("settings.pin.cancel"), () => pin.close())}
        ${button(this.actionLabel(sheet), () => void pin.next(), { primary: true, disabled: !pinReady(sheet.value) })}
      </div>
    `;
  }

  render() {
    const sheet = pin.sheet.value;
    if (sheet === null) return nothing;
    const text = pinStepText(sheet.step, sheet.mode);
    return html`
      <carlos-sheet class="settings-pin" ?open=${true} ?grip=${true} title=${t(text.title)}
        caption=${text.caption.length > 0 ? t(text.caption) : ""} @close=${() => pin.close()}>
        ${this.body(sheet)}
      </carlos-sheet>
    `;
  }
}

View.register("carlos-settings-pin", SettingsPin);
