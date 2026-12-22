import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import carlosAi from "../src/controllers/carlos-ai.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";
import { forgetPairing, savePairingRecord } from "../src/lib/carlos-keys.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {() => boolean} done @param {number} [timeout] @returns {Promise<void>} */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("Settings › AI shows each computer's routes and the last one that answered", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    await forgetPairing();
    await savePairingRecord({
      id: "c-studio",
      url: "http://192.168.15.57:8765",
      hostKey: "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=",
      hostName: "Studio",
      phoneId: "phone-1",
      pairedAt: "2026-12-20T10:00:00.000Z",
      endpoints: {
        home: "http://192.168.15.57:8765",
        internet: "https://pc.trycarlos.dev:8766",
        lastHomeMs: 100,
        lastInternetMs: 200,
      },
    });
    await savePairingRecord({
      id: "c-mac",
      url: "http://192.168.15.58:8765",
      hostKey: "AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI=",
      hostName: "Mac",
      phoneId: "phone-1",
      pairedAt: "2026-12-20T11:00:00.000Z",
    });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("ai");
    await opened().find("carlos-settings-ai");
  });

  after(async () => {
    windows.close("settings");
    await forgetPairing();
    await page?.stop();
    page = null;
  });

  it("lists home and internet routes, which answered last, and an internet address not known yet", async () => {
    await until(() => carlosAi.computers.value.length === 2);
    const root = await opened().find("carlos-settings-ai");
    await opened().settle();
    const text = root.textContent ?? "";
    assert.match(text, /Home: http:\/\/192\.168\.15\.57:8765/);
    assert.match(text, /Internet: https:\/\/pc\.trycarlos\.dev:8766/);
    assert.match(text, /Answered last: internet/);
    assert.match(text, /Internet: not known yet/);
  });
});
