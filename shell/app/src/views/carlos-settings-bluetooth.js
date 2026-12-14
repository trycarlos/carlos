/**
 * @file Settings › Bluetooth: the on/off switch, the name other devices see, the paired devices
 * with their actions, and Add a device, which scans while it is open and pairs what it finds. The
 * state and the actions are the bluetooth controller's; this page draws them.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import bluetooth from "../controllers/bluetooth.js";
import { kindIcon, kindName, bySignal, isUnnamed, unnamedName } from "../lib/bluetooth.js";
import { actionItem, button, endBox, group, item, toggle, valueText } from "./carlos-settings-parts.js";

/** @import { BluetoothDevice, BluetoothState } from "../../../contract.ts" */
/** @import { Template } from "./carlos-settings-parts.js" */

class SettingsBluetooth extends View {
  connected() {
    void bluetooth.load();
    return null;
  }

  disconnected() {
    void bluetooth.leave();
  }

  /** @param {BluetoothState} state @returns {Template} */
  nameRow(state) {
    return item(
      t("bluetooth.visibleAs", { name: state.name }),
      t("bluetooth.visibleAsCaption"),
      html`<lc-input class="bluetooth-name" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="48"
        aria-label=${t("bluetooth.visibleAs", { name: state.name })} .value=${state.name}
        @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => void bluetooth.setName(event.detail.value)}></lc-input>`,
    );
  }

  /** @param {BluetoothDevice} device @returns {Template} */
  deviceIcon(device) {
    return html`<span slot="leading" part="lc-list-row-badge"><carlos-busy-ring ?busy=${bluetooth.busyDevice.value === device.id}><lc-icon name=${kindIcon(device.kind)} size="18"></lc-icon></carlos-busy-ring></span>`;
  }

  /** @param {BluetoothDevice} device @returns {Template} */
  deviceRow(device) {
    const parts = [device.connected ? t("bluetooth.connected") : t("bluetooth.notConnected")];
    if (device.battery >= 0) parts.push(t("bluetooth.battery", { level: Math.round(device.battery) }));
    return html`<lc-list-row class="settings-row bluetooth-device" data-device=${device.id}
      label=${device.name} hint=${parts.join(" · ")}
      @select=${() => bluetooth.openDevice(device.id)}>${this.deviceIcon(device)}</lc-list-row>`;
  }

  /** @param {BluetoothDevice} device @returns {Template} */
  foundRow(device) {
    const parts = [kindName(device.kind)];
    if (device.rssi !== null && Number.isFinite(device.rssi)) parts.push(t("bluetooth.signal", { value: Math.round(device.rssi) }));
    return html`<lc-list-row class="settings-row bluetooth-found" data-found=${device.id}
      label=${isUnnamed(device) ? unnamedName(device) : device.name} hint=${parts.join(" · ")}
      ?disabled=${bluetooth.busy.value || bluetooth.pairing.value} @select=${() => void bluetooth.pair(device.id)}>${this.deviceIcon(device)}</lc-list-row>`;
  }

