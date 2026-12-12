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

class SettingsAi extends View {
  connected() {
    void carlosSpeech.refresh();
    return null;
  }

  computer() {
    const name = carlos.paired.value;
    if (name.length === 0)
      return actionItem(
        t("settings.ai.pair"),
        t("settings.ai.pairCaption"),
        html`<lc-icon name="os-chevron"></lc-icon>`,
        () => carlosAi.openPairing(),
      );
    return item(
      t("settings.ai.yourComputer"),
      t("settings.ai.pairedCaption"),
      html`${valueText(name)}${button(t("settings.ai.forget"), () => void carlos.forgetComputer())}`,
    );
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
        this.computer(),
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
