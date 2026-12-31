/**
 * @file Quick settings' toggles: Wi-Fi, mobile data, airplane mode, blocking, Do not disturb, power
 * and the way into all settings, each a tile; one the system cannot back is hidden. On the phone's
 * panel (`wide`) each tile names its state, and power and all settings live in the head. Holding
 * Wi-Fi or Bluetooth opens its list in Settings. With a computer paired, one tile goes through who
 * may control the phone: off, at home, anywhere for an hour (docs/phone-control.md).
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import quick from "../controllers/quick.js";
import { clockText, formatCount } from "../lib/locale.js";

/** @typedef {{ present: boolean, on: boolean, connected?: boolean, network?: string, carrier?: string, tech?: string, name?: string, battery?: number, clients?: number }} Radio */
/** @typedef {"wifi" | "bluetooth" | "hotspot" | "mobile" | "airplane" | "blocking" | "quiet" | "location" | "power" | "stop-recording" | "settings" | "wifi-list" | "bluetooth-list" | "hotspot-list" | "location-settings" | "control" | "control-settings" | "page-screen"} ToggleEventType */
/** @typedef {{ type: ToggleEventType }} TogglesEvent */

const TogglesProps = View.props({
  wifi: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, connected: false, network: "" } })),
  mobile: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, carrier: "", tech: "" } })),
  hotspot: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, clients: 0 } })),
  airplane: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false } })),
  bluetooth: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, connected: false, name: "", battery: -1 } })),
  blocking: T.boolean({ defaultValue: false }),
  quiet: T.boolean({ defaultValue: false }),
  location: T.boolean({ defaultValue: true }),
  locationUsing: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
  /** Who may control the phone, "" while no computer is paired. */
  control: T.string({ defaultValue: "" }),
  controlUntil: T.number({ defaultValue: 0 }),
  locationPlace: T.string({ defaultValue: "" }),
  recording: T.boolean({ defaultValue: false }),
  pageScreen: T.boolean({ defaultValue: false }),
  pageScreenOn: T.boolean({ defaultValue: false }),
  wide: T.boolean({ defaultValue: false }),
});

class QuickToggles extends TogglesProps {
  /** @param {ToggleEventType} type */
  _toggle(type) {
    this.$emit("carlos-quick-toggles", { type });
  }

  _control() {
    if (this.control === "") return nothing;
    const detail = this.control === "off" ? t("shell.quick.off")
      : this.control === "home" || this.controlUntil <= 0 ? t("shell.quick.controlAtHome")
        : t("shell.quick.controlUntil", { time: clockText(new Date(this.controlUntil)) });
    return html`<carlos-quick-toggle icon="os-computer" .label=${t("shell.quick.control")} .detail=${this.wide || this.control !== "off" ? detail : ""} ?on=${this.control !== "off"}
      @toggle=${() => this._toggle("control")} @hold=${() => this._toggle("control-settings")}></carlos-quick-toggle>`;
  }

