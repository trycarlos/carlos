import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { albumIdFromParam, albumRoute, batchIds, MAX_COVER_BATCH, shownPosition, timeText, tracksOf, yearText } from "../src/lib/music.js";

/** @typedef {import("../src/models/track.js").TrackRow} TrackRow */

/** @param {string} id @param {string} album @param {number} track @param {string} [title] @param {number} [duration] @returns {TrackRow} */
const track = (id, album, track, title = id, duration = 200) => ({ id, album, title, artist: "Elis & Tom", track, duration });

/** @param {Partial<import("../src/lib/music.js").MediaNow>} patch @returns {import("../src/lib/music.js").MediaNow} */
const now = (patch) => ({
  trackId: "t1",
  albumId: "a1",
  title: "Águas de Março",
  artist: "Elis & Tom",
  album: "Águas de Março",
  year: 1974,
  cover: "",
  playing: false,
  position: 30,
  duration: 200,
  at: 1_000_000,
  shuffle: false,
  repeat: false,
  index: 0,
  queue: ["t1"],
  ...patch,
});

describe("a track's time", () => {
  it("writes a length in seconds as m:ss", () => {
    assert.equal(timeText(0), "0:00");
    assert.equal(timeText(5), "0:05");
    assert.equal(timeText(65), "1:05");
    assert.equal(timeText(3599), "59:59");
    assert.equal(timeText(3600), "60:00");
  });

  it("reads a missing, infinite or negative length as 0:00", () => {
    assert.equal(timeText(-1), "0:00");
    assert.equal(timeText(Number.NaN), "0:00");
    assert.equal(timeText(Number.POSITIVE_INFINITY), "0:00");
    assert.equal(timeText(undefined), "0:00");
  });

  it("writes an album's year, or nothing when it has none", () => {
    assert.equal(yearText(1974), "1974");
    assert.equal(yearText(0), "");
    assert.equal(yearText(-1), "");
    assert.equal(yearText(undefined), "");
  });
});

describe("an album's track order", () => {
  it("keeps only the album's tracks, numbered first and then by title", () => {
    const rows = [track("b", "a1", 2, "B"), track("a", "a1", 1, "A"), track("x", "a2", 1, "Other"), track("z", "a1", 0, "Z")];
    assert.deepEqual(tracksOf(rows, "a1").map((entry) => entry.id), ["a", "b", "z"]);
  });

  it("orders two unnumbered tracks by title", () => {
    const rows = [track("b", "a1", 0, "Beta"), track("a", "a1", 0, "Alpha")];
    assert.deepEqual(tracksOf(rows, "a1").map((entry) => entry.id), ["a", "b"]);
  });

  it("has nothing for an album with no tracks", () => {
    assert.deepEqual(tracksOf([track("a", "a2", 1)], "a1"), []);
  });
});

describe("the shown position", () => {
  it("is 0 with nothing loaded", () => {
    assert.equal(shownPosition(null, 1_000_000), 0);
  });

  it("stands still while paused, whatever the clock says", () => {
    assert.equal(shownPosition(now({ playing: false, position: 30, at: 1_000_000 }), 2_000_000), 30);
  });

  it("advances by the app's clock while playing", () => {
    assert.equal(shownPosition(now({ playing: true, position: 30, at: 1_000_000 }), 1_005_000), 35);
  });

  it("stops at the track's length", () => {
    assert.equal(shownPosition(now({ playing: true, position: 195, at: 1_000_000, duration: 200 }), 1_020_000), 200);
  });
});

describe("the route of an album", () => {
  it("encodes the id and decodes it again", () => {
    assert.equal(albumRoute("a b & c"), "/album/a%20b%20%26%20c");
    assert.equal(albumIdFromParam("a%20b%20%26%20c"), "a b & c");
    assert.equal(albumIdFromParam("a%ZZ"), "a%ZZ");
  });
});

describe("cover batches", () => {
  it("keeps every call at the API's limit of 60 album ids", () => {
    assert.equal(MAX_COVER_BATCH, 60);
    const ids = Array.from({ length: 130 }, (_, index) => "album-" + String(index));
    const batches = batchIds(ids);
    assert.deepEqual(batches.map((batch) => batch.length), [60, 60, 10]);
    assert.deepEqual(batches.flat(), ids);
  });

  it("never widens past 60 even when asked to, and keeps an empty list empty", () => {
    const ids = Array.from({ length: 70 }, (_, index) => String(index));
    assert.deepEqual(batchIds(ids, 100).map((batch) => batch.length), [60, 10]);
    assert.deepEqual(batchIds([]), []);
  });
});
