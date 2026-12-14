import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import alerts from "../src/controllers/alerts.js";
import device from "../src/controllers/device.js";
import quick from "../src/controllers/quick.js";
import settings from "../src/controllers/settings.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @returns {Promise<void>}
 */
const until = async (done) => {
  const end = Date.now() + 3000;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("the device's state, mirrored from the demo's worker", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
    page = null;
  });

  it("holds every reading the worker owns, and the status bar's shapes are computed from them", async () => {
    await until(() => device.now("battery") !== null && device.now("privacy") !== null);
    assert.deepEqual(device.now("battery"), { present: true, level: 82, charging: "no" });
    assert.equal(device.readings.volume.value.error, "");
    assert.notEqual(device.battery.value, null);
    assert.equal(device.online.value, true);
  });

  it("answers a change once the reading holds it, and airplane mode turns the radios off", async () => {
    await until(() => device.now("wifi") !== null);
    await quick.toggleWifi();
    assert.equal(quick.wifi.value.on, false, "the action answered after the reading came");
    await quick.toggleWifi();
    assert.equal(quick.wifi.value.on, true);

    await quick.toggleAirplane();
    assert.equal(quick.airplane.value.on, true);
    assert.equal(quick.wifi.value.on, false);
    assert.equal(quick.mobile.value.on, false);
    await quick.toggleAirplane();
    assert.equal(quick.airplane.value.on, false);
    assert.equal(quick.wifi.value.on, true);
  });

  it("shows a slider where the finger is, then the level the device took", async () => {
    await until(() => device.now("volume") !== null);
    settings.previewLevel("volume", 73);
    assert.equal(settings.sound.value?.level, 73, "the slider follows the finger at once");
    await until(() => device.now("volume")?.level === 73);
    await until(() => settings.volumePreview.value === null);
    assert.equal(settings.sound.value?.level, 73);
  });

  it("says a refused change in the alert bar, not inline, and leaves the reading as it was", async () => {
    alerts.dismiss();
    await settings.change("sound", () => Promise.reject(new Error("no sink")));
    assert.equal(settings.soundError.value, "");
    assert.equal(alerts.current.value?.text, "no sink");
    assert.equal(alerts.current.value?.tone, "error");
    assert.equal(device.now("volume")?.level, 73);
    alerts.dismiss();
  });
});
