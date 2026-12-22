import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @returns {Element | null} */
const navbar = () => document.querySelector("carlos-nav-bar");

/** @param {Element} element @returns {number} */
const widthOf = (element) => element.getBoundingClientRect().width;

describe("the shell's icons at a phone's size, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/src/styles.css";
    await new Promise((resolve, reject) => {
      link.onload = () => resolve(undefined);
      link.onerror = () => reject(new Error("the page's stylesheet did not load"));
      document.head.append(link);
    });
    system.width.value = 390;
    await lock.unlock();
    assert.equal(lock.locked.value, false);
    await until(() => document.documentElement.dataset.size === "compact" && navbar() !== null);
  });

  after(async () => {
    await page?.stop();
  });

  it("keeps the nav bar's own icon sizes, an icon's size= and the shell's plain 18px", () => {
    const home = document.querySelector("carlos-nav-bar button.nav-home lc-icon");
    assert.ok(home instanceof Element, "the home icon is drawn");
    assert.equal(widthOf(home), 30);
    const others = [...document.querySelectorAll("carlos-nav-bar button:not(.nav-home) lc-icon")];
    assert.ok(others.length >= 2, "the bar's other icons are drawn");
    for (const icon of others) assert.equal(widthOf(icon), 22);
    const plain = document.createElement("lc-icon");
    plain.setAttribute("name", "os-search");
    const sized = document.createElement("lc-icon");
    sized.setAttribute("name", "os-globe");
    sized.setAttribute("size", "28");
    document.body.append(plain, sized);
    try {
      assert.equal(widthOf(plain), 18);
      assert.equal(widthOf(sized), 28, "an icon's own size= wins over the shell's 18px");
    } finally {
      plain.remove();
      sized.remove();
    }
  });
});
