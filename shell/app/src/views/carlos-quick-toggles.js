/**
 * @file Quick settings' toggles: Wi-Fi, mobile data, airplane mode, blocking, Do not disturb, power
 * and the way into all settings, each a tile; one the system cannot back is hidden. On the phone's
 * panel (`wide`) each tile names its state, and power and all settings live in the head.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @typedef {{ present: boolean, on: boolean, connected?: boolean }} Radio */
/** @typedef {"wifi" | "bluetooth" | "mobile" | "airplane" | "blocking" | "quiet" | "power" | "settings"} ToggleEventType */
/** @typedef {{ type: ToggleEventType }} TogglesEvent */

const TogglesProps = View.props({
  wifi: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, connected: false } })),
  mobile: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false } })),
  airplane: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false } })),
  bluetooth: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, connected: false } })),
  blocking: T.boolean({ defaultValue: false }),
  quiet: T.boolean({ defaultValue: false }),
  wide: T.boolean({ defaultValue: false }),
});

class QuickToggles extends TogglesProps {
  /** @param {ToggleEventType} type */
  _toggle(type) {
    this.$emit("carlos-quick-toggles", { type });
  }

  render() {
    const wifi = this.wifi;
    if (this.wide) {
      /** @param {boolean} on @returns {string} */
      const state = (on) => on ? t("shell.quick.on") : t("shell.quick.off");
      /** @param {Radio} entry @returns {string} */
      const radio = (entry) => entry.connected === true ? t("shell.quick.connected") : state(entry.on);
      return html`<div class="qs-grid">
        ${wifi.present ? html`<carlos-quick-toggle icon="os-wifi" .label=${t("shell.quick.wifi")} .detail=${radio(wifi)} ?on=${wifi.on}
          @toggle=${() => this._toggle("wifi")}></carlos-quick-toggle>` : nothing}
        ${this.bluetooth.present ? html`<carlos-quick-toggle icon="os-bluetooth" .label=${t("shell.quick.bluetooth")} .detail=${radio(this.bluetooth)} ?on=${this.bluetooth.on}
          @toggle=${() => this._toggle("bluetooth")}></carlos-quick-toggle>` : nothing}
        ${this.mobile.present ? html`<carlos-quick-toggle icon="os-mobile" .label=${t("shell.quick.mobile")} .detail=${state(this.mobile.on)} ?on=${this.mobile.on}
          @toggle=${() => this._toggle("mobile")}></carlos-quick-toggle>` : nothing}
        ${this.airplane.present ? html`<carlos-quick-toggle icon="os-plane" .label=${t("shell.quick.airplane")} .detail=${state(this.airplane.on)} ?on=${this.airplane.on}
          @toggle=${() => this._toggle("airplane")}></carlos-quick-toggle>` : nothing}
        <carlos-quick-toggle icon="os-shield" .label=${t("shell.quick.blocking")} .detail=${state(this.blocking)} ?on=${this.blocking}
          @toggle=${() => this._toggle("blocking")}></carlos-quick-toggle>
        <carlos-quick-toggle icon="os-moon" .label=${t("shell.quick.quiet")} .detail=${state(this.quiet)} ?on=${this.quiet}
          @toggle=${() => this._toggle("quiet")}></carlos-quick-toggle>
      </div>`;
    }
    return html`<div class="qs-grid">
      ${wifi.present ? html`<carlos-quick-toggle icon="os-wifi" .label=${wifi.connected === true ? t("shell.quick.connected") : t("shell.quick.wifi")} ?on=${wifi.on}
        @toggle=${() => this._toggle("wifi")}></carlos-quick-toggle>` : nothing}
      ${this.bluetooth.present ? html`<carlos-quick-toggle icon="os-bluetooth" .label=${this.bluetooth.connected === true ? t("shell.quick.bluetoothConnected") : t("shell.quick.bluetooth")} ?on=${this.bluetooth.on}
        @toggle=${() => this._toggle("bluetooth")}></carlos-quick-toggle>` : nothing}
      ${this.mobile.present ? html`<carlos-quick-toggle icon="os-mobile" .label=${t("shell.quick.mobile")} ?on=${this.mobile.on}
        @toggle=${() => this._toggle("mobile")}></carlos-quick-toggle>` : nothing}
      ${this.airplane.present ? html`<carlos-quick-toggle icon="os-plane" .label=${t("shell.quick.airplane")} ?on=${this.airplane.on}
        @toggle=${() => this._toggle("airplane")}></carlos-quick-toggle>` : nothing}
      <carlos-quick-toggle icon="os-shield" .label=${t("shell.quick.blocking")} ?on=${this.blocking}
        @toggle=${() => this._toggle("blocking")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-moon" .label=${t("shell.quick.quiet")} ?on=${this.quiet}
        @toggle=${() => this._toggle("quiet")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-power" .label=${t("shell.quick.power")}
        @toggle=${() => this._toggle("power")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-settings" .label=${t("shell.quick.settings")}
        @toggle=${() => this._toggle("settings")}></carlos-quick-toggle>
    </div>`;
  }
}

View.register("carlos-quick-toggles", QuickToggles);
