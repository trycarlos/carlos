import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("the live phone", () => {
  it("opens the same OS, in the chosen look, full screen", async () => {
    const page = await openPage(manifest, { path: "/", args: { os: "https://os.example/", theme: "cobalt", layout: "metro" } });
    try {
      /** @param {string} selector @returns {Promise<URL>} */
      const linkAt = async (selector) => {
        const link = await page.find(selector);
        assert.ok(link instanceof HTMLAnchorElement);
        return new URL(link.getAttribute("href") ?? "");
      };

      const start = await linkAt("site-phone a.fullscreen");
      assert.equal(start.origin, "https://os.example");
      assert.equal(start.pathname, "/");
      assert.equal(start.searchParams.get("backend"), "demo");
      assert.equal(start.searchParams.get("theme"), "cobalt");
      assert.equal(start.searchParams.get("layout"), "metro");

      const themeTrigger = await page.find('site-phone [data-picker="theme"]');
      themeTrigger.click();
      await page.settle();
      const night = await page.find("site-phone .menu-theme .theme-item:nth-child(3)");
      assert.equal(night.getAttribute("aria-pressed"), "false");
      night.click();
      await page.settle();

      const layoutTrigger = await page.find('site-phone [data-picker="layout"]');
      layoutTrigger.click();
      await page.settle();
      const mustache = await page.find("site-phone .menu-layout .layout-item");
      mustache.click();
      await page.settle();

      const chosen = await linkAt("site-phone a.fullscreen");
      assert.equal(chosen.searchParams.get("theme"), "night");
      assert.equal(chosen.searchParams.get("layout"), "mustache");
    } finally {
      await page.stop();
    }
  });

  it("posts the chosen theme to the running OS and closes the Theme menu", async () => {
    const page = await openPage(manifest, { path: "/", args: { os: "https://os.example/", theme: "cobalt", layout: "metro" } });
    try {
      const frame = await page.find(".screen iframe");
      const calls = /** @type {unknown[][]} */ ([]);
      /** @param {...unknown} args */
      const post = (...args) => calls.push(args);
      Object.defineProperty(frame, "contentWindow", { configurable: true, value: { postMessage: post } });

      const trigger = await page.find('site-phone [data-picker="theme"]');
      trigger.click();
      await page.settle();
      const menu = await page.find("site-phone .menu-theme");
      assert.equal(menu.hasAttribute("data-open"), true, "the Theme menu did not open");

      const night = await page.find("site-phone .menu-theme .theme-item:nth-child(3)");
      night.click();
      await page.settle();

      assert.equal(menu.hasAttribute("data-open"), false, "the Theme menu stayed open");
      assert.equal(calls.length, 1, "the choice posted nothing");
      assert.deepEqual(calls[0][0], { carlos: "look", theme: "night", layout: "metro" });
      assert.equal(calls[0][1], "https://os.example");
    } finally {
      await page.stop();
    }
  });

  it("does not choose the Android layout", async () => {
    const page = await openPage(manifest, { path: "/", args: { os: "https://os.example/", theme: "cobalt", layout: "metro" } });
    try {
      const trigger = await page.find('site-phone [data-picker="layout"]');
      trigger.click();
      await page.settle();

      const android = await page.find("site-phone .menu-layout .layout-item.is-soon");
      assert.equal(/** @type {HTMLButtonElement} */ (android).disabled, true);
      android.click();
      await page.settle();

      const link = await page.find("site-phone a.fullscreen");
      assert.ok(link instanceof HTMLAnchorElement);
      const url = new URL(link.getAttribute("href") ?? "");
      assert.equal(url.searchParams.get("layout"), "metro");
    } finally {
      await page.stop();
    }
  });
});
