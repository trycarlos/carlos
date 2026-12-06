import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import keyboardLook from "../src/controllers/keyboard-look.js";
import language from "../src/controllers/language.js";

/** @import { App } from "../../contract.ts" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/** @type {App} */
const abnt2 = { id: "keyboard-abnt2", kind: "keyboard", name: "Português (ABNT2)", description: "The Brazilian layout.", icon: { name: "", url: "", file: "", text: "Ç", ink: false }, color: "", categories: [], layouts: ["phone"], entry: "bundle/", window: null, adapter: null, uses: [], version: "1.0.0", lock: null, home: null, keyboard: { api: 1, mode: "layout", layout: "layout.json", preview: "" }, source: "shell", tested: [] };

/** @type {App} */
const other = { ...abnt2, id: "keyboard-test", name: "Test layout" };

/** @param {() => boolean} check @param {number} [timeout] */
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("The keyboard follows the language", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    keyboardLook.keyboardLooks.mutate(() => [abnt2, other]);
  });

  after(async () => {
    await page?.stop();
  });

  it("is Portuguese (ABNT2) in Portuguese until a keyboard is chosen, then keeps the choice", async () => {
    await language.set("en");
    await until(() => keyboardLook.chosenId.value === "");
    await language.set("pt");
    await until(() => keyboardLook.chosenId.value === "keyboard-abnt2");
    await keyboardLook.setLook("keyboard-test");
    await until(() => keyboardLook.chosenId.value === "keyboard-test");
    await language.set("en");
    await until(() => keyboardLook.chosenId.value === "keyboard-test");
  });

  it("is carlOS's own when the Portuguese package is absent", async () => {
    await keyboardLook.setLook("");
    keyboardLook.keyboardLooks.mutate(() => [other]);
    await language.set("pt");
    await until(() => keyboardLook.chosenId.value === "");
    assert.equal(keyboardLook.chosen.value, null);
  });
});
