import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import browser from "../src/controllers/browser.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @import { BrowserTab } from "../src/controllers/browser.js" */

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

/**
 * A loaded tab of the test's own, ready for a pull.
 * @param {string} url
 * @returns {Promise<BrowserTab>}
 */
const loadedTab = async (url) => {
  const tab = browser.createTab(url);
  browser.loaded(tab.id, tab.url);
  await opened().settle();
  await until(() => browser.activeTab()?.loading === false);
  const fresh = browser.get(tab.id);
  if (fresh === null) throw new Error("the tab went away");
  return fresh;
};

/**
 * @param {BrowserTab} tab
 * @param {{ pull: number | "release" | "cancel" }} value
 */
const report = (tab, value) => browser.frameMessage(tab.id, tab.token + JSON.stringify(value));

/**
 * @param {BrowserTab} tab
 * @returns {Promise<void>}
 */
const finish = async (tab) => {
  browser.loaded(tab.id, tab.url);
  await opened().settle();
};

describe("the Browser's pull to refresh, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    windows.open("browser");
    await until(() => document.querySelector("carlos-app-browser") !== null);
  });

  after(async () => {
    await page?.stop();
  });

  it("shows the line and reloads once on a ready release in phone mode", async () => {
    system.setModeChoice("phone");
    system.width.value = 390;
    await opened().settle();
    const tab = await loadedTab("https://pull.example/");

    report(tab, { pull: 80 });
    await opened().settle();
    const indicator = await opened().find("carlos-app-browser .pull-overlay lc-pull-indicator");
    assert.equal(indicator.hasAttribute("ready"), true);

    const before = browser.reloadTick.value;
    report(tab, { pull: "release" });
    await opened().settle();
    assert.equal(browser.reloadTick.value, before + 1);
    assert.equal(browser.pullRefreshing.value, true);
    assert.equal(indicator.hasAttribute("refreshing"), true);

    await finish(tab);
    assert.equal(browser.pullRefreshing.value, false);
    assert.equal(indicator.hasAttribute("refreshing"), false);
    browser.closeTab(tab.id);
    await opened().settle();
  });

  it("springs back without reloading on an early release", async () => {
    system.setModeChoice("phone");
    system.width.value = 390;
    await opened().settle();
    const tab = await loadedTab("https://early.example/");

    report(tab, { pull: 24 });
    await opened().settle();
    const indicator = await opened().find("carlos-app-browser .pull-overlay lc-pull-indicator");
    assert.equal(indicator.hasAttribute("ready"), false);

    const before = browser.reloadTick.value;
    report(tab, { pull: "release" });
    await opened().settle();
    assert.equal(browser.reloadTick.value, before);
    assert.equal(browser.pullRefreshing.value, false);
    assert.equal(browser.pull.value, 0);
    browser.closeTab(tab.id);
    await opened().settle();
  });

  it("ignores the reports on a desktop", async () => {
    system.setModeChoice("desktop");
    system.width.value = 1440;
    await opened().settle();
    const tab = await loadedTab("https://desktop.example/");
    assert.equal(document.querySelector("carlos-app-browser .pull-overlay"), null);

    const before = browser.reloadTick.value;
    report(tab, { pull: 80 });
    report(tab, { pull: "release" });
    await opened().settle();
    assert.equal(browser.reloadTick.value, before);
    assert.equal(browser.pullRefreshing.value, false);
    assert.equal(document.querySelector("carlos-app-browser .pull-overlay"), null);
    browser.closeTab(tab.id);
    await opened().settle();
  });
});
