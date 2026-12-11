import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("Phone in a tab", () => {
  it("shows the demo recents and the keypad's people", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Ana Souza");
      await page.shows("Mãe");
      assert.ok(document.querySelector(".phone-call") !== null);
      (await page.find('[data-pivot="keypad"]')).click();
      await page.settle();
      for (const key of ["5", "5", "5", "0"]) {
        (await page.find('[data-key="' + key + '"]')).click();
        await page.settle();
      }
      await page.shows("Matching people");
      await page.shows("Ana Souza");
      assert.ok(document.querySelector(".phone-matches .phone-person") !== null);
    } finally {
      await page.stop();
    }
  });
});
