/**
 * @file The save-password prompt: a site sent a login carlOS does not know, and the person chooses
 * whether to save it (or replace the saved one), not now, or never for that site.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import passwords from "../controllers/passwords.js";
import { hostOfOrigin } from "../lib/passwords.js";

class PasswordPrompt extends View {
  render() {
    const prompt = passwords.prompt.value;
    if (prompt === null) return nothing;
    const host = hostOfOrigin(prompt.origin);
    const update = prompt.ask === "update";
    return html`<carlos-sheet ?open=${true} ?grip=${true} @close=${() => passwords.answer("dismiss")}>
      <div class="pass-head">
        <div class="pass-icon"><lc-icon name="os-lock" size="28"></lc-icon></div>
        <p class="pass-ask">${update ? t("passwords.prompt.updateTitle", { host }) : t("passwords.prompt.saveTitle", { host })}</p>
        <p class="pass-caption">${update ? t("passwords.prompt.updateCaption", { username: prompt.username }) : t("passwords.prompt.saveCaption")}</p>
      </div>
      <div class="pass-actions">
        <button type="button" class="pass-choice primary" data-choice="save" @click=${() => passwords.answer(update ? "update" : "save")}>${update ? t("passwords.prompt.update") : t("passwords.prompt.save")}</button>
        <button type="button" class="pass-choice" data-choice="not-now" @click=${() => passwords.answer("dismiss")}>${t("passwords.prompt.notNow")}</button>
        <button type="button" class="pass-choice" data-choice="never" @click=${() => passwords.answer("never")}>${t("passwords.prompt.never")}</button>
      </div>
    </carlos-sheet>`;
  }
}

View.register("carlos-password-prompt", PasswordPrompt);
