import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import alerts from "../src/controllers/alerts.js";
import bluetooth from "../src/controllers/bluetooth.js";
import lock from "../src/controllers/lock.js";
import quick from "../src/controllers/quick.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 5000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {Element} element */
const click = (element) => element.dispatchEvent(new MouseEvent("click", { bubbles: true }));

/** @param {string} label */
const settingRow = (label) =>
  [...document.querySelectorAll("carlos-settings-bluetooth lc-setting-row")].find((row) => row.getAttribute("label") === label);

/** @param {string} selector */
const listRowButton = (selector) => {
  const row = document.querySelector(selector);
  const button = row?.querySelector("button");
  assert.ok(button instanceof HTMLElement, "the row has a button");
  return button;
};

/** @param {string} text */
const sheetButton = (text) =>
  [...document.querySelectorAll("carlos-bluetooth-pair lc-button")].find((button) => (button.textContent || "").trim() === text);

const openBluetooth = async () => {
  windows.open("settings");
  await opened().find("carlos-app-settings");
  settings.setPage("bluetooth");
  await until(() => settings.page.value === "bluetooth");
  await opened().settle();
  await until(() => document.querySelector("carlos-settings-bluetooth") !== null);
};

describe("Settings › Bluetooth, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
    await until(() => bluetooth.state.value !== null);
    await openBluetooth();
  });

  after(async () => {
    await page?.stop();
  });

  it("lists the paired devices with the name other devices see", async () => {
    await opened().shows("Visible as carlOS");
    await opened().shows("Sony WH-1000XM4");
    await opened().shows("Keychron K2");
    await opened().shows("My devices");
    const rows = [...document.querySelectorAll("carlos-settings-bluetooth lc-list-row.bluetooth-device")];
    assert.equal(rows.length, 2);
    assert.match(rows[0].getAttribute("hint") || "", /Connected/);
  });

  it("turns Bluetooth off and on from the switch", async () => {
    const input = document.querySelector("carlos-settings-bluetooth lc-switch input");
    assert.ok(input instanceof HTMLElement);
    input.click();
    await until(() => bluetooth.state.value?.powered === false);
    await opened().settle();
    assert.equal(document.querySelector("carlos-settings-bluetooth lc-list-row.bluetooth-device"), null);
    const again = document.querySelector("carlos-settings-bluetooth lc-switch input");
    assert.ok(again instanceof HTMLElement);
    again.click();
    await until(() => bluetooth.state.value?.powered === true);
    await opened().settle();
  });

  it("lists named devices by signal first, then one line for the unnamed ones", async () => {
    const add = settingRow("Add a device");
    assert.ok(add !== undefined);
    click(add);
    await until(() => bluetooth.adding.value && bluetooth.found().length === 5);
    await opened().settle();

    const named = [...document.querySelectorAll("carlos-settings-bluetooth lc-list-row.bluetooth-found")];
    assert.equal(named.length, 2, "the unnamed devices are not listed one by one");
    assert.equal(named[0].getAttribute("data-found"), "F1:2A:3B:4C:5D:6E", "the strongest signal comes first");
    assert.equal(named[1].getAttribute("data-found"), "9B:8C:7D:6E:5F:40");

    const line = document.querySelector("carlos-settings-bluetooth .bluetooth-unnamed");
    assert.ok(line instanceof HTMLElement);
    assert.match(line.textContent || "", /and 3 unnamed devices/);

    line.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await opened().settle();
    const expanded = [...document.querySelectorAll("carlos-settings-bluetooth lc-list-row.bluetooth-found")];
    assert.equal(expanded.length, 5);
    const labels = expanded.map((row) => row.getAttribute("label") || "");
    assert.equal(labels.some((label) => /Unnamed device/.test(label) && /C2:82/.test(label)), true);
    assert.equal(labels.some((label) => /Unnamed device/.test(label) && /44:55/.test(label)), true);
    assert.equal(labels.some((label) => /Unnamed device/.test(label) && /E5:F6/.test(label)), true);

    await bluetooth.closeAdd();
    await until(() => bluetooth.adding.value === false);
  });

  it("offers Look again once the 30 s scan has stopped, and scans again", async () => {
    await opened().settle();
    await until(() => settingRow("Add a device") !== undefined);
    const add = settingRow("Add a device");
    assert.ok(add !== undefined);
    click(add);
    await until(() => bluetooth.adding.value && bluetooth.state.value?.scanning === true);
    await opened().settle();
    assert.equal(settingRow("Look again"), undefined, "no Look again while scanning");

    // The backend ends a scan by itself after 30 s; the page keeps the list and says so.
    const state = bluetooth.state.value;
    assert.ok(state !== null);
    bluetooth.state.value = { ...state, scanning: false };
    await opened().settle();
    const again = settingRow("Look again");
    assert.ok(again !== undefined, "Look again once the scan stopped");
    click(again);
    await until(() => bluetooth.state.value?.scanning === true);
    assert.equal(bluetooth.adding.value, true);

    await bluetooth.closeAdd();
    await until(() => bluetooth.adding.value === false);
  });

  it("finds the nearby devices, pairs one after the passkey, and shows it connected", async () => {
    await opened().settle();
    await until(() => settingRow("Add a device") !== undefined);
    const add = settingRow("Add a device");
    assert.ok(add !== undefined);
    click(add);
    await until(() => bluetooth.adding.value && bluetooth.found().length === 5);
    await opened().settle();
    await opened().shows("JBL Flip 6");
    await opened().shows("Galaxy Watch");

    listRowButton('carlos-settings-bluetooth lc-list-row.bluetooth-found[data-found="F1:2A:3B:4C:5D:6E"]').click();
    await until(() => bluetooth.ask.value !== null);
    await opened().settle();
    await opened().shows("Pair with JBL Flip 6?");
    assert.notEqual(
      document.querySelector('carlos-settings-bluetooth lc-list-row.bluetooth-found[data-found="F1:2A:3B:4C:5D:6E"] carlos-busy-ring[data-busy]'),
      null,
      "the device being paired turns the ring",
    );
    const passkey = document.querySelector("carlos-bluetooth-pair .bluetooth-passkey");
    assert.equal(passkey?.getAttribute("aria-label"), "123456");

    const yes = sheetButton("Yes");
    assert.ok(yes instanceof HTMLElement);
    click(yes);
    await until(() => bluetooth.ask.value === null && bluetooth.paired().some((device) => device.name === "JBL Flip 6"));
    await opened().settle();
    const paired = bluetooth.paired().find((device) => device.name === "JBL Flip 6");
    assert.equal(paired?.connected, true);
    assert.equal(bluetooth.busyDevice.value, "");
    assert.equal(document.querySelector("carlos-settings-bluetooth carlos-busy-ring[data-busy]"), null);
  });

  it("says a failed action in the alert bar, not inline, and stops its ring", async () => {
    alerts.dismiss();
    const ok = await bluetooth.pair("no such device");
    assert.equal(ok, false);
    assert.equal(bluetooth.error.value, "");
    assert.equal(bluetooth.busyDevice.value, "");
    assert.equal(alerts.current.value?.tone, "error");
    assert.match(alerts.current.value?.text ?? "", /Could not pair: the device was not found/);
    alerts.dismiss();
  });

  it("follows the state in Quick settings and the status bar", async () => {
    assert.equal(quick.bluetooth.value.present, true);
    assert.equal(quick.bluetooth.value.on, true);
    assert.equal(quick.bluetooth.value.connected, true);
    assert.notEqual(document.querySelector('carlos-status-bar [part~="carlos-status-bar-bluetooth"]'), null);
    assert.notEqual(document.querySelector('carlos-status-bar [part~="carlos-status-bar-bluetooth-dot"]'), null);

    await quick.toggleBluetooth();
    await until(() => bluetooth.state.value?.powered === false);
    await opened().settle();
    assert.equal(quick.bluetooth.value.on, false);
    assert.equal(document.querySelector('carlos-status-bar [part~="carlos-status-bar-bluetooth"]'), null);

    await quick.toggleBluetooth();
    await until(() => bluetooth.state.value?.powered === true);
    await opened().settle();
    assert.notEqual(document.querySelector('carlos-status-bar [part~="carlos-status-bar-bluetooth"]'), null);
  });
});
