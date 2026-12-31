import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import desktop from "../src/controllers/desktop.js";
import lock from "../src/controllers/lock.js";
import notifications from "../src/controllers/notifications.js";
import pageScreen from "../src/controllers/page-screen.js";
import quick from "../src/controllers/quick.js";
import system from "../src/controllers/system.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** @type {Element | null} */
let fullElement = null;
let lockCalls = 0;
let unlockCalls = 0;
/** @type {Record<string, PropertyDescriptor | undefined>} */
const originals = {};
let stubbed = false;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {number} ms */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {string} type @param {string} keyName @param {EventTarget} [target] @returns {KeyboardEvent} */
const key = (type, keyName, target = document) => {
  const event = new KeyboardEvent(type, { key: keyName, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

/**
 * @param {object} target
 * @param {string} name
 * @param {PropertyDescriptor} descriptor
 */
const define = (target, name, descriptor) => {
  originals[name] = Object.getOwnPropertyDescriptor(target, name);
  Object.defineProperty(target, name, { configurable: true, ...descriptor });
};

const install = () => {
  fullElement = null;
  lockCalls = 0;
  unlockCalls = 0;
  define(document, "fullscreenEnabled", { get: () => true });
  define(document, "fullscreenElement", { get: () => fullElement });
  define(document.documentElement, "requestFullscreen", {
    value: () => {
      fullElement = document.documentElement;
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    },
  });
  define(document, "exitFullscreen", {
    value: () => {
      fullElement = null;
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    },
  });
  define(navigator, "keyboard", {
    value: {
      lock: () => {
        lockCalls += 1;
        return Promise.resolve();
      },
      unlock: () => {
        unlockCalls += 1;
      },
    },
  });
  stubbed = true;
};

const restore = () => {
  if (!stubbed) return;
  for (const [name, descriptor] of Object.entries(originals)) {
    const targets = [document, document.documentElement, navigator];
    const target = targets.find((entry) => Object.getOwnPropertyDescriptor(entry, name) !== undefined);
    if (target === undefined) continue;
    if (descriptor === undefined) Reflect.deleteProperty(target, name);
    else Object.defineProperty(target, name, descriptor);
  }
  stubbed = false;
};

/** @returns {HTMLInputElement} */
const searchInput = () => {
  const input = document.querySelector("carlos-taskbar .search input");
  if (!(input instanceof HTMLInputElement)) throw new Error("no taskbar search");
  return input;
};

/** @returns {HTMLElement | null} */
const fullScreenTile = () => {
  const host = document.querySelector('carlos-tray carlos-quick-toggle[icon="os-max"]');
  const button = host?.querySelector("[part~=carlos-quick-toggle-tile]") ?? null;
  return button instanceof HTMLElement ? button : null;
};

/** @returns {HTMLElement | null} */
const commandRow = () => {
  const row = [...document.querySelectorAll("carlos-desktop-start .list lc-list-row")].find((entry) => entry.getAttribute("label") === "Full screen");
  return row instanceof HTMLElement ? row : null;
};

const closeOverlays = async () => {
  desktop.close();
  desktop.setFilter("");
  quick.closeTray();
  await opened().settle();
};

describe("the page's own full screen, on the demo backend", () => {
  before(async () => {
    install();
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.setModeChoice("desktop");
    system.width.value = 1440;
    lock.unlock();
    await opened().settle();
    await until(() => pageScreen.offered.value);
  });

  after(async () => {
    if (fullElement !== null) {
      fullElement = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    }
    await page?.stop();
    page = null;
    restore();
  });

  beforeEach(async () => {
    if (fullElement !== null) document.exitFullscreen();
    await closeOverlays();
    await until(() => !pageScreen.active.value && !pageScreen.keyboardLocked.value);
  });

  it("toggles from F11 in a field, locks the keyboard, shows the tray tile on, closes Escape's layers, and leaves from the tile", async () => {
    const input = searchInput();
    input.focus();
    const down = key("keydown", "F11", input);
    assert.equal(down.defaultPrevented, true, "F11 is taken from the browser");
    await until(() => pageScreen.active.value && pageScreen.keyboardLocked.value);
    assert.ok(lockCalls > 0);
    assert.ok(notifications.items.value.some((notice) => notice.title.includes("Esc")), "it says once how to leave");
    const noticeCount = notifications.items.value.length;

    quick.openTray("quick");
    await until(() => quick.trayOpen.value);
    await opened().settle();
    const tile = fullScreenTile();
    assert.ok(tile !== null, "the tray has a Full screen tile");
    assert.equal(tile.getAttribute("aria-pressed"), "true");
    assert.equal(notifications.items.value.length, noticeCount, "and says it only once");

    const trayEscape = key("keydown", "Escape");
    assert.equal(trayEscape.defaultPrevented, true);
    await until(() => !quick.trayOpen.value);
    desktop.open();
    await opened().settle();
    key("keydown", "Escape");
    await until(() => !desktop.shown.value);
    assert.equal(pageScreen.active.value, true, "Escape closed the panel, not the full screen");

    quick.openTray("quick");
    await opened().settle();
    const off = fullScreenTile();
    assert.ok(off !== null);
    off.click();
    await until(() => !pageScreen.active.value && !pageScreen.keyboardLocked.value);
    assert.ok(unlockCalls > 0);
    assert.equal(fullElement, null);
  });

  it("follows fullscreenchange when the browser leaves, and toggles Start once on a bare Super while locked", async () => {
    pageScreen.toggle();
    await until(() => pageScreen.active.value && pageScreen.keyboardLocked.value);
    desktop.close();
    key("keydown", "Meta");
    key("keyup", "Meta");
    await until(() => desktop.shown.value);
    key("keydown", "Meta");
    key("keyup", "Meta");
    await until(() => !desktop.shown.value);
    key("keydown", "Meta");
    key("keyup", "Meta");
    await until(() => desktop.shown.value);
    key("keydown", "Meta");
    key("keydown", "l");
    key("keyup", "l");
    key("keyup", "Meta");
    await wait(30);
    assert.equal(desktop.shown.value, true, "Super with another key is not a tap");

    fullElement = null;
    document.dispatchEvent(new Event("fullscreenchange"));
    await until(() => !pageScreen.active.value && !pageScreen.keyboardLocked.value);
    desktop.close();
    quick.openTray("quick");
    await opened().settle();
    assert.equal(fullScreenTile()?.getAttribute("aria-pressed"), "false");
  });

  it("shows the Full screen command row for the taskbar search and runs it on a click and on Enter", async () => {
    const input = searchInput();
    input.value = "full screen";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await until(() => desktop.shown.value);
    await opened().settle();
    const row = commandRow();
    assert.ok(row !== null, "Start lists Full screen");
    assert.equal(row.querySelector("[part~=lc-list-row-row]")?.getAttribute("aria-current"), "true", "the Full screen row is chosen");
    row.querySelector("[part~=lc-list-row-row]")?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await until(() => pageScreen.active.value);
    assert.equal(desktop.shown.value, false);
    document.exitFullscreen();
    await until(() => !pageScreen.active.value);

    input.value = "tela cheia";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await until(() => desktop.shown.value);
    await opened().settle();
    const typed = commandRow();
    assert.ok(typed !== null, "Start lists Full screen for tela cheia");
    assert.equal(typed.querySelector("[part~=lc-list-row-row]")?.getAttribute("aria-current"), "true", "the Full screen row is chosen");
    key("keydown", "Enter", input);
    await until(() => pageScreen.active.value);
    assert.equal(desktop.shown.value, false);
  });

  it("offers nothing when controlled frames exist", async () => {
    system.controlledFrames.value = true;
    await opened().settle();
    assert.equal(pageScreen.offered.value, false);
    const f11 = key("keydown", "F11");
    assert.equal(f11.defaultPrevented, false);
    assert.equal(pageScreen.active.value, false);
    quick.openTray("quick");
    await opened().settle();
    assert.equal(fullScreenTile(), null);
    const input = searchInput();
    input.value = "full screen";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await opened().settle();
    assert.equal(commandRow(), null);
    await closeOverlays();
    system.controlledFrames.value = false;
  });
});
