/**
 * @file Photos in a wide window: a grid that fills the window, a viewer with its commands in a row,
 * and the phone's layout still at Compact.
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import photos from "../src/controllers/photos.js";
import photo from "../src/models/photo.js";

/** @param {number} width */
const setWidth = (width) => Object.defineProperty(globalThis, "innerWidth", { configurable: true, value: width });
const restoreWidth = () => Reflect.deleteProperty(globalThis, "innerWidth");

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

describe("Photos in a wide window", () => {
  afterEach(() => restoreWidth());

  it("fills the wide window with the grid and puts the viewer's commands in a row", async () => {
    setWidth(1000);
    const page = await openPage(manifest, { path: "/" });
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "expanded");
      await photo.add({ name: "wide.jpg", takenAt: Date.now(), width: 4000, height: 3000, camera: "", bytes: 1000 });
      await photos.rows.refresh();
      await page.find(".photos-grid");

      await page.navigate("/photo/wide.jpg");
      await page.find(".photos-viewer");
      const bar = await page.find("carlos-command-bar");
      assert.equal(bar.getAttribute("variant"), "bar");

      globalThis.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await until(() => document.querySelector(".photos-viewer") === null);
    } finally {
      await page.stop();
    }
  });

  it("keeps the phone's grid and viewer at Compact", async () => {
    setWidth(360);
    const page = await openPage(manifest, { path: "/" });
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "compact");
      await photo.add({ name: "compact.jpg", takenAt: Date.now(), width: 4000, height: 3000, camera: "", bytes: 1000 });
      await photos.rows.refresh();
      await page.find(".photos-grid");
      assert.equal(document.querySelector(".photos-viewer"), null);
    } finally {
      await page.stop();
    }
  });
});
