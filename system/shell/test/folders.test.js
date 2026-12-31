import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { searchEntries } from "../src/lib/folders.js";

/** @param {string} id @param {string} name @param {string} [folder] */
const app = (id, name, folder) => ({ name, installed: { id, name, ...(folder === undefined ? {} : { folder }) } });
const recordOf = (/** @type {{ name: string, installed?: { name: string, folder?: string } }} */ entry) =>
  entry.installed === undefined ? { name: entry.name } : { name: entry.installed.name, folder: entry.installed.folder };

describe("searching apps with folders", () => {
  const entries = [
    app("audio", "Audio", "studio"),
    { name: "Browser" },
    app("coach", "Coach", "studio"),
    app("files", "Files"),
    app("image", "Image", "studio"),
    app("video", "Video", "studio"),
  ];

  it("matches each app by its own name, one by one", () => {
    assert.deepEqual(searchEntries(entries, recordOf, "vid").map((entry) => entry.name), ["Video"]);
    assert.deepEqual(searchEntries(entries, recordOf, "FILE").map((entry) => entry.name), ["Files"]);
    assert.deepEqual(searchEntries(entries, recordOf, "").map((entry) => entry.name), ["Audio", "Browser", "Coach", "Files", "Image", "Video"]);
    assert.deepEqual(searchEntries(entries, recordOf, "nothing"), []);
  });

  it("matches every app of a folder by the folder's name", () => {
    assert.deepEqual(searchEntries(entries, recordOf, "studio").map((entry) => entry.name), ["Audio", "Coach", "Image", "Video"]);
    assert.deepEqual(searchEntries(entries, recordOf, "STU").map((entry) => entry.name), ["Audio", "Coach", "Image", "Video"]);
  });
});
