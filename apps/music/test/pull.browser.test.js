import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import music from "../src/controllers/music.js";

/** @param {number} width */
const setWidth = (width) => Object.defineProperty(globalThis, "innerWidth", { configurable: true, value: width });
const restoreWidth = () => Reflect.deleteProperty(globalThis, "innerWidth");

/** @param {() => boolean} check @param {number} [timeout] */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/** @param {Element} target @param {string} type @param {number} y */
const touch = (target, type, y) => {
  const spot = new Touch({ identifier: 1, target, clientX: 0, clientY: y });
  const list = type === "touchend" || type === "touchcancel" ? [] : [spot];
  target.dispatchEvent(new TouchEvent(type, {
    touches: list, targetTouches: list, changedTouches: [spot],
    bubbles: true, composed: true, cancelable: true,
  }));
};

describe("Music's pull to refresh", () => {
  afterEach(() => restoreWidth());

  it("refreshes once on a pull from the top of a compact collection, and from its Refresh command", async () => {
    setWidth(390);
    const page = await openPage(manifest, { path: "/" });
    const original = music.refresh;
    let calls = 0;
    music.refresh = async () => { calls += 1; };
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "compact");
      await page.shows("No music yet");
      const scroll = await page.find(".music-scroll");
      scroll.scrollTop = 0;
      touch(scroll, "touchstart", 0);
      touch(scroll, "touchmove", 220);
      await frame();
      touch(scroll, "touchend", 220);
      await until(() => calls === 1);
      assert.equal(calls, 1, "the pull refreshed once");

      const command = await page.find('music-collection carlos-command-bar button[aria-label="Refresh"]');
      command.click();
      await until(() => calls === 2);
      assert.equal(calls, 2, "the Refresh command refreshed too");
    } finally {
      music.refresh = original;
      await page.stop();
    }
  });
});
