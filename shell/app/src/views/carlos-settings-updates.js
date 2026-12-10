import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import updates from "../controllers/updates.js";
import { otherUpdates, relativeTime, updateNotes, updatesPhase, updateVersion } from "../lib/settings.js";
import { actionItem, button, choices, endBox, group, item } from "./carlos-settings-parts.js";

/** @import { Updates } from "../../../contract.ts" */

/** @typedef {ReturnType<typeof html>} Template */
/** @typedef {{ value: string, label: string }} ChannelOption */

/** @type {ReadonlyArray<ChannelOption>} */
const CHANNELS = [
  { value: "stable", label: "settings.updates.channel.stable" },
  { value: "testing", label: "settings.updates.channel.testing" },
];

class SettingsUpdates extends View {
  /** Whether the system packages beyond carlOS are shown. */
  othersOpen = signal(false);

  connected() {
    void updates.reopen();
    return null;
  }

  render() {
    const current = updates.updates.value;
    return html`
      ${this.hero(current)}
      ${current === null ? nothing : html`
        ${this.notes(current)}
        ${this.otherChanges(current)}
        ${this.settingsGroup(current)}
      `}
    `;
  }

  /** @param {Updates | null} current @returns {Template} */
  hero(current) {
    const error = updates.error.value;
    const state = current === null ? "checking" : current.state;
    const busy = updates.busy.value || state === "checking" || state === "installing";
    const currentVersion = current !== null && current.current.length > 0 ? updateVersion(current.current) : "…";

    if (error.length > 0 && state !== "checking" && state !== "installing")
      return this.heroBlock(
        t("settings.updates.errorTitle"),
        error,
        button(t("settings.updates.retry"), () => void updates.check(), { primary: true, disabled: updates.busy.value }),
      );

    if (current === null || state === "checking")
      return this.heroBlock(
        t("settings.updates.title", { version: currentVersion }),
        t("settings.updates.checkingLine"),
        button(t("settings.updates.check"), null, { primary: true, disabled: true }),
      );

    if (state === "installing") {
      const version = current.available.length > 0 ? updateVersion(current.available) : currentVersion;
      return this.heroBlock(t("settings.updates.installingTitle", { version }), t("settings.updates.installingLine"), nothing);
    }

    const phase = updatesPhase(current);

    if (phase === "error")
      return this.heroBlock(
        t("settings.updates.errorTitle"),
        current.message.length > 0 ? current.message : t("settings.updates.unknownError"),
        button(t("settings.updates.retry"), () => void updates.check(), { primary: true, disabled: updates.busy.value }),
      );

    if (phase === "restart") {
      const version = updateVersion(current.available.length > 0 ? current.available : current.current);
      return this.heroBlock(
        t("settings.updates.readyTitle", { version }),
        t("settings.updates.readyLine"),
        updates.confirm.value ? this.confirm() : button(t("settings.updates.restartAction"), () => { updates.confirm.value = true; }, { primary: true, disabled: busy }),
      );
    }

    if (phase === "available") {
      const version = updateVersion(current.available);
      const others = otherUpdates(current.changes).length;
      return this.heroBlock(
        t("settings.updates.availableTitle", { version }),
        others > 0
          ? t("settings.updates.availableLineWithOthers", { version: currentVersion })
          : t("settings.updates.availableLine", { version: currentVersion }),
        html`${button(t("settings.updates.install"), () => void updates.install(), { primary: true, disabled: busy })}${this.checkAgain(busy)}`,
      );
    }

    if (phase === "system") {
      const count = otherUpdates(current.changes).length;
      return this.heroBlock(
        t("settings.updates.systemAvailableTitle"),
        t(count === 1 ? "settings.updates.systemAvailableLine" : "settings.updates.systemAvailableLines", { count }),
        html`${button(t("settings.updates.installUpdates"), () => void updates.install(), { primary: true, disabled: busy })}${this.checkAgain(busy)}`,
      );
    }

    const checked = current.checked > 0
      ? t("settings.updates.upToDateLine", { when: relativeTime(current.checked) })
      : t("settings.updates.upToDateLineNoWhen");
    return this.heroBlock(
      t("settings.updates.title", { version: currentVersion }),
      checked,
      button(t("settings.updates.check"), () => void updates.check(), { primary: true, disabled: busy }),
    );
  }

