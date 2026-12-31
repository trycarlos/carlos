import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** How many pointer captures were asked for: a captured pointer's double-click misses the bar. */
let captures = 0;
/** The page here has no component styles, and a drag starts from where the frame is laid out. */
const placed = document.createElement("style");
placed.textContent = "carlos-windows { position: fixed; inset: 0; } .fwin { position: absolute; }";
const { setPointerCapture, hasPointerCapture } = Element.prototype;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {string} id */
const win = (id) => {
  const found = windows.list.value.find((entry) => entry.id === id);
  if (found === undefined) throw new Error("no window " + id);
  return found;
};

/** @param {string} id @param {string} selector @returns {HTMLElement} */
const part = (id, selector) => {
  const found = document.querySelector(`.fwin[data-app="${id}"] ${selector}`);
  if (!(found instanceof HTMLElement)) throw new Error("no " + selector + " in " + id);
  return found;
};

/** @param {EventTarget} target @param {string} type @param {number} x @param {number} y */
const pointer = (target, type, x, y) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX: x, clientY: y }));

/** @param {EventTarget} target */
const doubleClick = (target) => target.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));

describe("a window's title bar", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 1440;
    lock.unlock();
    // Only a real pointer can be captured, and these are dispatched.
    Element.prototype.setPointerCapture = () => { captures++; };
    Element.prototype.hasPointerCapture = () => false;
    document.head.append(placed);
    windows.open("settings");
    windows.open("browser");
    await opened().settle();
  });

  after(async () => {
    placed.remove();
    Element.prototype.setPointerCapture = setPointerCapture;
    Element.prototype.hasPointerCapture = hasPointerCapture;
    await page?.stop();
  });

  beforeEach(async () => {
    windows.area.value = { width: 1440, height: 800 };
    if (win("settings").maximized) windows.restore("settings");
    windows.place("settings", { x: 100, y: 60, width: 900, height: 600 });
    captures = 0;
    await opened().settle();
  });

  it("maximises and restores on a double-click", async () => {
    doubleClick(part("settings", ".titlebar"));
    await opened().settle();
    assert.equal(win("settings").maximized, true);
    doubleClick(part("settings", ".titlebar"));
    await opened().settle();
    const { maximized, x, y, width, height } = win("settings");
    assert.deepEqual({ maximized, x, y, width, height }, { maximized: false, x: 100, y: 60, width: 900, height: 600 });
  });

  it("leaves a double-click on a caption button to the button", async () => {
    doubleClick(part("settings", ".cap-btn"));
    await opened().settle();
    assert.equal(win("settings").maximized, false);
  });

  it("answers on the Browser's tab strip, but not on a tab", async () => {
    const before = win("browser").maximized;
    doubleClick(part("browser", "carlos-browser-tabstrip .tab"));
    assert.equal(win("browser").maximized, before);
    doubleClick(part("browser", "carlos-browser-tabstrip .titlebar"));
    assert.equal(win("browser").maximized, !before);
  });

  it("neither moves nor captures on a press that shakes by a pixel", () => {
    const bar = part("settings", ".titlebar");
    pointer(bar, "pointerdown", 400, 70);
    pointer(bar, "pointermove", 401, 71);
    pointer(bar, "pointerup", 401, 71);
    assert.equal(captures, 0);
    assert.deepEqual([win("settings").x, win("settings").y], [100, 60]);
    assert.equal(document.body.classList.contains("dragging"), false);
  });

  it("drags once the pointer has gone far enough, and stops on release", () => {
    const bar = part("settings", ".titlebar");
    pointer(bar, "pointerdown", 400, 70);
    pointer(document.body, "pointermove", 430, 90);
    assert.equal(captures, 1);
    assert.deepEqual([win("settings").x, win("settings").y], [130, 80]);
    pointer(document.body, "pointerup", 430, 90);
    pointer(document.body, "pointermove", 500, 200);
    assert.deepEqual([win("settings").x, win("settings").y], [130, 80]);
  });

  it("restores a window that opened as large as the desktop to a smaller one", async () => {
    windows.place("settings", { x: 0, y: 0, width: 1440, height: 800 });
    windows.maximize("settings");
    windows.toggleMaximize("settings");
    await opened().settle();
    const { x, y, width, height } = win("settings");
    assert.deepEqual({ x, y, width, height }, { x: 144, y: 80, width: 1152, height: 640 });
  });
});
