import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import permissions from "../src/controllers/permissions.js";
import preferences from "../src/controllers/preferences.js";
import settings from "../src/controllers/settings.js";
import weather from "../src/controllers/weather.js";
import windows from "../src/controllers/windows.js";

/** @typedef {{ granted: string[], refused: string[] }} Kept */
/** @typedef {{ [feature: string]: Kept }} SystemPermissions */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** How many times the demo backend was asked for a position. */
let locateCalls = 0;
/** The original request, put back when the page closes. */
const originalRequest = worker.request.bind(worker);
/** The original fetch, put back when the page closes. */
const originalFetch = globalThis.fetch;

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
 * One option of a named choice (an lc-segmented): the radio with that text in the group so named.
 * @param {string} host
 * @param {string} group
 * @param {string} name
 * @returns {Promise<HTMLElement>}
 */
const option = async (host, group, name) => {
  const radiogroup = await opened().find(host + ' [role="radiogroup"][aria-label="' + group + '"]');
  const radio = [...radiogroup.querySelectorAll('[role="radio"]')].find((entry) => entry.textContent?.trim() === name);
  if (!(radio instanceof HTMLElement)) throw new Error("no option " + name + " in " + group);
  return radio;
};

/** A fetch that answers the forecast. */
const stubFetch = async () => /** @type {Response} */ ({ ok: true, status: 200, json: async () => ({ current: { temperature_2m: 23.4, weather_code: 0 } }) });

/** The kept system permissions. @returns {SystemPermissions} */
const keptSystem = () => /** @type {SystemPermissions} */ (preferences.saved.value?.systemPermissions ?? {});

describe("Weather asks the permission broker for the location", () => {
  before(async () => {
    globalThis.fetch = /** @type {typeof fetch} */ (stubFetch);
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
    worker.request = (name, payload) => {
      if (name === "locateOnce") {
        locateCalls += 1;
        return Promise.resolve({ latitude: -22.9, longitude: -43.2 });
      }
      return originalRequest(name, payload);
    };
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("weather");
    await opened().find("carlos-settings-weather");
    await opened().shows("Off");
  });

  after(async () => {
    worker.request = originalRequest;
    globalThis.fetch = originalFetch;
    await page?.stop();
  });

  it("shows the prompt naming Weather, and Allow saves the mode and the grant", async () => {
    await weather.turnOff();
    await until(() => preferences.saved.value?.weather?.mode === "off");
    (await option("carlos-settings-weather", "Weather", "Use my location")).click();
    await until(() => permissions.prompt.value !== null);
    assert.equal(permissions.prompt.value?.who, "Weather");
    assert.equal(permissions.prompt.value?.system, "weather");
    assert.equal(permissions.prompt.value?.permission.id, "location");
    await opened().shows("Weather");
    await opened().shows("Allow");

    await permissions.answer("allow");
    await until(() => preferences.saved.value?.weather?.mode === "here");
    await until(() => keptSystem().weather?.granted.includes("location") === true);
    await until(() => locateCalls === 1);
    await until(() => weather.current.value !== null);

    const before = locateCalls;
    await weather.refresh();
    await until(() => locateCalls === before + 1);
    assert.equal(permissions.prompt.value, null);
    assert.equal(keptSystem().weather?.granted.includes("location"), true);
  });

  it("Don't allow leaves the mode as it was and says location was not allowed", async () => {
    await permissions.set("system:weather", "location", "ask");
    await weather.pickCity({ id: "7", name: "Lisbon", label: "Lisbon, Lisbon, Portugal", latitude: 38.7, longitude: -9.1 });
    await until(() => preferences.saved.value?.weather?.mode === "city");
    await opened().settle();
    const before = locateCalls;

    (await option("carlos-settings-weather", "Weather", "Use my location")).click();
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("refuse");
    await until(() => keptSystem().weather?.refused.includes("location") === true);

    assert.equal(preferences.saved.value?.weather?.mode, "city");
    assert.equal(locateCalls, before);
    await opened().shows("Location not allowed");
  });

  it("taking the permission back in Settings stops the next reading", async () => {
    await preferences.save({
      weather: { mode: "here", name: "", latitude: 0, longitude: 0 },
      systemPermissions: { weather: { granted: ["location"], refused: [] } },
    });
    await until(() => preferences.saved.value?.weather?.mode === "here");
    await new Promise((resolve) => setTimeout(resolve, 100));
    const before = locateCalls;
    await weather.refresh();
    await until(() => locateCalls === before + 1);

    windows.open("settings");
    settings.setPage("permissions");
    await until(() => document.querySelector("carlos-settings-permissions") !== null);
    await opened().shows("Weather");
    const row = await opened().find('carlos-settings-permissions lc-setting-row[label="Weather"]');
    row.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await until(() => settings.choice.value !== null);
    await opened().settle();
    await until(() => [...document.querySelectorAll(".settings-sheet-option")]
      .some((entry) => entry.textContent?.trim() === "Don't allow"));
    const deny = [...document.querySelectorAll(".settings-sheet-option")]
      .find((entry) => entry.textContent?.trim() === "Don't allow");
    assert.ok(deny instanceof HTMLElement);
    deny.click();
    await until(() => keptSystem().weather?.refused.includes("location") === true);

    const callsBefore = locateCalls;
    await weather.refresh();
    await new Promise((resolve) => setTimeout(resolve, 80));
    assert.equal(locateCalls, callsBefore);
    assert.equal(permissions.prompt.value, null);
    assert.equal(weather.locationAllowed.value, false);
  });
});