  /**
   * Check for updates beside Install, so news that came after this one can be looked for too.
   * @param {boolean} busy
   * @returns {Template}
   */
  checkAgain(busy) {
    return button(t("settings.updates.check"), () => void updates.check(), { disabled: busy });
  }

  /** @returns {Template} */
  confirm() {
    return html`
      <div class="settings-updates-confirm">
        <span class="settings-updates-confirm-text">${updates.sessionRestartEnough() ? t("settings.updates.restartSessionNow") : t("settings.updates.restartNow")}</span>
        ${button(t("settings.updates.cancel"), () => { updates.confirm.value = false; })}
        ${button(t("settings.updates.restart"), () => void updates.restart(), { primary: true, disabled: updates.busy.value })}
      </div>
    `;
  }

  /**
   * @param {string} title
   * @param {string} line
   * @param {Template | typeof nothing} action
   * @returns {Template}
   */
  heroBlock(title, line, action) {
    return html`
      <div class="settings-updates-hero">
        <h2 class="settings-updates-title">${title}</h2>
        <p class="settings-updates-line">${line}</p>
        ${action === nothing ? nothing : html`<div class="settings-updates-action">${action}</div>`}
      </div>
    `;
  }

  /** @param {Updates} current @returns {Template | typeof nothing} */
  notes(current) {
    const available = (current.state === "installed" && current.available.length > 0) || (current.state === "idle" && current.available.length > 0 && current.available !== current.current);
    if (!available) return nothing;
    const blocks = updateNotes(updates.notes.value);
    if (blocks.length === 0) return nothing;
    return group(t("settings.updates.notesGroup"), [
      html`<div class="settings-updates-notes">
        ${blocks.map((block, index) => {
          if (block.kind === "heading") return html`<p class="settings-updates-note-heading" data-note=${index}>${block.text}</p>`;
          if (block.kind === "list") return html`<ul class="settings-updates-note-list" data-note=${index}>${block.items.map((text) => html`<li>${text}</li>`)}</ul>`;
          return html`<p class="settings-note" data-note=${index}>${block.text}</p>`;
        })}
      </div>`,
    ]);
  }

  /** @param {Updates} current @returns {Template | typeof nothing} */
  otherChanges(current) {
    const entries = Array.isArray(current.changes) ? otherUpdates(current.changes) : [];
    if (entries.length === 0) return nothing;
    const open = this.othersOpen.value;
    const label = t(entries.length === 1 ? "settings.updates.systemUpdate" : "settings.updates.systemUpdates", { count: entries.length });
    return group(t("settings.updates.otherGroup"), [
      actionItem(label, "", endBox(html`<lc-icon name=${open ? "os-up" : "os-down"}></lc-icon>`), () => { this.othersOpen.value = !open; }),
      ...(open ? entries.map((change) => item(
        change.name,
        change.from.length > 0 ? t("settings.updates.changeFromTo", { from: change.from, to: change.to }) : t("settings.updates.changeTo", { to: change.to }),
      )) : []),
    ]);
  }

  /** @param {Updates} current @returns {Template} */
  settingsGroup(current) {
    const busy = updates.busy.value || current.state === "checking" || current.state === "installing";
    const caption = current.channel === "testing" ? t("settings.updates.channel.testingCaption") : t("settings.updates.channel.stableCaption");
    const rows = [
      item(
        t("settings.updates.channelGroup"),
        caption,
        endBox(choices(t("settings.updates.channelLabel"), CHANNELS.map((entry) => ({ value: entry.value, label: t(entry.label) })), current.channel, (value) => void updates.setChannel(/** @type {"stable" | "testing"} */ (value)), busy)),
      ),
    ];
    // Going back is for when the version running disappoints: only while nothing newer waits.
    const settled = current.state === "idle" && current.available.length === 0;
    if (current.previous.length > 0 && !busy && settled)
      rows.push(actionItem(
        t("settings.updates.goBack", { version: updateVersion(current.previous) }),
        t("settings.updates.goBackCaption"),
        null,
        () => void updates.rollback(),
      ));
    return group(t("settings.updates.optionsGroup"), rows);
  }
}

View.register("carlos-settings-updates", SettingsUpdates);
