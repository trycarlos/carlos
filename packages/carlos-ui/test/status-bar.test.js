import "@lightstart/light/markup";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { renderToStringAsync } from "@lightstart/light/markup";
import statusBar from "../status-bar/status-bar.js";

View.define("carlos-status-bar", statusBar);

/** @param {string[]} using */
const draw = (using) =>
  renderToStringAsync(html`<carlos-status-bar .using=${using} time="08:56"></carlos-status-bar>`, { markers: false });

describe("the status bar's permission signs", () => {
  it("draws no dot when nothing is in use", async () => {
    const out = await draw([]);
    assert.equal(out.includes("carlos-status-bar-using"), false);
    assert.equal(out.includes("in use"), false);
  });

  it("draws each permission in use as its icon, and a dot for one with no icon", async () => {
    const out = await draw(["camera", "microphone", "location", "screen", "workout", "clipboard"]);
    for (const icon of ["os-camera", "os-mic", "os-location", "os-screen", "os-activity"]) assert.match(out, new RegExp('name="' + icon + '"'));
    assert.match(out, /aria-label="Clipboard in use"/);
    assert.equal((out.match(/<lc-icon/g) ?? []).length >= 5, true);
  });

  it("draws one sign per permission in use, before the other state icons", async () => {
    const out = await draw(["microphone", "location"]);
    assert.match(out, /aria-label="Microphone in use"/);
    assert.match(out, /aria-label="Location in use"/);
    const microphone = out.indexOf("Microphone in use");
    const wifi = out.indexOf("carlos-status-bar-wifi");
    assert.ok(microphone >= 0);
    if (wifi >= 0) assert.ok(microphone < wifi, "the sign sits before the other state icons");
  });
});

/** @param {{ powered: boolean, connected: boolean } | null} bluetooth */
const drawBluetooth = (bluetooth) =>
  renderToStringAsync(html`<carlos-status-bar .bluetooth=${bluetooth} time="08:56"></carlos-status-bar>`, { markers: false });

describe("the status bar's Bluetooth mark", () => {
  it("draws nothing without Bluetooth or while it is off", async () => {
    assert.equal((await drawBluetooth(null)).includes("carlos-status-bar-bluetooth"), false);
    assert.equal((await drawBluetooth({ powered: false, connected: false })).includes("carlos-status-bar-bluetooth"), false);
  });

  it("draws the mark while on, and a dot while something is connected", async () => {
    const on = await drawBluetooth({ powered: true, connected: false });
    assert.match(on, /part="carlos-status-bar-bluetooth"/);
    assert.equal(on.includes("carlos-status-bar-bluetooth-dot"), false);
    const connected = await drawBluetooth({ powered: true, connected: true });
    assert.match(connected, /part="carlos-status-bar-bluetooth-dot"/);
  });
});
