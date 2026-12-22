import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { signal } from "@lightstart/light/signals";
import appearance from "../controllers/appearance.js";
import power from "../controllers/power.js";
import settings from "../controllers/settings.js";
import system from "../controllers/system.js";
import { API_LEVEL } from "../lib/host-api.js";
import { gigabytes } from "../lib/settings.js";
import { actionItem, button, endBox, group, item, toggle, valueText } from "./carlos-settings-parts.js";

/** The row's two-step ask before it opens Developer. */
const developerConfirm = signal(false);

class SettingsAbout extends View {
  render() {
    const about = settings.about.value;
    const gpu = settings.gpu.value;
    const compact = system.size.value === "compact";
    const version = about !== null && about.version.length > 0 ? about.version : "…";
    const sealed = about !== null && about.sealed === true;
    const caption = about === null ? "" : sealed ? t("settings.about.sealedCaption") : t("settings.about.writableCaption");
    const hostname = about !== null && about.hostname.length > 0 ? about.hostname : "…";
    const kernel = about !== null && about.kernel.length > 0 ? about.kernel : "…";
    const gpuText = gpu !== null
      ? (gpu.renderer.length > 0 ? gpu.renderer : t("settings.about.unknown")) + " · " + (gpu.hardware === true ? t("settings.about.hardware") : t("settings.about.software"))
      : "…";
    const memory = about !== null ? t("settings.about.of", { used: gigabytes(about.memory.available), total: gigabytes(about.memory.total) }) : "…";
    const storage = about !== null ? t("settings.about.of", { used: gigabytes(about.storage.free), total: gigabytes(about.storage.total) }) : "…";
    const badge = sealed ? html`<div class="settings-row-end settings-badge">${t("settings.about.verified")}</div>` : null;
    const policy = about === null ? null : about.rootPolicy;
    const policyRow = policy === null ? nothing : item(t("settings.about.root"), t("settings.about.rootCaption." + policy), policy === "development"
      ? html`<div class="settings-row-end settings-badge settings-badge-development">${t("settings.about.development")}</div>`
      : valueText(t("settings.about.rootValue." + policy)));
    return html`
      ${settings.aboutError.value.length > 0 ? html`<p class="settings-error">${settings.aboutError.value}</p>` : nothing}
      ${group(null, [
        item(t("settings.about.name", { version }), caption, badge),
        policyRow,
        item(t("settings.about.hostname"), t("settings.about.hostnameCaption"), valueText(hostname)),
        item(t("settings.about.kernel"), t("settings.about.kernelCaption"), valueText(kernel)),
        item(t("settings.about.uptime"), t("settings.about.uptimeCaption"), valueText(settings.uptimeText.value)),
        item(t("settings.about.gpu"), t("settings.about.gpuCaption"), valueText(gpuText, compact)),
        item(t("settings.about.memory"), t("settings.about.memoryCaption"), valueText(memory)),
        item(t("settings.about.storage"), t("settings.about.storageCaption"), valueText(storage)),
        actionItem(t("settings.about.api"), t("settings.about.apiCaption"),
          endBox(valueText(t("settings.api.level", { level: API_LEVEL })), html`<lc-icon name="os-right"></lc-icon>`),
          () => settings.openPage("api")),
        actionItem(t("settings.about.report"), t("settings.about.reportCaption"),
          endBox(settings.reportBusy.value ? t("settings.about.saving") : html`<lc-icon name="os-download"></lc-icon>`),
          () => void settings.saveReport(), settings.reportBusy.value),
      ])}
      ${settings.reportName.value.length > 0 ? html`<p class="settings-note">${t("settings.about.savedTo", { name: settings.reportName.value })}</p>` : nothing}
      ${settings.reportError.value.length > 0 ? html`<p class="settings-error">${settings.reportError.value}</p>` : nothing}
      ${group(null, [
        actionItem(t("settings.about.setup"), t("settings.about.setupCaption"), endBox(html`<lc-icon name="os-right"></lc-icon>`), () => void settings.runSetup()),
      ])}
      ${group(t("settings.about.developerGroup"), [
        item(t("settings.about.longPress"), t("settings.about.longPressCaption"), endBox(toggle(appearance.devMenu.value, t("settings.about.longPress"), false, () => void appearance.setDevMenu(!appearance.devMenu.value)))),
        item(t("settings.about.stayAwake"), t("settings.about.stayAwakeCaption"), endBox(toggle(power.stayAwake.value, t("settings.about.stayAwake"), false, () => void power.setStayAwake(!power.stayAwake.value)))),
        developerConfirm.value
          ? item(t("settings.about.developerConfirm"), t("settings.about.developerConfirmCaption"),
              endBox(button(t("settings.about.cancel"), () => { developerConfirm.value = false; }), button(t("settings.about.turnOn"), () => { developerConfirm.value = false; void settings.setDeveloperMode(true); settings.openPage("developer"); }, { primary: true })))
          : actionItem(t("settings.about.developer"), t("settings.about.developerCaption"),
              endBox(html`<lc-icon name="os-right"></lc-icon>`), () => { developerConfirm.value = true; }),
      ])}
    `;
  }
}

View.register("carlos-settings-about", SettingsAbout);
