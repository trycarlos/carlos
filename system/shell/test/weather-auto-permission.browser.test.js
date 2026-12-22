import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoLocked, demoStores } from "./fixtures/demo-worker.js";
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

/** The kept system permissions. @returns {SystemPermissions} */
const keptSystem = () => /** @type {SystemPermissions} */ (preferences.saved.value?.systemPermissions ?? {});

/** A fetch that answers the forecast. */
const stubFetch = async () => /** @type {Response} */ ({ ok: true, status: 200, json: async () => ({ current: { temperature_2m: 23.4, weather_code: 0 } }) });

describe("Weather asks for the location by itself when the home shows", () => {
  before(async () => {
    globalThis.fetch = /** @type {typeof fetch} */ (stubFetch);
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    worker.request = (name, payload) => {
      if (name === "locateOnce") {
        locateCalls += 1;
        return Promise.resolve({ latitude: -22.9, longitude: -43.2 });
      }
      return originalRequest(name, payload);
    };
    lock.unlock();
    windows.open("settings");
    await opened().find("carlos-app-settings");
    // As rows from before the models keep it (a phone's did): 1, not true; setup is done all the same.
    await preferences.save(/** @type {Record<string, unknown>} */ ({ onboarded: 1 }));
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(permissions.prompt.value, null);
  });

  after(async () => {
    worker.request = originalRequest;
    globalThis.fetch = originalFetch;
    await page?.stop();
  });

  it("waits for the unlocked home, then asks once, and Allow reads without asking again", async () => {
    await demoLocked(true);
    await until(() => lock.locked.value);
    windows.minimizeAll();
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(permissions.prompt.value, null);
    assert.equal(locateCalls, 0);

    lock.unlock();
    await until(() => permissions.prompt.value !== null);
    const prompt = /** @type {import("../src/controllers/permissions.js").Prompt | null} */ (permissions.prompt.value);
    assert.equal(prompt?.who, "Weather");
    assert.equal(prompt?.system, "weather");
    assert.equal(prompt?.permission.id, "location");
    await opened().shows("Allow");

    await permissions.answer("allow");
    await until(() => keptSystem().weather?.granted.includes("location") === true);
    await until(() => locateCalls >= 1);
    await until(() => weather.current.value !== null);
    assert.equal(permissions.prompt.value, null);

    const before = locateCalls;
    await weather.refresh();
    await until(() => locateCalls >= before + 1);
    assert.equal(permissions.prompt.value, null);
  });

  it("refusing the first ask turns the weather off, shows the hint, and never asks again", async () => {
    windows.open("settings");
    await new Promise((resolve) => setTimeout(resolve, 40));
    await permissions.set("system:weather", "location", "ask");
    await preferences.save({ weather: { mode: "", name: "", latitude: 0, longitude: 0 } });
    const before = locateCalls;

    windows.minimizeAll();
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("refuse");
    await until(() => preferences.saved.value?.weather?.mode === "off");
    await until(() => weather.needsPlace.value === true);

    assert.equal(locateCalls, before);
    assert.equal(weather.current.value, null);
    assert.equal(permissions.prompt.value, null);

    windows.open("settings");
    await new Promise((resolve) => setTimeout(resolve, 60));
    windows.minimizeAll();
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(permissions.prompt.value, null);

    windows.open("settings");
    settings.setPage("weather");
    await opened().find("carlos-settings-weather");
    await opened().shows("Set a place for the weather");
  });
});
