import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import pin from "../src/controllers/pin.js";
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

/** @param {string} host @param {string} label @returns {HTMLButtonElement} */
const button = (host, label) => {
  const scope = document.querySelector(host);
  const found = [...(scope?.querySelectorAll("lc-button, button") ?? [])]
    .find((entry) => entry.textContent?.trim() === label);
  if (!(found instanceof HTMLElement)) throw new Error("no button " + label);
  return /** @type {HTMLButtonElement} */ (found);
};

/** @param {string} value */
const type = async (value) => {
  const input = document.querySelector("carlos-settings-pin input");
  if (!(input instanceof HTMLInputElement)) throw new Error("no field");
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  await opened().settle();
};

/** @param {string} step */
const toStep = async (step) => {
  try {
    await until(() => pin.sheet.value?.step === step);
  } catch {
    throw new Error("wanted " + step + ", got " + JSON.stringify(pin.sheet.value));
  }
};

describe("Settings' PIN sheet on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("lock");
    await opened().find("carlos-settings-lock");
  });

  it("sets a PIN one step at a time, with a mismatch to choose again", async () => {
    await opened().shows("Set a PIN");
    button("carlos-settings-lock", "Set a PIN").click();
    await opened().find("carlos-settings-pin");
    await toStep("choose");
    await opened().shows("Choose a new PIN");

    await type("135791");
    button("carlos-settings-pin", "Next").click();
    await toStep("confirm");
    await opened().shows("Enter the new PIN again");

    await type("135792");
    button("carlos-settings-pin", "Save").click();
    await toStep("choose");
    await opened().shows("The PINs didn't match. Choose your new PIN again.");

    await type("135791");
    button("carlos-settings-pin", "Next").click();
    await toStep("confirm");
    await type("135791");
    button("carlos-settings-pin", "Save").click();
    await toStep("done");
    await opened().shows("PIN set");
    button("carlos-settings-pin", "Done").click();
    assert.equal(pin.sheet.value, null);
  });

  it("checks the current PIN before changing it", async () => {
    pin.open("change");
    await opened().shows("Enter your current PIN");

    await type("0000");
    button("carlos-settings-pin", "Next").click();
    await opened().shows("That's not your current PIN.");
    await until(() => pin.sheet.value?.step === "current" && pin.sheet.value.error.length > 0);

    await type("2468");
    button("carlos-settings-pin", "Next").click();
    await toStep("choose");
    await type("135791");
    button("carlos-settings-pin", "Next").click();
    await toStep("confirm");
    await type("135791");
    button("carlos-settings-pin", "Save").click();
    await toStep("done");
    await opened().shows("PIN changed");
    button("carlos-settings-pin", "Done").click();
    assert.equal(pin.sheet.value, null);
  });

  it("removes a PIN after checking the current one", async () => {
    pin.open("remove");
    await opened().shows("The lock becomes a swipe.");
    await type("2468");
    button("carlos-settings-pin", "Remove").click();
    await toStep("done");
    await opened().shows("PIN removed");
    button("carlos-settings-pin", "Done").click();
    assert.equal(pin.sheet.value, null);
  });
});

after(async () => {
  await page?.stop();
});
