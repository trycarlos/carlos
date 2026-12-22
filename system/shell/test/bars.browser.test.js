import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import device from "../src/controllers/device.js";
import lock from "../src/controllers/lock.js";
import notifications from "../src/controllers/notifications.js";
import quick from "../src/controllers/quick.js";
import search from "../src/controllers/search.js";
import switcher from "../src/controllers/switcher.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { HOLD_MS } from "../src/lib/navbar.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/**
 * @param {EventTarget} target
 * @param {string} type
 * @param {{ x?: number, y?: number, id?: number, pointerType?: string }} [init]
 */
const point = (target, type, { x = 0, y = 0, id = 1, pointerType = "touch" } = {}) =>
  target.dispatchEvent(new PointerEvent(type, {
    pointerId: id, clientX: x, clientY: y, button: 0, pointerType,
    bubbles: true, composed: true, cancelable: true,
  }));

/** @param {Element} element @returns {Element} */
const captureless = (element) => {
  if (element instanceof HTMLElement) {
    element.setPointerCapture = () => {};
    element.releasePointerCapture = () => {};
    element.hasPointerCapture = () => true;
  }
  return element;
};

const navbar = () => /** @type {HTMLElement} */ (document.querySelector("carlos-navbar"));
const statusbar = () => captureless(/** @type {Element} */ (document.querySelector("carlos-statusbar")));
const banner = () => /** @type {HTMLElement} */ (document.getElementById("notification-banner"));

/**
 * @param {Element} target
 * @param {number} [id]
 */
const press = async (target, id = 1) => {
  const rect = target.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  point(target, "pointerdown", { x, y, id });
  return { x, y, id };
};

/**
 * @param {Element} target
 * @param {number} id
 * @param {number} x
 * @param {number} y
 */
const release = async (target, id, x, y) => {
  point(target, "pointerup", { x, y, id });
  await frame();
};

/** @param {string} which */
const tapNav = async (which) => {
  const button = navbar().querySelector('[data-nav="' + which + '"]');
  if (!(button instanceof Element)) throw new Error("no " + which + " button");
  const at = await press(button);
  await release(button, at.id, at.x, at.y);
};

