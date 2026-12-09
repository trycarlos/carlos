/**
 * @file Notes in a wide window: the list and the open note side by side, and the phone's one-screen
 * layout still at Compact.
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import notes from "../src/controllers/notes.js";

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

describe("Notes in a wide window", () => {
  afterEach(() => restoreWidth());

  it("shows the list beside the open note and highlights it", async () => {
    setWidth(1000);
    const page = await openPage(manifest, { path: "/" });
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "expanded");
      await page.find("app-root .list-pane");
      await page.find("app-root .detail-pane lc-empty-state");
      assert.equal(document.documentElement.dataset.size, "expanded");
      assert.equal(document.querySelector("app-root .topbar"), null);

      const id = await notes.create();
      await notes.save(id, "Wide note");
      await notes.rows.refresh();
      await page.navigate(`/note/${id}`);
      await page.find("note-editor");
      await until(() => document.querySelector("notes-list lc-list-row[selected]") !== null);
      assert.ok(document.querySelector("notes-list lc-list-row[selected]"));
      assert.equal(document.querySelector("note-editor"), document.querySelector(".detail-pane note-editor"));
    } finally {
      await page.stop();
    }
  });

  it("keeps the phone's one-screen layout at Compact", async () => {
    setWidth(360);
    const page = await openPage(manifest, { path: "/" });
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "compact");
      await page.find("app-root .topbar");
      assert.equal(document.documentElement.dataset.size, "compact");
      assert.equal(document.querySelector("app-root .list-pane"), null);
      assert.ok(document.querySelector("notes-list"));
      assert.ok(document.querySelector("app-root .topbar .bar-button"));
    } finally {
      await page.stop();
    }
  });
});
