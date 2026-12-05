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

      const night = await page.find('site-phone button[aria-label="Night"]');
      night.click();
      const mustache = await page.find("site-phone .controls .control:last-child .segmented button");
      mustache.click();
      await page.settle();

      const chosen = await linkAt("site-phone a.fullscreen");
      assert.equal(chosen.searchParams.get("theme"), "night");
      assert.equal(chosen.searchParams.get("layout"), "mustache");
    } finally {
      await page.stop();
    }
  });
});