  render() {
    const wifi = this.wifi;
    if (this.wide) {
      /** @param {boolean} on @returns {string} */
      const state = (on) => on ? t("shell.quick.on") : t("shell.quick.off");
      /** @param {Radio} entry @returns {string} */
      const wifiDetail = (entry) => {
        if (this.hotspot.on) return t("shell.quick.wifiOffWhileSharing");
        if (!entry.on) return state(false);
        const network = entry.network ?? "";
        return entry.connected === true && network.length > 0 ? network : state(true);
      };
      /** @param {Radio} entry @returns {string} */
      const bluetoothDetail = (entry) => {
        if (entry.connected === true) {
          const name = entry.name ?? "";
          if (name.length > 0) {
            const battery = typeof entry.battery === "number" && entry.battery >= 0 ? " · " + String(Math.round(entry.battery)) + "%" : "";
            return name + battery;
          }
        }
        return state(entry.on);
      };
      /** @param {Radio} entry @returns {string} */
      const mobileDetail = (entry) => {
        if (!entry.on) return state(false);
        const parts = [entry.carrier ?? "", entry.tech ?? ""].filter((part) => part.length > 0);
        return parts.length > 0 ? parts.join(" · ") : state(true);
      };
      const locationDetail = () => {
        if (!this.location) return state(false);
        const using = this.locationUsing;
        if (using.length === 0) return this.locationPlace.length > 0 ? t("shell.quick.locationOnPlace", { place: this.locationPlace }) : state(true);
        if (using.length === 1) return t("shell.quick.locationUsing", { who: using[0] });
        return t("shell.quick.locationUsingApps", { count: formatCount(using.length) });
      };
      /** @param {Radio} entry @returns {string} */
      const hotspotDetail = (entry) => {
        if (!entry.on) return state(false);
        const count = entry.clients ?? 0;
        if (count <= 0) return state(true);
        return count === 1 ? t("shell.quick.hotspotDevice") : t("shell.quick.hotspotDevices", { count: formatCount(count) });
      };
      const blockedToday = quick.blockedToday.value;
      const blockingDetail = () => {
        if (!this.blocking) return state(false);
        return blockedToday > 0 ? t("shell.quick.blockedToday", { count: formatCount(blockedToday) }) : state(true);
      };
      return html`<div class="qs-grid">
        ${this.recording ? html`<carlos-quick-toggle icon="os-square" .label=${t("shell.quick.stopRecording")} .detail=${t("shell.quick.recording")}
          @toggle=${() => this._toggle("stop-recording")}></carlos-quick-toggle>` : nothing}
        ${wifi.present ? html`<carlos-quick-toggle icon="os-wifi" .label=${t("shell.quick.wifi")} .detail=${wifiDetail(wifi)} ?on=${wifi.on}
          @toggle=${() => this._toggle("wifi")} @hold=${() => this._toggle("wifi-list")}></carlos-quick-toggle>` : nothing}
        ${this.bluetooth.present ? html`<carlos-quick-toggle icon="os-bluetooth" .label=${t("shell.quick.bluetooth")} .detail=${bluetoothDetail(this.bluetooth)} ?on=${this.bluetooth.on}
          @toggle=${() => this._toggle("bluetooth")} @hold=${() => this._toggle("bluetooth-list")}></carlos-quick-toggle>` : nothing}
        <carlos-quick-toggle icon="os-location" .label=${t("shell.quick.location")} .detail=${locationDetail()} ?on=${this.location}
          @toggle=${() => this._toggle("location")} @hold=${() => this._toggle("location-settings")}></carlos-quick-toggle>
        ${this.mobile.present ? html`<carlos-quick-toggle icon="os-mobile" .label=${t("shell.quick.mobile")} .detail=${mobileDetail(this.mobile)} ?on=${this.mobile.on}
          @toggle=${() => this._toggle("mobile")}></carlos-quick-toggle>` : nothing}
        ${this.hotspot.present ? html`<carlos-quick-toggle icon="os-hotspot" .label=${t("shell.quick.hotspot")} .detail=${hotspotDetail(this.hotspot)} ?on=${this.hotspot.on}
          @toggle=${() => this._toggle("hotspot")} @hold=${() => this._toggle("hotspot-list")}></carlos-quick-toggle>` : nothing}
        ${this.airplane.present ? html`<carlos-quick-toggle icon="os-plane" .label=${t("shell.quick.airplane")} .detail=${state(this.airplane.on)} ?on=${this.airplane.on}
          @toggle=${() => this._toggle("airplane")}></carlos-quick-toggle>` : nothing}
        <carlos-quick-toggle icon="os-shield" .label=${t("shell.quick.blocking")} .detail=${blockingDetail()} ?on=${this.blocking}
          @toggle=${() => this._toggle("blocking")}></carlos-quick-toggle>
        <carlos-quick-toggle icon="os-moon" .label=${t("shell.quick.quiet")} .detail=${state(this.quiet)} ?on=${this.quiet}
          @toggle=${() => this._toggle("quiet")}></carlos-quick-toggle>
        ${this.pageScreen ? html`<carlos-quick-toggle icon="os-max" .label=${t("shell.quick.fullScreen")} .detail=${state(this.pageScreenOn)} ?on=${this.pageScreenOn}
          @toggle=${() => this._toggle("page-screen")}></carlos-quick-toggle>` : nothing}
        ${this._control()}
      </div>`;
    }
    return html`<div class="qs-grid">
      ${this.recording ? html`<carlos-quick-toggle icon="os-square" .label=${t("shell.quick.stopRecording")}
        @toggle=${() => this._toggle("stop-recording")}></carlos-quick-toggle>` : nothing}
      ${wifi.present ? html`<carlos-quick-toggle icon="os-wifi" .label=${wifi.connected === true ? t("shell.quick.connected") : t("shell.quick.wifi")} ?on=${wifi.on}
        @toggle=${() => this._toggle("wifi")} @hold=${() => this._toggle("wifi-list")}></carlos-quick-toggle>` : nothing}
      ${this.bluetooth.present ? html`<carlos-quick-toggle icon="os-bluetooth" .label=${this.bluetooth.connected === true ? t("shell.quick.bluetoothConnected") : t("shell.quick.bluetooth")} ?on=${this.bluetooth.on}
        @toggle=${() => this._toggle("bluetooth")} @hold=${() => this._toggle("bluetooth-list")}></carlos-quick-toggle>` : nothing}
      <carlos-quick-toggle icon="os-location" .label=${t("shell.quick.location")} ?on=${this.location}
        @toggle=${() => this._toggle("location")} @hold=${() => this._toggle("location-settings")}></carlos-quick-toggle>
      ${this.mobile.present ? html`<carlos-quick-toggle icon="os-mobile" .label=${t("shell.quick.mobile")} ?on=${this.mobile.on}
        @toggle=${() => this._toggle("mobile")}></carlos-quick-toggle>` : nothing}
      ${this.hotspot.present ? html`<carlos-quick-toggle icon="os-hotspot" .label=${t("shell.quick.hotspot")} ?on=${this.hotspot.on}
        @toggle=${() => this._toggle("hotspot")} @hold=${() => this._toggle("hotspot-list")}></carlos-quick-toggle>` : nothing}
      ${this.airplane.present ? html`<carlos-quick-toggle icon="os-plane" .label=${t("shell.quick.airplane")} ?on=${this.airplane.on}
        @toggle=${() => this._toggle("airplane")}></carlos-quick-toggle>` : nothing}
      <carlos-quick-toggle icon="os-shield" .label=${t("shell.quick.blocking")} ?on=${this.blocking}
        @toggle=${() => this._toggle("blocking")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-moon" .label=${t("shell.quick.quiet")} ?on=${this.quiet}
        @toggle=${() => this._toggle("quiet")}></carlos-quick-toggle>
      ${this.pageScreen ? html`<carlos-quick-toggle icon="os-max" .label=${t("shell.quick.fullScreen")} ?on=${this.pageScreenOn}
        @toggle=${() => this._toggle("page-screen")}></carlos-quick-toggle>` : nothing}
      ${this._control()}
      <carlos-quick-toggle icon="os-power" .label=${t("shell.quick.power")}
        @toggle=${() => this._toggle("power")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-settings" .label=${t("shell.quick.settings")}
        @toggle=${() => this._toggle("settings")}></carlos-quick-toggle>
    </div>`;
  }
}

View.register("carlos-quick-toggles", QuickToggles);
