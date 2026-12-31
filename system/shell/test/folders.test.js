import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { appMatchRank, rankEntries, searchAction, searchEntries } from "../src/lib/folders.js";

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


describe("ranking apps for Enter", () => {
  const entries = [
    app("audio", "Audio", "studio"),
    app("video", "Video", "studio"),
    app("image", "Image", "studio"),
    app("github", "GitHub"),
    app("portuguese", "Português (ABNT2)"),
    { name: "Hacker News" },
  ];
  const nameOf = (/** @type {{ name: string } | undefined} */ entry) => entry?.name ?? "";

  it("ranks an exact name, then a name starting with the text, then a word starting with it", () => {
    assert.equal(appMatchRank("Video", "video"), 0);
    assert.equal(appMatchRank("Video", "VIDEO"), 0);
    assert.equal(appMatchRank("Video", "vid"), 1);
    assert.equal(appMatchRank("Image", "im"), 1);
    assert.equal(appMatchRank("Hacker News", "news"), 2);
    assert.equal(appMatchRank("GitHub", "hub"), null);
    assert.equal(appMatchRank("GitHub", "git hub"), null);
    assert.equal(appMatchRank("Video", "ideo"), null);
    assert.deepEqual(rankEntries(entries, recordOf, "vid").map(nameOf), ["Video"]);
    assert.deepEqual(rankEntries(entries, recordOf, "im").map(nameOf), ["Image"]);
  });

  it("puts the better rank first and keeps the list's order on ties", () => {
    const ties = [{ name: "Plan B" }, { name: "Plan A" }, { name: "Planet" }, { name: "My Plan" }, { name: "Plan" }];
    assert.deepEqual(rankEntries(ties, recordOf, "plan").map(nameOf), ["Plan", "Plan B", "Plan A", "Planet", "My Plan"]);
  });

  it("ignores accents and case", () => {
    assert.equal(appMatchRank("Português (ABNT2)", "portugues"), 1);
    assert.equal(appMatchRank("Português (ABNT2)", "PORTUGUÊS"), 1);
    assert.equal(appMatchRank("Português (ABNT2)", "abnt"), 2);
    const accented = searchAction(entries, recordOf, "portugues");
    assert.equal(accented?.kind, "app");
    assert.equal(accented?.kind === "app" ? accented.entry.name : "", "Português (ABNT2)");
  });

  it("chooses the best app, the exact folder, an address first, or the web", () => {
    assert.deepEqual(searchAction(entries, recordOf, "video"), { kind: "app", entry: entries[1] });
    assert.deepEqual(searchAction(entries, recordOf, "vid"), { kind: "app", entry: entries[1] });
    assert.deepEqual(searchAction(entries, recordOf, "im"), { kind: "app", entry: entries[2] });
    assert.deepEqual(searchAction(entries, recordOf, "studio"), { kind: "folder", id: "studio" });
    assert.deepEqual(searchAction(entries, recordOf, "stu"), { kind: "web", text: "stu" });
    assert.deepEqual(searchAction(entries, recordOf, "git hub"), { kind: "web", text: "git hub" });
    assert.deepEqual(searchAction(entries, recordOf, "ideo"), { kind: "web", text: "ideo" });
    assert.deepEqual(searchAction(entries, recordOf, "a"), { kind: "web", text: "a" });
    assert.deepEqual(searchAction([{ name: "X" }], recordOf, "x"), { kind: "app", entry: { name: "X" } });
    const withSite = [...entries, app("site", "Github.com")];
    assert.deepEqual(searchAction(withSite, recordOf, "github.com"), { kind: "address", text: "github.com" });
  });
});
