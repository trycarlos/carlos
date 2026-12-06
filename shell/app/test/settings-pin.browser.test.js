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

/** @param {number} index @param {string} value */
const type = (index, value) => {
  const inputs = [...document.querySelectorAll("carlos-settings-pin input")];
  const input = inputs[index];
  if (!(input instanceof HTMLInputElement)) throw new Error("no field " + String(index));
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
};

describe("Settings' PIN sheet on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("lock");
    await opened().find("carlos-settings-lock");
  });

  it("sets a PIN from the Lock page and waits for the helper's answer", async () => {
    await opened().find("carlos-settings-lock");
    await opened().shows("Set a PIN");
    button("carlos-settings-lock", "Set a PIN").click();
    await opened().find("carlos-settings-pin");
    await opened().shows("Your PIN unlocks the phone and is the password for your account.");
    await opened().find("carlos-settings-pin input");
    type(0, "1357");
    type(1, "1357");
    await until(() => pin.sheet.value?.next === "1357" && pin.sheet.value?.repeat === "1357");
    button("carlos-settings-pin", "Save").click();
    await until(() => pin.sheet.value?.done === "PIN changed.", 5000);
    await opened().shows("PIN changed.");
    button("carlos-settings-pin", "Done").click();
    assert.equal(pin.sheet.value, null);
  });
});

after(async () => {
  await page?.stop();
});
