import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { batchNames, dayLabel, groupByDay, nameFromParam, photoRoute, THUMB_BATCH } from "../src/lib/photos.js";

/** @param {number} day @param {number} hour @returns {number} */
const at = (day, hour) => new Date(2026, 11, day, hour, 0, 0).getTime();

/** @param {string} name @param {number} takenAt @returns {import("../src/lib/photos.js").PhotoEntry} */
const photo = (name, takenAt) => ({ id: name, name, takenAt, width: 4000, height: 3000, camera: "", bytes: 1000 });

describe("the photos' days", () => {
  it("gathers the newest first into the days their headings name", () => {
    const rows = [photo("b.jpg", at(7, 12)), photo("a.jpg", at(7, 9)), photo("c.jpg", at(6, 18))];
    const groups = groupByDay(rows, at(7, 20));
    assert.equal(groups.length, 2);
    assert.deepEqual(groups[0].photos.map((entry) => entry.name), ["b.jpg", "a.jpg"]);
    assert.deepEqual(groups[1].photos.map((entry) => entry.name), ["c.jpg"]);
    assert.equal(groups[0].label, dayLabel(at(7, 12), at(7, 20)));
    assert.equal(groups[1].label, dayLabel(at(6, 18), at(7, 20)));
  });

  it("calls this day Today and the one before Yesterday", () => {
    assert.equal(dayLabel(at(7, 8), at(7, 20)), "Today");
    assert.equal(dayLabel(at(6, 8), at(7, 20)), "Yesterday");
    assert.notEqual(dayLabel(at(1, 8), at(7, 20)), "Today");
  });

  it("has nothing to gather when there are no photos", () => {
    assert.deepEqual(groupByDay([], at(7, 20)), []);
  });
});

describe("the route of a photo", () => {
  it("encodes the name and decodes it again", () => {
    assert.equal(photoRoute("IMG 1 & 2.jpg"), "/photo/IMG%201%20%26%202.jpg");
    assert.equal(nameFromParam("IMG%201%20%26%202.jpg"), "IMG 1 & 2.jpg");
    assert.equal(nameFromParam("IMG_1.jpg"), "IMG_1.jpg");
  });

  it("keeps a name that is not well-formed", () => {
    assert.equal(nameFromParam("a%ZZ.jpg"), "a%ZZ.jpg");
  });
});

describe("thumbnail batches", () => {
  it("keeps every call at the API's limit of 60 names", () => {
    assert.equal(THUMB_BATCH, 60);
    const names = Array.from({ length: 130 }, (_, index) => "IMG_" + String(index) + ".jpg");
    const batches = batchNames(names);
    assert.deepEqual(batches.map((batch) => batch.length), [60, 60, 10]);
    assert.ok(batches.every((batch) => batch.length <= 60));
    assert.deepEqual(batches.flat(), names);
  });

  it("never widens past 60 even when asked to", () => {
    const names = Array.from({ length: 70 }, (_, index) => String(index));
    assert.deepEqual(batchNames(names, 100).map((batch) => batch.length), [60, 10]);
  });

  it("keeps an empty list empty", () => {
    assert.deepEqual(batchNames([]), []);
  });
});
