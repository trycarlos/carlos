import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import "../src/views/carlos-frame.js";

/** @import { CarlosFrame } from "../src/views/carlos-frame.js" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {() => boolean} ready @returns {Promise<void>} */
const until = async (ready) => {
  for (let tries = 0; tries < 100 && !ready(); tries += 1) await new Promise((resolve) => setTimeout(resolve, 20));
};

describe("<carlos-frame> in a page without controlled frames", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("makes one iframe, keeps it through renders and address changes, gives it the tab's lookup, and relays its load", async () => {
    const frame = /** @type {CarlosFrame} */ (document.createElement("carlos-frame"));
    frame.src = "about:blank";
    frame.title = "first";
    frame.tab = "t1";
    frame.tabstop = "-1";
    /** @type {Event[]} */
    const loads = [];
    frame.addEventListener("load", (event) => loads.push(event));
    document.body.append(frame);
    await opened().settle();

    const inner = frame.frame;
    assert.ok(inner instanceof HTMLIFrameElement);
    assert.equal(frame.querySelectorAll("iframe").length, 1);
    assert.equal(inner.getAttribute("src"), "about:blank");
    assert.equal(frame.capabilities.scripts, false);
    assert.equal(frame.capabilities.ownPartition, false);
    assert.equal(document.querySelector('[data-tab="t1"]'), inner, "a tab's lookup finds the inner frame, not the element");
    assert.equal(frame.hasAttribute("tabindex"), false);
    assert.equal(inner.getAttribute("tabindex"), "-1");
    await until(() => loads.length > 0);
    assert.ok(loads.length > 0);
    assert.ok(/** @type {CustomEvent} */ (loads[0]).detail.event instanceof Event);
    assert.equal(loads[0].bubbles, false);

    frame.title = "second";
    await opened().settle();
    assert.equal(frame.frame, inner);
    assert.equal(inner.getAttribute("title"), "second");

    frame.src = "about:blank#next";
    await opened().settle();
    assert.equal(frame.frame, inner);
    assert.equal(frame.querySelectorAll("iframe").length, 1);
    assert.equal(inner.getAttribute("src"), "about:blank#next");
    frame.remove();
  });
});
