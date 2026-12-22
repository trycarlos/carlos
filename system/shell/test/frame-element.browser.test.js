import assert from "node:assert/strict";
import { describe, it } from "node:test";
import "../src/views/carlos-frame.js";

/**
 * @typedef {HTMLElement & {
 *   readonly frame: Element | null,
 *   readonly capabilities: {
 *     ownPartition: boolean,
 *     scripts: boolean,
 *     intercept: boolean,
 *     history: boolean,
 *     zoom: boolean,
 *     anySite: boolean,
 *   },
 *   $requestUpdate: () => Promise<void>,
 *   $whenUpdated: () => Promise<void>,
 * }} FrameHost
 */

describe("<carlos-frame> in a plain page", () => {
  it("draws an iframe, forwards src, relays load and keeps the inner element", async () => {
    const host = /** @type {FrameHost} */ (document.createElement("carlos-frame"));
    host.setAttribute("src", "about:blank");
    document.body.append(host);
    try {
      await host.$whenUpdated();
      const inner = host.frame;
      assert.ok(inner instanceof HTMLIFrameElement);
      assert.equal(host.querySelector("iframe"), inner);
      assert.equal(inner.hasAttribute("partition"), false);
      assert.equal(inner.getAttribute("src"), "about:blank");
      assert.deepEqual(host.capabilities, {
        ownPartition: false,
        scripts: false,
        intercept: false,
        history: false,
        zoom: false,
        anySite: false,
      });
      assert.equal(Object.isFrozen(host.capabilities), true);

      let calls = 0;
      /** @type {Event | null} */
      let seen = null;
      host.addEventListener("load", (event) => {
        calls += 1;
        seen = /** @type {CustomEvent<{ event: Event }>} */ (event).detail.event;
      });
      const original = new Event("load");
      inner.dispatchEvent(original);
      assert.equal(calls, 1);
      assert.equal(seen, original);

      host.setAttribute("src", "about:blank?second");
      await host.$whenUpdated();
      assert.equal(host.frame, inner);
      assert.equal(host.querySelector("iframe"), inner);
      assert.equal(inner.getAttribute("src"), "about:blank?second");

      await host.$requestUpdate();
      assert.equal(host.frame, inner);
      assert.equal(host.querySelector("iframe"), inner);
    } finally {
      host.remove();
    }
  });
});
