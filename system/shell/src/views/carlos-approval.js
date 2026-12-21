/** Closing the approval sheet denies the operation. */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import approval from "../controllers/approval.js";
import { currentField, pinReady, pinWords } from "../lib/pin.js";
import { button } from "./carlos-settings-parts.js";

/** @import { ApprovalSheet } from "../controllers/approval.js" */
/** @import { SecretKind } from "../../../backend/contract.ts" */

class ApprovalView extends View {
  updated() {
    this.focusSoon(20);
  }

  /** @param {number} tries */
  focusSoon(tries) {
    if (!this.isConnected || approval.sheet.peek() === null) return;
    const input = this.$(".approval-secret input");
    if (input instanceof HTMLInputElement) {
      if (document.activeElement !== input) input.focus();
      if (document.activeElement === input) return;
    }
    if (tries > 0) requestAnimationFrame(() => this.focusSoon(tries - 1));
  }

  /** @param {ApprovalSheet} sheet @param {SecretKind} owner @returns {ReturnType<typeof html>} */
  entry(sheet, owner) {
    /** @param {string} key */
    const words = (key) => t(pinWords(key, owner.kind));
    const ready = !sheet.busy && pinReady(sheet.value, currentField(owner));
    return html`
      <lc-input type="password" class="approval-secret" inputmode=${owner.kind === "pin" ? "numeric" : "text"} enterkeyhint="done"
        autocomplete="off" spellcheck="false" aria-label=${words("shell.approval.secret")} .value=${sheet.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => approval.type(event.detail.value)}
        @keydown=${(/** @type {KeyboardEvent} */ event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (ready) void approval.approve();
        }}></lc-input>
      <p class=${sheet.error.length > 0 ? "approval-error" : "approval-note"}>${sheet.error.length > 0 ? sheet.error : words("shell.approval.caption")}</p>
      ${sheet.wait > 0 ? html`<p class="approval-note">${t("shell.approval.wait", { seconds: String(sheet.wait) })}</p>` : nothing}
      <div slot="actions" class="approval-actions">
        ${button(t("shell.approval.deny"), () => void approval.deny(), { disabled: sheet.busy })}
        ${button(sheet.busy ? t("shell.approval.checking") : t("shell.approval.approve"), () => void approval.approve(), { primary: true, disabled: !ready })}
      </div>
    `;
  }

  render() {
    const sheet = approval.sheet.value;
    if (sheet === null) return nothing;
    return html`<carlos-sheet class="approval" ?open=${true} ?grip=${true} title=${t("shell.approval.title")} @close=${() => void approval.deny()}>
      <p class="approval-operation">${sheet.operation}</p>
      ${sheet.owner !== null
        ? this.entry(sheet, sheet.owner)
        : html`
          <p class="approval-error">${sheet.error.length > 0 ? sheet.error : t("shell.approval.noAnswer")}</p>
          <div slot="actions" class="approval-actions">
            ${button(t("shell.approval.deny"), () => void approval.deny(), { disabled: sheet.busy })}
            ${button(t("shell.approval.tryAgain"), () => void approval.retry(), { primary: true, disabled: sheet.busy })}
          </div>
        `}
    </carlos-sheet>`;
  }
}

View.register("carlos-approval", ApprovalView);
