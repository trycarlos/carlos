import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { effect } from "@lightstart/light/signals";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import desktop from "../src/controllers/desktop.js";
import device from "../src/controllers/device.js";
import lock from "../src/controllers/lock.js";
import quick from "../src/controllers/quick.js";
import system from "../src/controllers/system.js";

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
const until = async (check, timeout = 5000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {number} ms */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {Element} element */
const capture = (element) => {
  element.setPointerCapture = () => undefined;
  element.releasePointerCapture = () => undefined;
  element.hasPointerCapture = () => false;
};

/**
 * @param {EventTarget} target
 * @param {string} type
 * @param {{ x?: number, y?: number, id?: number }} [init]
 */
const point = (target, type, { x = 0, y = 0, id = 1 } = {}) =>
  target.dispatchEvent(new PointerEvent(type, {
    pointerId: id,
    clientX: x,
    clientY: y,
    button: 0,
    pointerType: "touch",
    bubbles: true,
    composed: true,
    cancelable: true,
  }));

/**
 * @param {Element} target
 * @param {number} fromY
 * @param {number} toY
 * @param {number} [steps]
 * @param {number} [delay]
 */
const drag = async (target, fromY, toY, steps = 10, delay = 40) => {
  capture(target);
  point(target, "pointerdown", { x: 20, y: fromY });
  for (let step = 1; step <= steps; step++) {
    await wait(delay);
    point(target, "pointermove", { x: 20, y: fromY + ((toY - fromY) * step) / steps });
  }
  point(target, "pointerup", { x: 20, y: toY });
  await wait(delay);
};

/** @returns {Element} */
const quickElement = () => {
  const found = document.querySelector("carlos-quick");
  if (!(found instanceof Element)) throw new Error("no quick settings");
  return found;
};

/** @param {string} key */
const press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

describe("quick settings and the desktop Start, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 390;
    lock.unlock();
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("opens quick settings", async () => {
    quick.open();
    await opened().settle();
    assert.equal(quick.shown.value, true);
    assert.equal(quickElement().classList.contains("open"), true);
    assert.equal(quickElement().hasAttribute("hidden"), false);
  });

  it("springs the panel back open when a push comes up short", async () => {
    quick.open();
    await opened().settle();
    const host = quickElement();
    const height = host instanceof HTMLElement && host.offsetHeight > 0 ? host.offsetHeight : window.innerHeight;
    await drag(host, 200, 200 - height * 0.1);
    assert.equal(quick.shown.value, true);
    assert.equal(quick.edge.value, "full");
  });

  it("closes the panel when it is pushed almost all the way up", async () => {
    quick.open();
    await opened().settle();
    const host = quickElement();
    const height = Math.max(host instanceof HTMLElement ? host.offsetHeight : 0, window.innerHeight);
    await drag(host, 200, 200 - height * 0.9);
    await until(() => !quick.shown.value);
  });

  it("commits the brightness when its slider is dragged", async () => {
    quick.open();
    await opened().settle();
    const track = document.querySelector("carlos-quick .qs-slider .qs-track");
    assert.ok(track instanceof HTMLElement);
    capture(track);
    const rect = track.getBoundingClientRect();
    const before = quick.brightness.value.level;
    point(track, "pointerdown", { x: rect.left + rect.width * 0.2, y: rect.top + rect.height / 2 });
    point(track, "pointermove", { x: rect.left + rect.width * 0.8, y: rect.top + rect.height / 2 });
    point(track, "pointerup", { x: rect.left + rect.width * 0.8, y: rect.top + rect.height / 2 });
    await until(() => quick.brightness.value.level !== before && quick.brightness.value.level >= 70);
    quick.close();
    await opened().settle();
  });

  it("reports a slider's level while the finger drags, throttled, and the final level on release", async () => {
    quick.open();
    await opened().settle();
    const slider = document.querySelector("carlos-quick .qs-sliders carlos-quick-slider");
    assert.ok(slider instanceof HTMLElement);
    const track = slider.querySelector(".qs-track");
    assert.ok(track instanceof HTMLElement);
    capture(track);
    const rect = track.getBoundingClientRect();
    const xOf = (/** @type {number} */ fraction) => rect.left + rect.width * fraction;
    const y = rect.top + rect.height / 2;
    /** @type {number[]} */
    const levels = [];
    /** @param {Event} event */
    const onLevel = (event) => {
      if (event instanceof CustomEvent && /** @type {{ type?: string }} */ (event.detail).type === "level") levels.push(/** @type {{ level: number }} */ (event.detail).level);
    };
    slider.addEventListener("carlos-quick-slider", onLevel);
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    point(track, "pointerdown", { x: xOf(0.2), y });
    point(track, "pointermove", { x: xOf(0.8), y });
    await frame();
    assert.deepEqual(levels, [80], "the first move is sent at once");
    point(track, "pointermove", { x: xOf(0.6), y });
    point(track, "pointermove", { x: xOf(0.5), y });
    await frame();
    assert.deepEqual(levels, [80], "further moves inside 100 ms wait for the next send");
    await wait(120);
    assert.deepEqual(levels, [80, 50], "the last level inside the window is sent when it ends");
    point(track, "pointerup", { x: xOf(0.3), y });
    await wait(20);
    assert.deepEqual(levels, [80, 50, 30], "the release sends its final level");
    slider.removeEventListener("carlos-quick-slider", onLevel);
    quick.close();
    await opened().settle();
  });

  it("sends one request per level at a time, latest wins, and shows the asked level until the device reports it", async () => {
    await until(() => device.now("brightness") !== null && device.now("volume") !== null);
    /** @type {number[]} */
    const seen = [];
    const stop = effect(() => seen.push(quick.brightness.value.level));
    const first = quick.setBrightness(11);
    quick.setBrightness(42);
    const last = quick.setBrightness(67);
    assert.equal(quick.brightness.value.level, 67, "the asked level shows while the device has not reported it");
    seen.length = 0;
    await Promise.all([first, last]);
    await until(() => device.now("brightness")?.level === 67 && quick.brightness.value.level === 67);
    stop.dispose();
    assert.ok(!seen.includes(11) && !seen.includes(42), "a stale reading or skipped level never shows");
    const volume = quick.setVolume(13);
    quick.setVolume(88);
    assert.equal(quick.volume.value.level, 88);
    await volume;
    await until(() => device.now("volume")?.level === 88 && quick.volume.value.level === 88);
  });

  it("closes on Escape", async () => {
    quick.open();
    await opened().settle();
    press("Escape");
    await until(() => !quick.shown.value);
  });

  it("closes on a tap outside its controls", async () => {
    quick.open();
    await opened().settle();
    const body = document.querySelector("carlos-quick .qs-body");
    assert.ok(body instanceof HTMLElement);
    body.click();
    await until(() => !quick.shown.value);
  });

  it("opens the desktop Start", async () => {
    quick.close();
    system.width.value = 1440;
    await opened().settle();
    desktop.open();
    await opened().settle();
    const start = document.querySelector("carlos-desktop-start");
    assert.equal(desktop.shown.value, true);
    assert.ok(start instanceof HTMLElement);
    assert.equal(start.hidden, false);
  });

  it("closes the desktop Start on Escape", async () => {
    desktop.open();
    await opened().settle();
    press("Escape");
    await until(() => !desktop.shown.value);
  });

  it("closes the desktop Start on a click outside it", async () => {
    desktop.open();
    await opened().settle();
    await wait(20);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, cancelable: true }));
    await until(() => !desktop.shown.value);
  });

  it("opens and filters the desktop Start when the search is typed into", async () => {
    desktop.close();
    desktop.setFilter("");
    await opened().settle();
    const input = document.querySelector("carlos-taskbar .search input");
    assert.ok(input instanceof HTMLInputElement);
    input.value = "Files";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await until(() => desktop.shown.value && desktop.filter.value === "Files");
    await until(() => [...document.querySelectorAll("carlos-desktop-start .list lc-list-row")].some((row) => row.getAttribute("label") === "Files"));
    desktop.setFilter("");
    desktop.close();
    await opened().settle();
  });

  it("toggles the desktop Start on Meta pressed alone, and not on Meta with another key", async () => {
    desktop.close();
    await opened().settle();
    /** @param {string} type @param {string} key */
    const send = (type, key) => document.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
    send("keydown", "Meta");
    send("keyup", "Meta");
    await until(() => desktop.shown.value);
    send("keydown", "Meta");
    send("keydown", "l");
    send("keyup", "l");
    send("keyup", "Meta");
    await wait(20);
    assert.equal(desktop.shown.value, true);
    send("keydown", "Meta");
    send("keyup", "Meta");
    await until(() => !desktop.shown.value);
  });

  it("keeps the desktop Start open on an arrow key", async () => {
    desktop.open();
    await opened().settle();
    press("ArrowDown");
    await wait(20);
    assert.equal(desktop.shown.value, true);
    desktop.close();
    system.width.value = 390;
    await opened().settle();
  });

  it("opens the list behind Wi-Fi when its tile is held, and does not toggle it", async () => {
    quick.open();
    await opened().settle();
    const tile = document.querySelector('carlos-quick carlos-quick-toggle[icon="os-wifi"]');
    assert.ok(tile instanceof HTMLElement, "the Wi-Fi tile is there");
    const button = tile.querySelector("button");
    assert.ok(button instanceof HTMLElement);
    /** @type {string[]} */
    const asked = [];
    const toggles = tile.closest("carlos-quick-toggles");
    assert.ok(toggles !== null);
    toggles.addEventListener("carlos-quick-toggles", (event) => {
      if (event instanceof CustomEvent) asked.push(/** @type {{ type: string }} */ (event.detail).type);
    });
    point(button, "pointerdown");
    await new Promise((resolve) => setTimeout(resolve, 650));
    point(button, "pointerup");
    button.click();
    await opened().settle();
    assert.deepEqual(asked, ["wifi-list"], "a hold asks for the list, and its click toggles nothing");
    quick.close();
  });
});
