import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("the camera in a tab", () => {
  it("shows the no-camera message and draws no viewfinder when nothing answers camera.*", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("No camera on this device.");
      assert.equal(document.querySelector("iframe"), null);
    } finally {
      await page.stop();
    }
  });
});
