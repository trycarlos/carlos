import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import keyboardLook from "../src/controllers/keyboard-look.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";

/** @import { App } from "../../contract.ts" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {() => boolean} check @param {number} [timeout] */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @type {App} */
const abnt2 = { id: "keyboard-abnt2", kind: "keyboard", name: "Português (ABNT2)", description: "The Brazilian layout.", icon: { name: "", url: "", file: "", text: "Ç", ink: false }, color: "", categories: [], layouts: ["phone"], entry: "bundle/", window: null, adapter: null, uses: [], version: "1.0.0", lock: null, home: null, keyboard: { api: 1, mode: "layout", layout: "layout.json", preview: "" }, source: "shell", tested: [] };

/** @param {string} label @returns {HTMLElement} */
const row = (label) => {
  const found = [...document.querySelectorAll("carlos-settings-keyboard lc-setting-row")].find((one) => one.getAttribute("label") === label);
  if (!(found instanceof HTMLElement)) throw new Error("no row " + label);
  return found;
};

describe("Settings' Keyboard page", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    keyboardLook.keyboardLooks.mutate(() => [abnt2]);
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("keyboard");
    await opened().find("carlos-settings-keyboard");
  });

  after(async () => {
    await page?.stop();
  });

  it("lists carlOS's own first, chosen, and the keyboards there are", async () => {
    await opened().settle();
    const labels = [...document.querySelectorAll("carlos-settings-keyboard lc-setting-row")].map((one) => one.getAttribute("label"));
    assert.deepEqual(labels, ["carlOS", "Português (ABNT2)"]);
    assert.ok(row("carlOS").querySelector(".settings-wifi-check") !== null, "carlOS's own is chosen");
  });

  it("chooses a keyboard at a tap, and carlOS's own again", async () => {
    row("Português (ABNT2)").click();
    await until(() => keyboardLook.chosenId.value === "keyboard-abnt2");
    await opened().settle();
    assert.ok(row("Português (ABNT2)").querySelector(".settings-wifi-check") !== null);
    row("carlOS").click();
    await until(() => keyboardLook.chosenId.value === "");
  });
});
