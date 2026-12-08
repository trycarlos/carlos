import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import { UNAVAILABLE } from "../src/lib/terminal.js";

describe("the terminal in a tab", () => {
  it("shows the unavailable message and draws no xterm when no carlOS answers terminal.*", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows(UNAVAILABLE);
      assert.equal(document.querySelector(".xterm"), null);
    } finally {
      await page.stop();
    }
  });
});
