/**
 * @file Settings › AI: the switch that turns Carlos off, the agent that answers through the paired
 * computer, the computer itself, the language Carlos listens for, and what may run behind the lock.
 * Pairing opens its own sheet (carlos-settings-ai-pair.js).
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import language from "../controllers/language.js";
import carlos from "../controllers/carlos.js";
import carlosAi from "../controllers/carlos-ai.js";
import settings from "../controllers/settings.js";
import carlosSpeech from "../lib/carlos-speech.js";
import { LANGUAGE_CHOICES, choiceLabel } from "../lib/settings.js";
import { actionItem, button, choices, group, item, toggle, valueText } from "./carlos-settings-parts.js";
import { publicRoutes } from "../lib/host-routes.js";

class SettingsAi extends View {
  connected() {
    void carlosSpeech.refresh();
    void carlosAi.refreshComputers();
    return null;
  }

  /** @param {import("../lib/carlos-keys.js").PairingRecord} record @returns {string} */
  routesCaption(record) {
    const routes = publicRoutes(record);
    const parts = [];
    if (routes.home.length > 0) parts.push(t("settings.ai.routeHome", { url: routes.home }));
    if (routes.internet.length > 0) parts.push(t("settings.ai.routeInternet", { url: routes.internet }));
    else parts.push(t("settings.ai.routeInternetUnknown"));
    if (routes.last === "home") parts.push(t("settings.ai.answeredHome"));
    if (routes.last === "internet") parts.push(t("settings.ai.answeredInternet"));
    return parts.length > 0 ? parts.join(" · ") : t("settings.ai.pairedCaption");
  }

  computers() {
    const list = carlosAi.computers.value;
    if (list.length === 0)
      return [
        actionItem(
          t("settings.ai.pair"),
          t("settings.ai.pairCaption"),
          html`<lc-icon name="os-chevron"></lc-icon>`,
          () => carlosAi.openPairing(),
        ),
      ];
    return [
      ...list.map((record) =>
        item(
          record.hostName,
          this.routesCaption(record),
          html`${valueText(t("settings.ai.yourComputer"))}${button(t("settings.ai.forget"), () => void carlosAi.forgetComputer(record.id))}`,
        ),
      ),
      actionItem(
        t("settings.ai.pairAnother"),
        t("settings.ai.pairAnotherCaption"),
        html`<lc-icon name="os-chevron"></lc-icon>`,
        () => carlosAi.openPairing(),
      ),
    ];
  }

  render() {
    const current = language.current.value;
    const voiceCaption = !carlosSpeech.ready.value && carlosSpeech.reason.value.length > 0
      ? carlosSpeech.reason.value
      : t("settings.ai.speaksCaption");
    return html`
      ${group("", [
        item(
          t("settings.ai.carlos"),
          t("settings.ai.carlosCaption"),
          toggle(carlosAi.enabled.value, t("settings.ai.carlos"), false, () => carlosAi.setEnabled(!carlosAi.enabled.value)),
        ),
        item(
          t("settings.ai.speaks"),
          voiceCaption,
          toggle(carlosSpeech.speaks.value, t("settings.ai.speaks"), false, () => carlosSpeech.setSpeaks(!carlosSpeech.speaks.value)),
        ),
        item(
          t("settings.ai.notifyFinished"),
          t("settings.ai.notifyFinishedCaption"),
          toggle(carlosAi.notifyFinished.value, t("settings.ai.notifyFinished"), false, () => carlosAi.setNotifyFinished(!carlosAi.notifyFinished.value)),
        ),
        item(
          t("settings.ai.answersWith"),
          t("settings.ai.answersCaption"),
          choices(
            t("settings.ai.answersWith"),
            [
              { value: "claude", label: "Claude" },
              { value: "opencode", label: "DeepSeek" },
            ],
            carlos.agent.value,
            (value) => carlos.setAgent(value),
          ),
        ),
        ...this.computers(),
        actionItem(
          t("settings.ai.language"),
          t("settings.ai.languageCaption"),
          valueText(choiceLabel(LANGUAGE_CHOICES, current, current)),
          () => settings.setPage("region"),
        ),
        item(
          t("settings.ai.behindLock"),
          t("settings.ai.behindLockCaption"),
          valueText(t("settings.ai.behindLockAlarms")),
        ),
      ])}
      <p class="settings-note settings-ai-note">${t("settings.ai.note")}</p>
      ${carlosAi.pairingOpen.value ? html`<carlos-settings-ai-pair></carlos-settings-ai-pair>` : nothing}
    `;
  }
}

View.register("carlos-settings-ai", SettingsAi);
