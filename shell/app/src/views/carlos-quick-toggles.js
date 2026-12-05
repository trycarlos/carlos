/**
 * @file Quick settings' toggles: Wi-Fi, mobile data, airplane mode, blocking, Do not disturb, power
 * and the way into all settings, each a tile; one the system cannot back is hidden.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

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
      ${wifi.present ? html`<carlos-quick-toggle icon="os-wifi" .label=${wifi.connected === true ? "Connected" : "Wi-Fi"} ?on=${wifi.on}
        @toggle=${() => this._toggle("wifi")}></carlos-quick-toggle>` : nothing}
      ${this.mobile.present ? html`<carlos-quick-toggle icon="os-mobile" label="Mobile data" ?on=${this.mobile.on}
        @toggle=${() => this._toggle("mobile")}></carlos-quick-toggle>` : nothing}
      ${this.airplane.present ? html`<carlos-quick-toggle icon="os-plane" label="Airplane mode" ?on=${this.airplane.on}
        @toggle=${() => this._toggle("airplane")}></carlos-quick-toggle>` : nothing}
      <carlos-quick-toggle icon="os-shield" label="Blocking" ?on=${this.blocking}
        @toggle=${() => this._toggle("blocking")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-moon" label="Do not disturb" ?on=${this.quiet}
        @toggle=${() => this._toggle("quiet")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-power" label="Power"
        @toggle=${() => this._toggle("power")}></carlos-quick-toggle>
      <carlos-quick-toggle icon="os-settings" label="All settings"
        @toggle=${() => this._toggle("settings")}></carlos-quick-toggle>
    </div>`;
  }
}

View.register("carlos-quick-toggles", QuickToggles);
