/**
 * @file Quick settings' toggles: Wi-Fi, mobile data, airplane mode, blocking, Do not disturb, power
 * and the way into all settings, each a tile; one the system cannot back is hidden.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @typedef {{ present: boolean, on: boolean, connected?: boolean }} Radio */
/** @typedef {"wifi" | "mobile" | "airplane" | "blocking" | "quiet" | "power" | "settings"} ToggleEventType */
/** @typedef {{ type: ToggleEventType }} TogglesEvent */

const TogglesProps = View.props({
  wifi: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false, connected: false } })),
  mobile: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false } })),
  airplane: /** @type {import("@lightstart/light/types").TypeDefinition<Radio>} */ (T.object({ attribute: false, defaultValue: { present: false, on: false } })),
  blocking: T.boolean({ defaultValue: false }),
  quiet: T.boolean({ defaultValue: false }),
});

class QuickToggles extends TogglesProps {
  /** @param {ToggleEventType} type */
  _toggle(type) {
    this.$emit("carlos-quick-toggles", { type });
  }

  render() {
    const wifi = this.wifi;
    return html`<div class="qs-grid">
      ${wifi.present ? html`<carlos-quick-toggle icon="os-wifi" .label=${wifi.connected === true ? t("shell.quick.connected") : t("shell.quick.wifi")} ?on=${wifi.on}
        @toggle=${() => this._toggle("wifi")}></carlos-quick-toggle>` : nothing}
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
