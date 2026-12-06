import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import settings from "../controllers/settings.js";
import { updatesState } from "../lib/settings.js";
import { button, choices, endBox, group, item } from "./carlos-settings-parts.js";

/** @typedef {{ value: string, label: string }} ChannelOption */

/** @type {ReadonlyArray<ChannelOption>} */
const CHANNELS = [
  { value: "stable", label: "settings.updates.channel.stable" },
  { value: "testing", label: "settings.updates.channel.testing" },
];

class SettingsUpdates extends View {
  render() {
    const updates = settings.updates.value;
    const busy = settings.updatesBusy.value || (updates !== null && (updates.state === "checking" || updates.state === "installing"));
    return html`
      ${settings.updatesError.value.length > 0 ? html`<p class="settings-error">${settings.updatesError.value}</p>` : nothing}
      ${updates === null ? html`
        ${settings.updatesError.value.length === 0 ? html`<p class="settings-note">${t("settings.updates.checking")}</p>` : nothing}
      ` : html`
        ${group(null, [
          item(
            t("settings.updates.version", { version: updates.current.length > 0 ? updates.current : "…" }),
            updates.server.length > 0 ? t("settings.updates.server", { server: updates.server }) : t("settings.updates.noServer"),
            null,
          ),
        ])}
        ${group(t("settings.updates.channelGroup"), [
          item(
            updates.channel === "testing" ? t("settings.updates.channel.testing") : t("settings.updates.channel.stable"),
            updates.channel === "testing" ? t("settings.updates.channel.testingCaption") : t("settings.updates.channel.stableCaption"),
            choices(t("settings.updates.channelLabel"), CHANNELS.map((entry) => ({ value: entry.value, label: t(entry.label) })), updates.channel, (value) => void settings.setChannel(/** @type {"stable" | "testing"} */ (value)), busy),
          ),
        ])}
        ${this.changes(updates)}
        ${group(null, [item(t("settings.updates.label"), t("settings.updates.caption"), this.actions(updates, busy))])}
      `}
    `;
  }

  /** @param {import("../../../contract.ts").Updates} updates */
  changes(updates) {
    const entries = Array.isArray(updates.changes) ? updates.changes : [];
    if (entries.length === 0) return nothing;
    return group(t("settings.updates.changesGroup"), entries.map((change) =>
      item(change.name, change.from.length > 0 ? t("settings.updates.changeFromTo", { from: change.from, to: change.to }) : t("settings.updates.changeTo", { to: change.to })),
    ));
  }

  /** @param {import("../../../contract.ts").Updates} updates @param {boolean} busy */
  actions(updates, busy) {
    if (settings.updatesConfirm.value)
      return endBox(
        html`<span class="settings-confirm">${t("settings.updates.restartNow")}</span>`,
        button(t("settings.updates.cancel"), () => { settings.updatesConfirm.value = false; }),
        button(t("settings.updates.restart"), () => void settings.doRestart(), { primary: true, disabled: settings.updatesBusy.value }),
      );

    const state = html`<span class="settings-state">${updatesState(updates)}</span>`;
    const back = updates.previous.length > 0 && !busy
      ? button(t("settings.updates.goBack", { version: updates.previous }), () => void settings.beginRollback())
      : nothing;

    if (updates.state === "installed")
      return endBox(state, back, button(t("settings.updates.restart"), () => { settings.updatesConfirm.value = true; }, { primary: true, disabled: busy }));

    if (updates.state === "checking" || updates.state === "installing")
      return endBox(state, button(updates.state === "checking" ? t("settings.updates.checking") : t("settings.updates.installing"), null, { primary: true, disabled: true }));

    if (updates.state === "idle" && updates.available.length > 0)
      return endBox(state, back, button(t("settings.updates.install", { version: updates.available }), () => void settings.beginInstall(), { primary: true, disabled: busy }));

    return endBox(state, back, button(t("settings.updates.check"), () => void settings.beginCheck(), { primary: true, disabled: busy }));
  }
}

View.register("carlos-settings-updates", SettingsUpdates);
