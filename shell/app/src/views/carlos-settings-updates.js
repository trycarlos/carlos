import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import updates, { noteParagraphs } from "../controllers/updates.js";
import { updatesState } from "../lib/settings.js";
import { button, choices, endBox, group, item } from "./carlos-settings-parts.js";

/** @typedef {{ value: string, label: string }} ChannelOption */

/** @type {ReadonlyArray<ChannelOption>} */
const CHANNELS = [
  { value: "stable", label: "settings.updates.channel.stable" },
  { value: "testing", label: "settings.updates.channel.testing" },
];

class SettingsUpdates extends View {
  connected() {
    void updates.reopen();
    return null;
  }

  render() {
    const current = updates.updates.value;
    const busy = updates.busy.value || (current !== null && (current.state === "checking" || current.state === "installing"));
    return html`
      ${updates.error.value.length > 0 ? html`<p class="settings-error">${updates.error.value}</p>` : nothing}
      ${current === null ? html`
        ${updates.error.value.length === 0 ? html`<p class="settings-note">${t("settings.updates.checking")}</p>` : nothing}
      ` : html`
        ${group(null, [
          item(
            t("settings.updates.version", { version: current.current.length > 0 ? current.current : "…" }),
            current.server.length > 0 ? t("settings.updates.server", { server: current.server }) : t("settings.updates.noServer"),
            null,
          ),
        ])}
        ${group(t("settings.updates.channelGroup"), [
          item(
            current.channel === "testing" ? t("settings.updates.channel.testing") : t("settings.updates.channel.stable"),
            current.channel === "testing" ? t("settings.updates.channel.testingCaption") : t("settings.updates.channel.stableCaption"),
            choices(t("settings.updates.channelLabel"), CHANNELS.map((entry) => ({ value: entry.value, label: t(entry.label) })), current.channel, (value) => void updates.setChannel(/** @type {"stable" | "testing"} */ (value)), busy),
          ),
        ])}
        ${this.notes(current)}
        ${this.changes(current)}
        ${group(null, [item(t("settings.updates.label"), t("settings.updates.caption"), this.actions(current, busy))])}
      `}
    `;
  }

  /** @param {import("../../../contract.ts").Updates} current */
  notes(current) {
    if (current.available.length === 0 || current.available === current.current) return nothing;
    const paragraphs = noteParagraphs(updates.notes.value);
    if (paragraphs.length === 0) return nothing;
    return group(t("settings.updates.notesGroup"), paragraphs.map((paragraph) => html`<p class="settings-note">${paragraph}</p>`));
  }

  /** @param {import("../../../contract.ts").Updates} current */
  changes(current) {
    const entries = Array.isArray(current.changes) ? current.changes : [];
    if (entries.length === 0) return nothing;
    return group(t("settings.updates.changesGroup"), entries.map((change) =>
      item(change.name, change.from.length > 0 ? t("settings.updates.changeFromTo", { from: change.from, to: change.to }) : t("settings.updates.changeTo", { to: change.to })),
    ));
  }

  /** @param {import("../../../contract.ts").Updates} current @param {boolean} busy */
  actions(current, busy) {
    if (updates.confirm.value)
      return endBox(
        html`<span class="settings-confirm">${t("settings.updates.restartNow")}</span>`,
        button(t("settings.updates.cancel"), () => { updates.confirm.value = false; }),
        button(t("settings.updates.restart"), () => void updates.restart(), { primary: true, disabled: updates.busy.value }),
      );

    const state = html`<span class="settings-state">${updatesState(current)}</span>`;
    const back = current.previous.length > 0 && !busy
      ? button(t("settings.updates.goBack", { version: current.previous }), () => void updates.rollback())
      : nothing;

    if (current.state === "installed")
      return endBox(state, back, button(t("settings.updates.restartAction"), () => { updates.confirm.value = true; }, { primary: true, disabled: busy }));

    if (current.state === "checking" || current.state === "installing")
      return endBox(state, button(current.state === "checking" ? t("settings.updates.checking") : t("settings.updates.installing"), null, { primary: true, disabled: true }));

    if (current.state === "idle" && current.available.length > 0)
      return endBox(state, back, button(t("settings.updates.install", { version: current.available }), () => void updates.install(), { primary: true, disabled: busy }));

    return endBox(state, back, button(t("settings.updates.check"), () => void updates.check(), { primary: true, disabled: busy }));
  }
}

View.register("carlos-settings-updates", SettingsUpdates);
