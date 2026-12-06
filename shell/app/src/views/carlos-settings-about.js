import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import appearance from "../controllers/appearance.js";
import power from "../controllers/power.js";
import settings from "../controllers/settings.js";
import system from "../controllers/system.js";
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
    const caption = about === null ? "" : sealed ? "Sealed: the system is read-only and checked as it loads" : "The system is writable and not sealed";
    const hostname = about !== null && about.hostname.length > 0 ? about.hostname : "…";
    const kernel = about !== null && about.kernel.length > 0 ? about.kernel : "…";
    const gpuText = gpu !== null
      ? (gpu.renderer.length > 0 ? gpu.renderer : "unknown") + " · " + (gpu.hardware === true ? "hardware" : "software")
      : "…";
    const memory = about !== null ? gigabytes(about.memory.available) + " of " + gigabytes(about.memory.total) : "…";
    const storage = about !== null ? gigabytes(about.storage.free) + " of " + gigabytes(about.storage.total) : "…";
    const badge = sealed ? html`<div class="settings-row-end settings-badge">verified</div>` : null;
    return html`
      ${settings.aboutError.value.length > 0 ? html`<p class="settings-error">${settings.aboutError.value}</p>` : nothing}
      ${group(null, [
        item("carlOS " + version, caption, badge),
        item("Hostname", "This machine's name", valueText(hostname)),
        item("Kernel", "The running Linux kernel", valueText(kernel)),
        item("Uptime", "Since the system started", valueText(settings.uptimeText.value)),
        item("GPU", "The renderer the browser uses", valueText(gpuText, compact)),
        item("Memory", "Available of total", valueText(memory)),
        item("Storage", "Free of total", valueText(storage)),
        actionItem("Save a report", "For a bug report: the system's log and versions, nothing personal",
          endBox(settings.reportBusy.value ? "Saving…" : html`<lc-icon name="os-download"></lc-icon>`),
          () => void settings.saveReport(), settings.reportBusy.value),
      ])}
      ${settings.reportName.value.length > 0 ? html`<p class="settings-note">Saved to Downloads/${settings.reportName.value}</p>` : nothing}
      ${settings.reportError.value.length > 0 ? html`<p class="settings-error">${settings.reportError.value}</p>` : nothing}
      ${group(null, [
        actionItem("Run setup again", "The first-use steps: your name, picture and look", endBox(html`<lc-icon name="os-right"></lc-icon>`), () => void settings.runSetup()),
      ])}
      ${group("Developer", [
        item("Long-press menu", "Chromium's menu, with Inspect, in the shell, apps and sites; an app takes it when it next opens", endBox(toggle(appearance.devMenu.value, "Long-press menu", false, () => void appearance.setDevMenu(!appearance.devMenu.value)))),
        item("Stay awake while charging", "The screen stays on, and the phone never sleeps, while the battery charges", endBox(toggle(power.stayAwake.value, "Stay awake while charging", false, () => void power.setStayAwake(!power.stayAwake.value)))),
        developerConfirm.value
          ? item("Turn on developer options?", "Install a Light app from an address. Its builds are not reviewed or signed.",
              endBox(button("Cancel", () => { developerConfirm.value = false; }), button("Turn on", () => { developerConfirm.value = false; settings.openPage("developer"); }, { primary: true })))
          : actionItem("Developer options", "Install a Light app from an address, for making apps",
              endBox(html`<lc-icon name="os-right"></lc-icon>`), () => { developerConfirm.value = true; }),
      ])}
    `;
  }
}

View.register("carlos-settings-about", SettingsAbout);
