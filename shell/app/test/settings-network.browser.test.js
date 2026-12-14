import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import alerts from "../src/controllers/alerts.js";
import lock from "../src/controllers/lock.js";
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

/** @param {string} ssid */
const wifiRow = (ssid) =>
  [...document.querySelectorAll("carlos-settings-network .settings-wifi")].find((row) => row.querySelector('lc-list-row[label="' + ssid + '"]') !== null);

describe("Settings › Network, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
    windows.open("settings");
    await until(() => document.querySelector("carlos-app-settings") !== null);
    settings.setPage("network");
    await until(() => settings.page.value === "network");
    await opened().settle();
    await until(() => document.querySelector("carlos-settings-network") !== null && settings.wifi.value !== null);
    await opened().settle();
  });

  after(async () => {
    alerts.dismiss();
    await page?.stop();
  });

  it("turns the joining network's icon ring while the SSID is joining, and stops it after", async () => {
    const row = wifiRow("Guest");
    assert.ok(row !== undefined, "the Guest row is listed");
    assert.equal(row.querySelector("carlos-busy-ring[data-busy]"), null);
    settings.joining.value = "Guest";
    await opened().settle();
    await until(() => row.querySelector("carlos-busy-ring[data-busy]") !== null);
    settings.joining.value = "";
    await opened().settle();
    await until(() => row.querySelector("carlos-busy-ring[data-busy]") === null);
  });

  it("keeps the password sheet open, with no inline error, and raises the alert when a secured join fails", async () => {
    alerts.dismiss();
    settings.openJoin("Cafe Wi-Fi");
    await opened().settle();
    const pending = settings.submitJoin();
    assert.equal(settings.joining.value, "Cafe Wi-Fi");
    await pending;
    await opened().settle();
    assert.equal(settings.joining.value, "");
    assert.equal(alerts.current.value?.tone, "error");
    assert.equal(alerts.current.value?.text, "Password required");
    assert.equal(settings.join.value?.ssid, "Cafe Wi-Fi");
    assert.equal(settings.join.value?.busy, false);
    assert.equal(settings.join.value?.error, "");
    const sheet = document.querySelector("carlos-settings-sheet");
    assert.ok(sheet !== null, "the join sheet stays open");
    assert.equal(sheet.querySelector(".settings-error"), null);
    settings.closeJoin();
    await opened().settle();
  });
});
