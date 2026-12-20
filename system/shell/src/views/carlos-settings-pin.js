/**
 * @file The lock secret sheet: set, change or remove the PIN or password the lock asks for, one step
 * at a time. The same sheet is shown from Settings › Lock and from the last step of setup. A PIN is
 * typed into a hidden field and shown as dots; a password, offered on the desktop form, is typed
 * into a masked field.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import pin, { fieldOf } from "../controllers/pin.js";
import system from "../controllers/system.js";
import { pinReady, pinStepText } from "../lib/pin.js";
import { button, choices } from "./carlos-settings-parts.js";

/** @import { PinSheet } from "../controllers/pin.js" */
/** @import { PinField } from "../lib/pin.js" */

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

  /** @param {PinSheet} sheet @param {PinField} field @param {string} title @returns {ReturnType<typeof html>} */
  entry(sheet, field, title) {
    const hint = sheet.step === "confirm" || sheet.mode === "remove" ? "done" : "next";
    const input = html`
      <lc-input type="password" class=${"pin-input" + (field.digits ? "" : " pin-text")} inputmode=${field.digits ? "numeric" : "text"}
        enterkeyhint=${hint} autocomplete="off" spellcheck="false"
        aria-label=${title} .value=${sheet.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => pin.type(event.detail.value)}
        @keydown=${(/** @type {KeyboardEvent} */ event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (pinReady(sheet.value, field)) void pin.next();
        }}></lc-input>
    `;
    return html`
      ${sheet.step === "choose" && system.mode.value === "desktop"
        ? choices(t("settings.pin.kind"), [{ value: "pin", label: t("settings.pin.kindPin") }, { value: "password", label: t("settings.pin.kindPassword") }],
          sheet.kind, (value) => pin.choose(value === "password" ? "password" : "pin"))
        : nothing}
      ${field.digits
        ? html`
          <div class="pin-field" @click=${() => this.focusInput()}>
            <div class="pin-dots" aria-hidden="true">
              ${[...sheet.value].map((_, index) => key(String(index), html`<span class="pin-dot"></span>`))}
            </div>
            ${input}
          </div>
        `
        : html`<div class="pin-field">${input}</div>`}
      ${sheet.error.length > 0 ? html`<p class="pin-error">${sheet.error}</p>` : nothing}
      ${sheet.wait > 0 ? html`<p class="pin-note">${t("settings.pin.error.wait", { seconds: String(sheet.wait) })}</p>` : nothing}
    `;
  }

  /** @param {PinSheet} sheet @param {PinField | null} field @param {string} title @returns {ReturnType<typeof html> | typeof nothing} */
  body(sheet, field, title) {
    if (sheet.step === "saving") return nothing;
    const reason = sheet.reason.length > 0 ? html`<p class="pin-note">${sheet.reason}</p>` : nothing;
    if (sheet.step === "done") return html`${reason}<div slot="actions" class="pin-actions">${button(t("settings.pin.done"), () => pin.close(), { primary: true })}</div>`;
    if (sheet.step === "error" || field === null)
      return html`
        ${reason}
        <div slot="actions" class="pin-actions">
          ${button(t("settings.pin.cancel"), () => pin.close())}
          ${button(t("settings.pin.tryAgain"), () => pin.restart(), { primary: true })}
        </div>
      `;
    return html`
      ${this.entry(sheet, field, title)}
      <div slot="actions" class="pin-actions">
        ${button(t("settings.pin.cancel"), () => pin.close())}
        ${button(this.actionLabel(sheet), () => void pin.next(), { primary: true, disabled: !pinReady(sheet.value, field) })}
      </div>
    `;
  }

  render() {
    const sheet = pin.sheet.value;
    if (sheet === null) return nothing;
    const text = pinStepText(sheet.step, sheet.mode, sheet.kind, sheet.said === null ? "none" : sheet.said.owner.kind);
    const field = fieldOf(sheet);
    const title = t(text.title);
    const caption = text.caption.length === 0 ? "" : field === null ? t(text.caption) : t(text.caption, { min: field.min, max: field.max });
    return html`
      <carlos-sheet class="settings-pin" ?open=${true} ?grip=${true} title=${title} caption=${caption} @close=${() => pin.close()}>
        ${this.body(sheet, field, title)}
      </carlos-sheet>
    `;
  }
}

View.register("carlos-settings-pin", SettingsPin);
