/**
 * @file Music in a wide window: the album playing, recently added and the player at the foot, and
 * the phone's collection still at Compact.
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import music from "../src/controllers/music.js";
import album from "../src/models/album.js";
import track from "../src/models/track.js";

/** @param {number} width */
const setWidth = (width) => Object.defineProperty(globalThis, "innerWidth", { configurable: true, value: width });
const restoreWidth = () => Reflect.deleteProperty(globalThis, "innerWidth");

const now = {
  trackId: "t1",
  albumId: "a1",
  title: "Wide song",
  artist: "The Wide Band",
  album: "Wide album",
  year: 2026,
  cover: "",
  playing: false,
  position: 30,
  duration: 200,
  at: Date.now(),
  shuffle: false,
  repeat: false,
  index: 0,
  queue: ["t1"],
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

/** @returns {Promise<void>} */
const seed = async () => {
  const albumRow = await album.add({ name: "Wide album", artist: "The Wide Band", year: 2026, system: false });
  await track.add({ album: albumRow.id, title: "Wide song", artist: "The Wide Band", track: 1, duration: 200 });
  await Promise.all([music.albumRows.refresh(), music.trackRows.refresh()]);
  music.now.value = now;
};

describe("Music in a wide window", () => {
  afterEach(() => {
    restoreWidth();
    music.now.value = null;
  });

  it("shows the album playing at the top and the player at the foot", async () => {
    setWidth(1000);
    const page = await openPage(manifest, { path: "/" });
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "expanded");
      await seed();
      await page.find(".music-hero");
      await page.find(".music-player");
      await page.find(".music-grid");
      assert.equal(document.querySelector(".music-mini"), null);
    } finally {
      await page.stop();
    }
  });

  it("keeps the phone's mini player at Compact", async () => {
    setWidth(360);
    const page = await openPage(manifest, { path: "/" });
    try {
      globalThis.dispatchEvent(new Event("resize"));
      await until(() => document.documentElement.dataset.size === "compact");
      await seed();
      await page.find(".music-mini");
      assert.equal(document.querySelector(".music-hero"), null);
      assert.equal(document.querySelector(".music-player"), null);
      await page.find(".music-grid");
    } finally {
      await page.stop();
    }
  });
});