describe("the phone's bars and the notification banner, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    system.width.value = 390;
    lock.unlock();
    captureless(navbar());
    await until(() => navbar() !== null && statusbar() !== null);
  });

  after(async () => {
    await page?.stop();
  });

  it("vibrates when a finger lands on a navigation button", async () => {
    const button = navbar().querySelector('[data-nav="home"]');
    if (!(button instanceof Element)) throw new Error("no home button");
    const original = device.tap;
    let taps = 0;
    device.tap = () => {
      taps += 1;
    };
    try {
      const at = await press(button);
      point(button, "pointercancel", { x: at.x, y: at.y, id: at.id });
      await frame();
      assert.equal(taps, 1);
    } finally {
      device.tap = original;
    }
  });

  it("opens search from the bar, and closes it with Back", async () => {
    await tapNav("search");
    await until(() => search.shown.value);
    await tapNav("back");
    await until(() => !search.shown.value);
  });

  it("goes home from the bar, and opens the switcher from the home", async () => {
    await until(() => switcher.drive !== null);
    windows.open("tasks");
    await until(() => windows.front.value === "tasks");
    await tapNav("home");
    await until(() => windows.front.value === null);
    await tapNav("home");
    await until(() => switcher.shown.value);
    await switcher.close();
    await until(() => !switcher.shown.value);
  });

  it("opens the switcher when Back is held", async () => {
    await until(() => switcher.drive !== null && !switcher.shown.value);
    const button = navbar().querySelector('[data-nav="back"]');
    if (!(button instanceof Element)) throw new Error("no back button");
    const at = await press(button, 3);
    try {
      await until(() => switcher.shown.value, HOLD_MS + 3000);
    } finally {
      await release(button, at.id, at.x, at.y);
    }
    await switcher.close();
    await until(() => !switcher.shown.value);
  });

  it("opens the switcher on a swipe up from the bar", async () => {
    await until(() => switcher.drive !== null && !switcher.shown.value);
    const bar = navbar();
    const rect = bar.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    point(bar, "pointerdown", { x, y, id: 4 });
    point(bar, "pointermove", { x, y: y - 40, id: 4 });
    await frame();
    try {
      await until(() => switcher.shown.value);
    } finally {
      point(bar, "pointerup", { x, y: y - 40, id: 4 });
    }
    await switcher.close();
    await until(() => !switcher.shown.value);
  });

  it("follows a pull from the status bar after its threshold, and opens quick settings on release", async () => {
    quick.close();
    const bar = statusbar();
    const x = 20;
    const start = 10;
    point(bar, "pointerdown", { x, y: start, id: 5 });
    point(bar, "pointermove", { x, y: start + 4, id: 5 });
    await frame();
    assert.equal(quick.pulled.value, null, "a short pull has not started following");
    assert.equal(quick.shown.value, false, "and has not opened anything");
    point(bar, "pointermove", { x, y: start + 12, id: 5 });
    await frame();
    assert.equal(quick.pulled.value, 12, "past the threshold the panel follows the finger");
    assert.equal(quick.shown.value, false, "but does not open until the finger lifts");
    point(bar, "pointermove", { x, y: start + 400, id: 5 });
    await frame();
    point(bar, "pointerup", { x, y: start + 400, id: 5 });
    await until(() => quick.shown.value);
    assert.equal(quick.pulled.value, null);
    quick.close();
  });

  it("rests a pull on the nearest clean edge", async () => {
    quick.open();
    await opened().settle();
    const panel = document.getElementById("quicksettings");
    const grid = document.querySelector("carlos-quick .qs-grid");
    const sliders = document.querySelector("carlos-quick .qs-sliders");
    if (!(panel instanceof HTMLElement) || !(grid instanceof Element) || !(sliders instanceof Element)) throw new Error("no quick settings parts");
    const panelTop = panel.getBoundingClientRect().top;
    const toggles = grid.getBoundingClientRect().bottom - panelTop;
    const sliderEdge = sliders.getBoundingClientRect().bottom - panelTop;
    const position = Math.round((toggles + sliderEdge) / 2 + 20);
    quick.close();
    await until(() => !quick.shown.value);
    const bar = statusbar();
    const start = 10;
    point(bar, "pointerdown", { x: 20, y: start, id: 7 });
    point(bar, "pointermove", { x: 20, y: start + position, id: 7 });
    await frame();
    await new Promise((resolve) => setTimeout(resolve, 60));
    point(bar, "pointermove", { x: 20, y: start + position, id: 7 });
    await frame();
    point(bar, "pointerup", { x: 20, y: start + position, id: 7 });
    await until(() => quick.pulled.value === null);
    assert.equal(quick.edge.value, "sliders", "rests on the slider edge nearest the finger");
    quick.close();
  });

  it("dismisses a notification with an upward swipe and opens one with a tap", async () => {
    const swiped = notifications.notify({ app: "files", appName: "Files", title: "Saved", text: "note.txt" });
    await until(() => notifications.banner.value?.id === swiped);
    await opened().settle();
    const first = banner();
    const rect = first.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    point(first, "pointerdown", { x, y, id: 6 });
    point(first, "pointerup", { x, y: y - 40, id: 6 });
    await until(() => notifications.banner.value === null);
    assert.equal(notifications.items.value.some((notice) => notice.id === swiped), false);

    let openedNotice = false;
    const tapped = notifications.notify({
      app: "files",
      appName: "Files",
      title: "Tap",
      text: "open me",
      onOpen: () => {
        openedNotice = true;
      },
    });
    await until(() => notifications.banner.value?.id === tapped);
    await opened().settle();
    const target = banner();
    const at = await press(target, 7);
    point(target, "pointerup", { x: at.x, y: at.y, id: at.id });
    target.click();
    await until(() => openedNotice && notifications.banner.value === null);
    assert.equal(notifications.items.value.some((notice) => notice.id === tapped), false);
  });

  it("keeps a notification nobody touched in the list once its banner has gone, but not one that answered the person", async () => {
    const missed = notifications.notify({ app: "files", appName: "Files", title: "Missed", text: "later" });
    await until(() => notifications.banner.value?.id === missed);
    await until(() => notifications.banner.value === null, 8000);
    assert.equal(notifications.items.value.some((notice) => notice.id === missed), true);
    notifications.dismiss(missed);

    const answered = notifications.notify({ app: "files", appName: "Files", title: "Done", text: "", answer: true });
    await until(() => notifications.banner.value?.id === answered);
    await until(() => notifications.banner.value === null, 8000);
    assert.equal(notifications.items.value.some((notice) => notice.id === answered), false);
  });
});
