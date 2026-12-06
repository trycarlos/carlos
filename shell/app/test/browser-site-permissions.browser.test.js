import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import browser from "../src/controllers/browser.js";
import preferences from "../src/controllers/preferences.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/** @typedef {{ granted: string[], refused: string[] }} Kept */
/** @typedef {{ [origin: string]: Kept }} SitePermissions */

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

describe("the Browser's site permissions sheet, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    windows.open("browser");
    await until(() => document.querySelector("carlos-app-browser") !== null);
  });

  after(async () => {
    await page?.stop();
  });

  it("opens from the More menu, shows the kept answers, changes one, and forgets the site", async () => {
    const origin = "https://kept.example";
    const host = "kept.example";
    await preferences.save({ sitePermissions: { [origin]: { granted: ["camera"], refused: ["microphone"] } } });
    system.width.value = 390;
    browser.createTab(origin + "/");
    await opened().settle();
    await until(() => browser.activeTab()?.url.startsWith(origin) === true);

    browser.moreOpen.value = true;
    await opened().settle();
    const entry = await opened().find("carlos-browser-more .more-site [part~=lc-list-row-row]");
    entry.click();
    await opened().settle();

    await opened().find("carlos-browser-site-permissions .site-permissions-sheet");
    await opened().shows(host);
    assert.equal(browser.moreOpen.value, false);
    assert.equal(browser.sitePermissionsOpen.value, true);
    await opened().shows("Not allowed");

    const allow = await option("carlos-browser-site-permissions", "Microphone", "Allow");
    allow.click();
    await until(() => /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {})[origin]?.granted.includes("microphone") === true);
    await opened().settle();
    await opened().shows("Allowed");

    const forget = /** @type {HTMLElement} */ (await opened().find("carlos-browser-site-permissions .site-perm-forget"));
    forget.click();
    await until(() => preferences.saved.value?.sitePermissions?.[origin] === undefined);
    assert.equal(browser.sitePermissionsOpen.value, true);
  });
});
