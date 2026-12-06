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

  it("draws one square dot per permission in use, before the other state icons", async () => {
    const out = await draw(["microphone", "location"]);
    assert.match(out, /aria-label="Microphone in use"/);
    assert.match(out, /aria-label="Location in use"/);
    const microphone = out.indexOf("Microphone in use");
    const wifi = out.indexOf("carlos-status-bar-wifi");
    assert.ok(microphone >= 0);
    if (wifi >= 0) assert.ok(microphone < wifi, "the sign sits before the other state icons");
  });
});
