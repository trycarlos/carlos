import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("the music in a tab", () => {
  it("shows the empty state and draws no albums when the stand-in serves no rows", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("No music yet");
      assert.equal(document.querySelector(".music-album"), null);
      assert.equal(document.querySelector(".music-now"), null);
    } finally {
      await page.stop();
    }
  });
});
