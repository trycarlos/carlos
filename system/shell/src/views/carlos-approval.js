/** Closing the approval sheet denies the operation. */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import approval from "../controllers/approval.js";
import { currentField, pinReady, pinWords } from "../lib/pin.js";
import { button } from "./carlos-settings-parts.js";

/** @import { ApprovalSheet } from "../controllers/approval.js" */
/** @import { Installed, SecretKind } from "../../../backend/contract.ts" */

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

  /** @param {string} command @returns {ReturnType<typeof html>} */
  rootAsked(command) {
    return html`
      <p class="approval-ask">${t("shell.approval.rootAsks")}</p>
      <p class="approval-operation approval-command" dir="auto">${command}</p>
    `;
  }

  /** @param {Installed} app @param {string} action @returns {ReturnType<typeof html>} */
  appAsked(app, action) {
    return html`
      <div class="approval-app">
        <carlos-app-mark .app=${app}></carlos-app-mark>
        <p class="approval-ask"><b><bdi>${app.name}</bdi></b> ${t("shell.approval.appAsks")}</p>
      </div>
      <p class="approval-operation approval-action" dir="auto">“<bdi>${action}</bdi>”</p>
    `;
  }

  render() {
    const sheet = approval.sheet.value;
    if (sheet === null) return nothing;
    const root = sheet.requester === "root";
    const asked = root ? this.rootAsked(sheet.operation) : sheet.app === null ? null : this.appAsked(sheet.app, sheet.operation);
    if (asked === null) return nothing;
    const title = t(root ? "shell.approval.rootTitle" : "shell.approval.appTitle");
    return html`<carlos-sheet class="approval" ?open=${true} ?grip=${true} title=${title} @close=${() => void approval.deny()}>
      ${asked}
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
