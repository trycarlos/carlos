import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import settings from "../controllers/settings.js";
import system from "../controllers/system.js";
import { stateWords } from "../lib/settings.js";
import { apnSummary, mobileAdvice, mobileCaption } from "../lib/mobile.js";
import { actionItem, checkIcon, group, item, signalIcon, toggle, valueText } from "./carlos-settings-parts.js";
/** @import { WifiNetwork } from "../../../contract.ts" */

class SettingsNetwork extends View {
  /** @param {WifiNetwork} entry */
  wifiRow(entry) {
    const joining = settings.joining.value === entry.ssid;
    return html`
      <div class="settings-item settings-wifi" tabindex=${entry.active ? nothing : "0"} role=${entry.active ? nothing : "button"} aria-label=${entry.active ? nothing : t("settings.network.join", { ssid: entry.ssid })}
        @click=${entry.active ? null : () => settings.chooseWifi(entry)}
        @keydown=${entry.active ? null : (/** @type {KeyboardEvent} */ event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          settings.chooseWifi(entry);
        }}>
        <lc-list-row static class="settings-row" label=${entry.ssid} hint=${entry.active ? t("settings.network.connected") : entry.secure ? t("settings.network.secured") : t("settings.network.open")}>
          <div slot="trailing" class="settings-row-end settings-wifi-end">
            ${entry.active ? checkIcon() : nothing}
            <carlos-busy-ring ?busy=${joining}>${signalIcon(entry.signal)}</carlos-busy-ring>
            ${entry.secure ? html`<lc-icon name="os-lock"></lc-icon>` : nothing}
          </div>
        </lc-list-row>
      </div>
    `;
  }

  render() {
    const wifi = settings.wifi.value;
    const mobile = settings.mobile.value;
    const network = settings.network.value;
    const compact = system.size.value === "compact";
    return html`
      ${settings.wifiError.value.length > 0 ? html`<p class="settings-error">${settings.wifiError.value}</p>` : nothing}
      ${wifi !== null && wifi.present === true ? html`
        ${group(null, [item(t("settings.network.wifi"), wifi.on ? t("settings.network.on") : t("settings.network.off"), toggle(wifi.on, t("settings.network.wifi"), settings.wifiBusy.value, () => void settings.changeWifiRadio()))])}
        ${wifi.on === true ? html`
          ${settings.wifiStatus.value.length > 0 ? html`<p class="settings-note">${settings.wifiStatus.value}</p>` : nothing}
          ${wifi.networks.length > 0
            ? group(t("settings.network.networks"), wifi.networks.map((entry) => key(entry.ssid, this.wifiRow(entry))))
            : group(t("settings.network.networks"), [html`<p class="settings-note">${t("settings.network.noNetworks")}</p>`])}
        ` : nothing}
      ` : wifi === null && settings.wifiError.value.length === 0 ? html`<p class="settings-note">${t("settings.network.checkingWifi")}</p>` : nothing}
      ${settings.mobileError.value.length > 0 ? html`<p class="settings-error">${settings.mobileError.value}</p>` : nothing}
      ${mobile !== null && mobile.present === true ? html`
        ${group(t("settings.network.mobileGroup"), [
          item(t("settings.network.mobileData"), mobileCaption(mobile), toggle(mobile.on, t("settings.network.mobileData"), settings.mobileBusy.value, () => void settings.changeMobile())),
          mobile.problem === "no-sim" ? nothing : actionItem(t("settings.network.accessPoint"), t("settings.network.accessPointCaption"), valueText(apnSummary(mobile.apn)), () => void settings.openApn()),
        ])}
        ${mobileAdvice(mobile).length > 0 ? html`<p class="settings-note">${mobileAdvice(mobile)}</p>` : nothing}
      ` : nothing}
      ${settings.networkError.value.length > 0 ? html`<p class="settings-error">${settings.networkError.value}</p>` : nothing}
      ${network === null
        ? settings.networkError.value.length === 0 ? html`<p class="settings-note">${t("settings.network.checking")}</p>` : nothing
        : html`
          ${network.interfaces.map((iface) => {
            const eyebrow = iface.kind === "wired" ? t("settings.summary.wired") : iface.kind === "wireless" ? t("settings.summary.wifi") : iface.name;
            return group(eyebrow, [
              item(t("settings.network.state"), iface.name, valueText(iface.state === "routable" ? t("settings.network.connected") : stateWords(iface.state))),
              item(t("settings.network.addresses"), t("settings.network.addressesCaption"), valueText(iface.addresses.length > 0 ? iface.addresses.join(", ") : t("settings.network.none"), compact)),
              item(t("settings.network.gateway"), t("settings.network.gatewayCaption"), valueText(iface.gateway.length > 0 ? iface.gateway : t("settings.network.none"))),
              item(t("settings.network.method"), t("settings.network.methodCaption"), valueText(iface.method.length > 0 ? iface.method : "—")),
              item(t("settings.network.mac"), t("settings.network.macCaption"), valueText(iface.mac.length > 0 ? iface.mac : "—")),
            ]);
          })}
          ${network.interfaces.length === 0 ? html`<p class="settings-note">${t("settings.network.noInterfaces")}</p>` : nothing}
          ${group(t("settings.network.dns"), [item(t("settings.network.servers"), t("settings.network.serversCaption"), valueText(network.dns.length > 0 ? network.dns.join(", ") : t("settings.network.none")))])}
        `}
    `;
  }
}

View.register("carlos-settings-network", SettingsNetwork);
