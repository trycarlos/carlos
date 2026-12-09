import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("the files in a tab", () => {
  it("says the home cannot be read when the stand-in answers no files.*", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("can't be read");
      assert.equal(document.querySelector(".row"), null);
      assert.equal(document.querySelector("carlos-files-row"), null);
    } finally {
      await page.stop();
    }
  });
});
