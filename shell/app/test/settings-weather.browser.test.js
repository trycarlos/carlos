import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import browser from "../src/controllers/browser.js";
import preferences from "../src/controllers/preferences.js";
import settings from "../src/controllers/settings.js";
import weather from "../src/controllers/weather.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** The URLs the weather asked for. @type {string[]} */
const requested = [];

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

/** The original fetch, put back when the page closes. */
const originalFetch = globalThis.fetch;

/** A fetch that answers the geocoding search and the forecast. */
const stubFetch = async (/** @type {string | URL | Request} */ input) => {
  const url = String(input);
  requested.push(url);
  const body = url.includes("/v1/search")
    ? { results: [{ id: 7, name: "Lisbon", admin1: "Lisbon", country: "Portugal", latitude: 38.7, longitude: -9.1 }] }
    : { current: { temperature_2m: 23.4, weather_code: 0 } };
  return /** @type {Response} */ ({ ok: true, status: 200, json: async () => body });
};

describe("Settings' Weather and search engine", () => {
  before(async () => {
    globalThis.fetch = /** @type {typeof fetch} */ (stubFetch);
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("weather");
    await opened().find("carlos-settings-weather");
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    await page?.stop();
  });

  it("finds a city from the geocoding answer and keeps it for the forecast", async () => {
    await opened().shows("Off");
    (await option("carlos-settings-weather", "Weather", "A city")).click();
    await until(() => preferences.saved.value?.weather?.mode === "city");

    const field = /** @type {HTMLInputElement} */ (await opened().find("carlos-settings-weather input"));
    field.value = "Lisbon";
    field.dispatchEvent(new Event("input", { bubbles: true, composed: true }));

    await until(() => weather.results.value.length > 0, 5000);
    assert.deepEqual(weather.results.value.map((entry) => entry.label), ["Lisbon, Lisbon, Portugal"]);

    const row = [...document.querySelectorAll("carlos-settings-weather lc-setting-row")]
      .find((entry) => entry.textContent?.includes("Lisbon, Lisbon, Portugal"));
    if (!(row instanceof HTMLElement)) throw new Error("the result row is not there");
    row.click();

    await until(() => preferences.saved.value?.weather?.name === "Lisbon");
    assert.deepEqual(
      { mode: preferences.saved.value?.weather?.mode, latitude: preferences.saved.value?.weather?.latitude, longitude: preferences.saved.value?.weather?.longitude },
      { mode: "city", latitude: 38.7, longitude: -9.1 },
    );
    await until(() => weather.current.value?.temp === 23);
    assert.ok(requested.some((url) => url.includes("api.open-meteo.com/v1/forecast") && url.includes("latitude=38.7") && url.includes("longitude=-9.1")));
    assert.equal(weather.current.value?.place, "Lisbon");
  });

  it("changes where the Browser searches", async () => {
    settings.setPage("privacy");
    await opened().find("carlos-settings-privacy");
    (await option("carlos-settings-privacy", "Search engine", "Google")).click();
    await until(() => preferences.saved.value?.searchEngine === "google");
    const tab = browser.openTab("nix flakes");
    assert.equal(tab.url, "https://www.google.com/search?q=nix%20flakes");
  });
});
