import "@lightstart/light/markup";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { renderToStringAsync } from "@lightstart/light/markup";
import busyRing from "../busy-ring/busy-ring.js";

View.define("carlos-busy-ring", busyRing);

describe("the busy ring", () => {
  it("draws the ring and the icon's box, idle without a busy mark", async () => {
    const idle = await renderToStringAsync(html`<carlos-busy-ring><lc-icon name="os-wifi"></lc-icon></carlos-busy-ring>`, { markers: false });
    assert.match(idle, /part="carlos-busy-ring-ring"/);
    assert.match(idle, /part="carlos-busy-ring-icon"/);
    assert.equal(idle.includes("data-busy"), false);
  });

  it("marks the ring busy while busy so it turns around the icon", async () => {
    const busy = await renderToStringAsync(html`<carlos-busy-ring busy><lc-icon name="os-wifi"></lc-icon></carlos-busy-ring>`, { markers: false });
    assert.match(busy, /data-busy/);
  });
});
