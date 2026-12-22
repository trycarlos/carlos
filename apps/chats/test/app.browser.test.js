import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("the chats in a tab", () => {
  it("lists the chats, opens one, and sends what is written", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Beach trip");
      const row = [...document.querySelectorAll("lc-conversation-row")].find((one) => one.textContent?.includes("Ana Souza"));
      row?.querySelector("button")?.click();
      await page.shows("Already in my bag");
      const field = document.querySelector("lc-composer textarea");
      assert.ok(field instanceof HTMLTextAreaElement);
      field.value = "On my way";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((next) => setTimeout(next, 50));
      const send = document.querySelector("lc-composer [part~=lc-composer-send]");
      assert.ok(send instanceof HTMLButtonElement);
      send.click();
      await page.shows("On my way");
      assert.equal(field.value, "", "the composer is empty again");
    } finally {
      await page.stop();
    }
  });
});
