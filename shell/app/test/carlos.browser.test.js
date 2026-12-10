import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import carlos from "../src/controllers/carlos.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/** @returns {Awaited<ReturnType<typeof openPage>>} */
const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

describe("Carlos's face on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
    page = null;
  });

  it("asks with a typed request and shows the answer's headline", async () => {
    carlos.use({
      model: {
        answeredBy: "Test",
        async *turn() {
          yield { type: "text", text: "Brightness is 40 percent." };
          yield { type: "done" };
        },
      },
      env: {
        async act() {
          return null;
        },
        async contacts() {
          return [];
        },
        async apps() {
          return [];
        },
        async openApp() {},
        async readings() {
          return {};
        },
      },
      config: { url: "http://127.0.0.1:8765", token: "test", agent: "claude" },
      textDefault: true,
    });
    carlos.startListening();
    await carlos.stopListening();
    const input = /** @type {HTMLInputElement} */ (await opened().find("carlos-face input.face-input"));
    input.value = "set the brightness to 40 percent";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await opened().shows("Brightness is 40 percent.", { timeout: 5000 });
    const headline = await opened().find("carlos-face .face-hi");
    assert.equal(headline.textContent?.trim(), "Brightness is 40 percent.");
  });
});
