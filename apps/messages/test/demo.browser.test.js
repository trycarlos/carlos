import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";

describe("the messages in a tab", () => {
  it("shows the demo conversations and opens one", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Ana Souza");
      assert.ok(document.querySelectorAll(".messages-thread").length >= 3, "the demo list has conversations");
      assert.ok(page.text().includes("WhatsApp"), "the list marks the provider");

      const first = document.querySelector(".messages-thread");
      assert.ok(first instanceof HTMLElement);
      first.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      await page.shows("Chegou sim, comecei ontem.");
      assert.equal(Reflect.get(document.querySelector("messages-conversation") ?? {}, "_shownId").length > 0, true, "opening a conversation runs its opening");
      assert.ok(document.querySelector(".messages-compose") instanceof HTMLElement, "the composer is there");
      assert.equal(document.querySelectorAll(".messages-bubble").length > 0, true);
    } finally {
      await page.stop();
    }
  });
});