  /** @param {BluetoothState} state @returns {Template} */
  addSection(state) {
    if (!bluetooth.adding.value)
      return group(null, [
        actionItem(t("bluetooth.add"), t("bluetooth.addCaption"), valueText(t("bluetooth.addAction")), () => void bluetooth.openAdd()),
      ]);
    const found = bluetooth.found();
    const named = bySignal(found.filter((device) => !isUnnamed(device)));
    const unnamed = found.filter((device) => isUnnamed(device));
    /** @type {unknown[]} */
    const rows = named.map((device) => key(device.id, this.foundRow(device)));
    if (unnamed.length > 0) {
      rows.push(html`<button type="button" class="settings-note bluetooth-unnamed" @click=${() => bluetooth.toggleUnnamed()}
        >${t("bluetooth.unnamedCount", { count: String(unnamed.length) })}</button>`);
      if (bluetooth.unnamedOpen.value) for (const device of unnamed) rows.push(key(device.id, this.foundRow(device)));
    }
    const scanning = state.scanning === true;
    return group(t("bluetooth.nearby"), [
      ...(found.length > 0
        ? rows
        : [html`<p class="settings-note bluetooth-scanning">${scanning ? t("bluetooth.scanning") : t("bluetooth.noneFound")}</p>`]),
      // The backend stops a scan after 30 s; the list stays, and looking again starts another.
      ...(scanning
        ? []
        : [actionItem(t("bluetooth.lookAgain"), t("bluetooth.lookAgainCaption"), valueText(t("bluetooth.lookAgainAction")), () => void bluetooth.openAdd())]),
      actionItem(t("bluetooth.stop"), t("bluetooth.stopCaption"), valueText(t("bluetooth.stopAction")), () => void bluetooth.closeAdd()),
    ]);
  }

  /** @returns {Template | typeof nothing} */
  deviceSheet() {
    const device = bluetooth.selectedDevice();
    if (device === null) return nothing;
    const confirming = bluetooth.confirmingForget.value;
    const error = bluetooth.error.value;
    return html`<carlos-sheet class="settings-sheet bluetooth-sheet" ?open=${true} ?grip=${true}
      title=${device.name} caption=${kindName(device.kind)} @close=${() => bluetooth.closeDevice()}>
      ${error.length > 0 ? html`<div class="settings-error">${error}</div>` : nothing}
      ${confirming
        ? html`<p class="settings-note">${t("bluetooth.forgetBody", { name: device.name })}</p>`
        : device.battery >= 0
          ? html`<p class="settings-note">${t("bluetooth.battery", { level: Math.round(device.battery) })}</p>`
          : nothing}
      <div slot="actions" style="display:flex;justify-content:flex-end;gap:8px">
        ${confirming
          ? html`
              ${button(t("bluetooth.cancel"), () => bluetooth.cancelForget())}
              ${button(t("bluetooth.forget"), () => void bluetooth.forgetSelected(), { primary: true, disabled: bluetooth.busy.value })}
            `
          : html`
              ${button(t("bluetooth.forget"), () => bluetooth.askForget())}
              ${device.connected
                ? button(t("bluetooth.disconnect"), () => void bluetooth.disconnectSelected(), { primary: true, disabled: bluetooth.busy.value })
                : button(t("bluetooth.connect"), () => void bluetooth.connectSelected(), { primary: true, disabled: bluetooth.busy.value })}
            `}
      </div>
    </carlos-sheet>`;
  }

  render() {
    const state = bluetooth.state.value;
    const error = bluetooth.error.value.length > 0 ? html`<p class="settings-error">${bluetooth.error.value}</p>` : nothing;
    if (state === null)
      return html`${error}${bluetooth.error.value.length === 0 ? html`<p class="settings-note">${t("bluetooth.checking")}</p>` : nothing}`;
    if (state.available !== true) return html`<p class="settings-note">${t("bluetooth.unavailable")}</p>`;
    const paired = bluetooth.paired();
    return html`
      ${error}
      ${group(null, [
        item(t("bluetooth.power"), state.powered ? t("bluetooth.on") : t("bluetooth.off"),
          endBox(toggle(state.powered, t("bluetooth.power"), bluetooth.busy.value, () => void bluetooth.setPowered(!state.powered)))),
      ])}
      ${group(null, [this.nameRow(state)])}
      ${state.powered
        ? html`
            ${group(t("bluetooth.devices"), paired.length > 0
              ? paired.map((device) => key(device.id, this.deviceRow(device)))
              : [html`<p class="settings-note">${t("bluetooth.noDevices")}</p>`])}
            ${this.addSection(state)}
          `
        : nothing}
      ${this.deviceSheet()}
    `;
  }
}

View.register("carlos-settings-bluetooth", SettingsBluetooth);
