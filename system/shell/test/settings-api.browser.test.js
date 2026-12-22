import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import lock from "../src/controllers/lock.js";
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
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const openAbout = async () => {
  windows.open("settings");
  await opened().find("carlos-app-settings");
  settings.setPage("about");
  await until(() => settings.page.value === "about");
  await opened().settle();
  await until(() => document.querySelector("carlos-settings-about") !== null);
};

describe("Settings › About › carlOS API, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
    await until(() => apps.installed.value.length > 0);
  });

  after(async () => {
    await page?.stop();
  });

  it("shows the served level in About and opens the API page from its row", async () => {
    await openAbout();
    const row = [...document.querySelectorAll("carlos-settings-about lc-setting-row")].find((entry) => entry.getAttribute("label") === "carlOS API");
    assert.ok(row, "About has the carlOS API row");
    assert.match(row.textContent ?? "", /Level 10/);

    row.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await until(() => settings.page.value === "api");
    await opened().settle();
    await until(() => document.querySelector("carlos-settings-api") !== null);
  });

  it("shows the levels newest first and at least one installed app", async () => {
    const labels = [...document.querySelectorAll("carlos-settings-api lc-setting-row")].map((entry) => entry.getAttribute("label"));
    assert.ok(labels.includes("Level 10"), "the page names level 10");
    assert.ok(labels.includes("Level 9"), "the page names level 9");
    assert.ok(labels.includes("Level 8"), "the page names level 8");
    assert.ok(labels.includes("Level 7"), "the page names level 7");
    assert.ok(labels.includes("Level 6"), "the page names level 6");
    assert.ok(labels.includes("Level 1"), "the page names level 1");
    assert.ok(labels.indexOf("Level 10") < labels.indexOf("Level 9"), "the newest level comes first");
    assert.ok(labels.indexOf("Level 9") < labels.indexOf("Level 8"), "the newest level comes first");
    assert.ok(labels.indexOf("Level 8") < labels.indexOf("Level 7"), "level 8 comes before level 7");
    assert.ok(labels.indexOf("Level 7") < labels.indexOf("Level 6"), "the newest level comes first");
    assert.ok(labels.indexOf("Level 6") < labels.indexOf("Level 1"), "the newest level comes first");
    const installed = apps.installed.value;
    assert.ok(installed.some((entry) => labels.includes(entry.name)), "at least one installed app is listed");
  });
});
