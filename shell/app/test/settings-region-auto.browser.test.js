import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import preferences from "../src/controllers/preferences.js";

/** @import { TimeZoneState } from "../../contract.ts" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** The zones the page asked the backend to set. @type {string[]} */
const setZones = [];
const originalRequest = worker.request.bind(worker);

/** The system the test pretends to run on: UTC, on Brazil's network. @type {TimeZoneState} */
const state = {
  zone: "UTC",
  networkCountry: "BR",
  networkOffset: -180,
  countryZones: ["America/Noronha", "America/Sao_Paulo", "America/Manaus"],
  state: "idle",
  message: "",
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

describe("the automatic time zone", () => {
  before(async () => {
    worker.request = (name, payload) => {
      if (name === "timeZone") return Promise.resolve({ ...state });
      if (name === "setTimeZone") {
        const zone = String(/** @type {unknown[]} */ (payload)[0]);
        setZones.push(zone);
        return Promise.resolve({ ...state, zone });
      }
      return originalRequest(name, payload);
    };
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    worker.request = originalRequest;
    await preferences.save({ language: "en", region: "", hourCycle: "", timeZone: "" });
    await page?.stop();
  });

  it("picks the network country's zone with the network's offset", async () => {
    await until(() => setZones.includes("America/Sao_Paulo"));
    assert.deepEqual(setZones, ["America/Sao_Paulo"]);
  });
});
