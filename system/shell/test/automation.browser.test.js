import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoLocked, demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import windows from "../src/controllers/windows.js";

/** @typedef {{
 *   openTab: (url: string) => unknown,
 *   newPrivateTab: (url?: string) => unknown,
 *   openSite: (url: string) => unknown,
 *   navigate: (url: string) => void,
 *   active: () => Element | null,
 *   count: () => number,
 *   blocked: () => number,
 * }} BrowserHooks
 * @typedef {{
 *   open: (app: string) => boolean,
 *   toggleStart: () => void,
 *   search: () => void,
 *   setWeather: (value: unknown) => void,
 *   home: () => void,
 *   size: () => string,
 *   windows: () => unknown[],
 *   minimize: (app: string) => void,
 *   focus: (app: string) => void,
 *   switcher: () => void,
 *   keyboard: () => void,
 *   useKeyboard: (id: string) => unknown,
 *   quick: () => void,
 *   notify: (options: unknown) => string,
 *   clearNotifications: () => void,
 *   siteNotification: (value: unknown) => void,
 *   siteTitle: (url: string, title: string) => void,
 *   back: () => void,
 *   lock: () => void,
 *   unlock: () => Promise<void>,
 *   power: () => void,
 * }} ShellHooks
 * @typedef {{ show: (page?: string) => void, page: () => string }} SettingsHooks
 * @typedef {typeof window & { __browser?: BrowserHooks, __shell?: ShellHooks, __settings?: SettingsHooks }} AutomatedWindow
 */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

const automated = () => /** @type {AutomatedWindow} */ (window);

/** @param {() => boolean} done @param {number} [timeout] @returns {Promise<void>} */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {object} value */
const serialize = (value) =>
  Object.entries(value)
    .map(([name, entry]) => name + ":" + (typeof entry === "function" ? "function" : typeof entry))
    .sort();

describe("the automation hooks", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("publishes the three globals with every entry", () => {
    const shell = automated().__shell;
    const browser = automated().__browser;
    const settings = automated().__settings;
    assert.ok(shell);
    assert.ok(browser);
    assert.ok(settings);
    assert.deepEqual(serialize(browser), [
      "active:function",
      "blocked:function",
      "count:function",
      "navigate:function",
      "newPrivateTab:function",
      "openSite:function",
      "openTab:function",
    ]);
    assert.deepEqual(serialize(settings), ["page:function", "show:function"]);
    assert.deepEqual(serialize(shell), [
      "back:function",
      "clearNotifications:function",
      "focus:function",
      "home:function",
      "keyboard:function",
      "lock:function",
      "minimize:function",
      "mode:function",
      "notify:function",
      "open:function",
      "power:function",
      "quick:function",
      "screenshot:function",
      "search:function",
      "secretRequired:function",
      "setWeather:function",
      "siteNotification:function",
      "siteTitle:function",
      "size:function",
      "switcher:function",
      "toggleStart:function",
      "unlock:function",
      "useKeyboard:function",
      "volumeKey:function",
      "windows:function",
    ]);
  });

  it("opens an app and goes home through __shell", async () => {
    const shell = automated().__shell;
    assert.ok(shell);
    assert.equal(shell.open("tasks"), true);
    await opened().find("carlos-app-tasks");
    assert.equal(windows.front.value, "tasks");
    shell.home();
    await opened().settle();
    await new Promise((resolve) => setTimeout(resolve, 600));
    assert.equal(windows.front.value, null);
  });

  it("grows the tab count through __browser.openTab", async () => {
    const browser = automated().__browser;
    assert.ok(browser);
    const before = browser.count();
    browser.openTab("about:blank");
    await opened().settle();
    assert.ok(browser.count() > before);
  });

  it("unlocks through __shell", async () => {
    const shell = automated().__shell;
    assert.ok(shell);
    await demoLocked(true);
    await until(() => lock.locked.value);
    await shell.unlock();
    assert.equal(lock.locked.value, false);
  });
});
