import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import reset from "../src/controllers/reset.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 3000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/**
 * @param {string} text
 * @returns {Promise<HTMLElement>}
 */
const button = async (text) => {
  const host = await opened().find("carlos-settings-reset");
  const found = [...host.querySelectorAll("lc-button, button")].find((entry) => entry.textContent?.trim() === text);
  if (!(found instanceof HTMLElement)) throw new Error("no button " + text);
  return found;
};

/** @param {HTMLElement} element @returns {boolean} */
const disabled = (element) => element.hasAttribute("disabled") || /** @type {{ disabled?: boolean }} */ (element).disabled === true;

describe("Settings' Reset page", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("reset");
    await opened().find("carlos-settings-reset");
  });

  it("asks twice before erasing, and the red Erase waits five seconds", async () => {
    (await button("Erase…")).click();
    await until(() => reset.sheet.value === "erase-first");
    assert.match((await opened().find("carlos-settings-reset carlos-sheet")).textContent ?? "", /Erase everything on this phone\?/);
    assert.match((await opened().find("carlos-settings-reset carlos-sheet")).textContent ?? "", /PIN stays/);

    (await button("Continue")).click();
    await until(() => reset.sheet.value === "erase-second");
    assert.ok(reset.countdown.value > 0, "the countdown is running");
    assert.equal(disabled(await button("Erase (" + String(reset.countdown.value) + ")")), true, "the Erase button cannot be pressed yet");

    reset.countdown.value = 0;
    await opened().settle();
    const erase = await button("Erase");
    assert.equal(disabled(erase), false, "after five seconds the Erase button is ready");
    erase.click();
    await until(() => reset.sheet.value === null);
    assert.match(reset.note.value, /Erasing/);
  });
});

after(async () => {
  await page?.stop();
});
