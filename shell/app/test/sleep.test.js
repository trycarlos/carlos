import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { leastRecent, sleepable } from "../src/lib/sleep.js";

/** @param {string} id @param {number} z @param {boolean} [asleep] @returns {{ id: string, z: number, asleep: boolean }} */
const win = (id, z, asleep = false) => ({ id, z, asleep });

describe("which windows may sleep", () => {
  it("keeps only installed apps' windows, not the one in front, not one already asleep", () => {
    const windows = [win("app:one", 1), win("app:two", 2), win("app:three", 3, true), win("settings", 4), win("app:four", 5)];
    assert.deepEqual(sleepable(windows, "app:four").map((entry) => entry.id), ["app:one", "app:two"]);
  });

  it("is empty when every window is in front, asleep or the shell's own", () => {
    assert.deepEqual(sleepable([win("app:one", 1, true), win("browser", 2)], "app:one"), []);
  });
});

describe("the least recently used window", () => {
  it("is the one with the lowest z", () => {
    assert.equal(leastRecent([win("app:one", 5), win("app:two", 2), win("app:three", 9)])?.id, "app:two");
  });

  it("is null when there are none", () => {
    assert.equal(leastRecent([]), null);
  });
});
