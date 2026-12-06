import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import permissions from "../controllers/permissions.js";
import { sentenceKeyOf } from "../lib/permissions.js";

/** @typedef {ReturnType<typeof html>} Template */

class PermissionPrompt extends View {
  render() {
    const prompt = permissions.prompt.value;
    if (prompt === null) return nothing;
    return html`<carlos-sheet ?open=${true} ?grip=${true} @close=${() => void permissions.answer("dismiss")}>
      <div class="perm-head">
        <div class="perm-icon">
          ${prompt.system !== null
            ? html`<span class="perm-globe"><lc-icon name=${prompt.system === "weather" ? "os-sun" : "os-settings"} size="28"></lc-icon></span>`
            : prompt.app !== null
              ? html`<carlos-app-mark .app=${prompt.app}></carlos-app-mark>`
              : html`<span class="perm-globe"><lc-icon name="os-globe" size="28"></lc-icon></span>`}
        </div>
        <p class="perm-ask"><b>${prompt.who}</b> ${t("permissions.prompt.wants", { sentence: t(sentenceKeyOf(prompt.permission.id)) })}</p>
      </div>
      <div class="perm-actions">
        <button type="button" class="perm-choice primary" data-choice="allow" @click=${() => void permissions.answer("allow")}>${prompt.system !== null ? t("permissions.prompt.allow") : prompt.app === null ? t("permissions.prompt.site") : t("permissions.prompt.app")}</button>
        <button type="button" class="perm-choice" data-choice="once" @click=${() => void permissions.answer("once")}>${t("permissions.prompt.once")}</button>
        <button type="button" class="perm-choice" data-choice="refuse" @click=${() => void permissions.answer("refuse")}>${t("permissions.prompt.refuse")}</button>
      </div>
    </carlos-sheet>`;
  }
}

View.register("carlos-permission-prompt", PermissionPrompt);
