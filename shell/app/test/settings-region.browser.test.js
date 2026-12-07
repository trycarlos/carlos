import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import preferences from "../src/controllers/preferences.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** The zones the page asked the backend to set. @type {string[]} */
const setZones = [];
const originalRequest = worker.request.bind(worker);

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/**
 * @param {string} label
 * @returns {Promise<HTMLElement>}
 */
const row = async (label) => {
  const found = await opened().find('carlos-settings-region lc-setting-row[label="' + label + '"]');
  if (!(found instanceof HTMLElement)) throw new Error("no row named " + label);
  return found;
};

describe("Settings' Language & region", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    worker.request = (name, payload) => {
      if (name === "setTimeZone") {
        const zone = String(/** @type {unknown[]} */ (payload)[0]);
        setZones.push(zone);
        return originalRequest(name, payload);
      }
      return originalRequest(name, payload);
    };
    await preferences.save({ language: "en", region: "", hourCycle: "", timeZone: "" });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("region");
    await opened().find("carlos-settings-region");
  });

  after(async () => {
    worker.request = originalRequest;
    await preferences.save({ language: "en", region: "", hourCycle: "", timeZone: "" });
    await page?.stop();
  });

  it("shows a region's example under it and keeps the chosen region", async () => {
    (await row("United States (en-US)")).click();
    await until(() => preferences.saved.value?.region === "en-US");
    await opened().settle();
    const chosen = await row("United States (en-US)");
    assert.match(chosen.textContent ?? "", /12\/07\/2026/);
    assert.match(chosen.textContent ?? "", /1,234\.5/);
  });

  it("turns the 24-hour clock on with the switch", async () => {
    const toggle = await row("24-hour clock");
    const input = toggle.querySelector("input.switch-native");
    if (!(input instanceof HTMLInputElement)) throw new Error("no switch");
    input.click();
    await until(() => preferences.saved.value?.hourCycle === "h23");
  });

  it("turns Automatic off and sets the zone picked from the search", async () => {
    const automatic = await row("Automatic");
    const input = automatic.querySelector("input.switch-native");
    if (!(input instanceof HTMLInputElement)) throw new Error("no switch");
    input.click();
    await until(() => (preferences.saved.value?.timeZone ?? "").length > 0);
    await opened().settle();

    const field = /** @type {HTMLInputElement} */ (await opened().find("carlos-settings-region lc-input input"));
    field.value = "Lisbon";
    field.dispatchEvent(new Event("input", { bubbles: true, composed: true }));

    await until(() => [...document.querySelectorAll("carlos-settings-region lc-setting-row")]
      .some((entry) => entry.textContent?.includes("Lisbon") === true));
    const lisbon = [...document.querySelectorAll("carlos-settings-region lc-setting-row")]
      .find((entry) => entry.textContent?.includes("Lisbon"));
    if (!(lisbon instanceof HTMLElement)) throw new Error("the Lisbon row is not there");
    lisbon.click();

    await until(() => preferences.saved.value?.timeZone === "Europe/Lisbon");
    await until(() => setZones.includes("Europe/Lisbon"));
  });
});
