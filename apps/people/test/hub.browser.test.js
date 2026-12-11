import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("People in a tab", () => {
  it("shows the demo people and opens one", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Jane Doe");
      await page.shows("Bruno Lima");
      await page.shows("Camila Rocha");

      const rows = [...document.querySelectorAll("lc-list-row")];
      const bruno = rows.find((row) => row.textContent?.includes("Bruno Lima"));
      assert.ok(bruno, "Bruno's row is on the hub");
      const button = bruno.querySelector('[part~="lc-list-row-row"]');
      assert.ok(button instanceof HTMLElement);
      button.click();

      await page.find("people-person .pl-bigname");
      await page.shows("+55 21 5550-0177");
      assert.equal(document.querySelector("people-hub"), null);
    } finally {
      await page.stop();
    }
  });
});
