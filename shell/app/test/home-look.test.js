import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BLOCK, DOCK, homeApps, homeLive } from "../src/lib/home-apps.js";
import { DEFAULT_HOME, TILES, argOptionsOf, homeOf, homeOptionsOf, savedOptionsOf } from "../src/lib/home-look.js";

/** @import { App } from "../../contract.ts" */

/**
 * @param {string} id
 * @param {Partial<App>} [extra]
 * @returns {App}
 */
const record = (id, extra = {}) => ({
  id,
  kind: "shell",
  name: id.charAt(0).toUpperCase() + id.slice(1),
  description: "",
  icon: { name: "app-" + id, url: "", file: "", text: "", ink: false },
  color: "#123456",
  categories: [],
  layouts: ["phone"],
  entry: "",
  window: null,
  adapter: null,
  uses: [],
  version: "",
  lock: null,
  home: null,
  source: "shell",
  tested: [],
  ...extra,
});

const mustache = record(DEFAULT_HOME, {
  kind: "home",
  name: "Mustache",
  home: {
    theme: "cobalt",
    options: [
      { id: "layout", name: "Layout", choices: [{ id: "lines", name: "Lines" }, { id: "words", name: "Words" }], default: "lines" },
      { id: "marks", name: "Marks", choices: [{ id: "square", name: "Colours" }, { id: "glyph", name: "Glyphs" }], default: "square" },
    ],
    preview: "preview.png",
  },
});
const other = record("home-other", { kind: "home", name: "Other", home: { ...(/** @type {NonNullable<App["home"]>} */ (mustache.home)), theme: "night" } });

describe("which home a phone shows", () => {
  it("is the chosen package, else Mustache, and the tiles when chosen or when there is none", () => {
    assert.equal(homeOf([other, mustache], "home-other")?.id, "home-other");
    assert.equal(homeOf([other, mustache], "")?.id, DEFAULT_HOME);
    assert.equal(homeOf([other, mustache], "gone")?.id, DEFAULT_HOME);
    assert.equal(homeOf([other, mustache], TILES), null);
    assert.equal(homeOf([other], ""), null, "without Mustache, a phone shows the tiles");
    assert.equal(homeOf([], "home-other"), null);
  });
});

describe("a home's own settings", () => {
  it("are each the saved choice it offers, else its default, a URL's first", () => {
    assert.deepEqual(homeOptionsOf(mustache, {}), { layout: "lines", marks: "square" });
    assert.deepEqual(homeOptionsOf(mustache, { layout: "words", marks: "rainbow", other: "x" }), { layout: "words", marks: "square" });
    assert.deepEqual(homeOptionsOf(mustache, { layout: "words" }, { layout: "lines", marks: "glyph" }), { layout: "lines", marks: "glyph" });
    assert.deepEqual(homeOptionsOf(null, { layout: "words" }), {});
  });

  it("are read from their saved object, an older row's JSON and a URL's pairs, anything else is none", () => {
    assert.deepEqual(savedOptionsOf({ layout: "words", n: 3 }), { layout: "words" });
    assert.deepEqual(savedOptionsOf('{"layout":"words","n":3}'), { layout: "words" });
    assert.deepEqual(savedOptionsOf("[1]"), {});
    assert.deepEqual(savedOptionsOf("{bad"), {});
    assert.deepEqual(argOptionsOf("layout:words, marks:glyph,broken"), { layout: "words", marks: "glyph" });
    assert.deepEqual(argOptionsOf(undefined), {});
  });
});

describe("the apps a home lists", () => {
  const names = ["browser", "files", "photos", "music", "settings", "store", "tasks", "notes", "phone", "messages", "camera", "terminal"];
  const shell = names.map((id) => ({ id, record: record(id), start: false }));
  const installed = [
    { id: "hacker-news", record: record("hacker-news", { kind: "site", name: "Hacker News", icon: { name: "", url: "", file: "", text: "Y", ink: false } }), start: true },
    { id: "github", record: record("github", { kind: "site", name: "GitHub" }), start: true },
    { id: "lichess", record: record("lichess", { kind: "site", name: "Lichess" }), start: false },
  ];
  const listed = homeApps({ entries: [...shell, ...installed], live: { messages: "6 new" }, icons: "/icons/" });

  it("starts with the shell's set order and the apps on Start, at most a block", () => {
    assert.deepEqual(listed.pinned.map((app) => app.id), ["browser", "files", "photos", "music", "settings", "store", "tasks", "notes", "hacker-news", "github"]);
    assert.equal(listed.pinned.length, BLOCK);
  });

  it("lists every other app by name, the dock's too, and the dock's four in order", () => {
    assert.deepEqual(listed.others.map((app) => app.id), ["camera", "lichess", "messages", "phone", "terminal"]);
    assert.deepEqual(listed.dock.map((app) => app.id), [...DOCK]);
  });

  it("gives each its mark: the glyph as a URL the package loads, else its letters, and what it has to say", () => {
    const files = listed.pinned.find((app) => app.id === "files");
    assert.equal(files?.mark.glyph, "/icons/os-app-files.svg");
    assert.equal(files?.mark.text, "");
    const news = listed.pinned.find((app) => app.id === "hacker-news");
    assert.equal(news?.mark.glyph, "");
    assert.equal(news?.mark.text, "Y");
    assert.equal(listed.others.find((app) => app.id === "messages")?.live, "6 new");
  });

  it("gives a mark whose colour vanishes on the ground a square in a tone of it, not a bare glyph", () => {
    const ground = "#0abfbc";
    const teal = [{ id: "browser", record: record("browser", { color: ground }), start: true }];
    const [browser] = homeApps({ entries: teal, live: {}, icons: "/icons/", ground, ink: "#29221f" }).pinned;
    assert.equal(browser?.mark.on, "square");
    assert.notEqual(browser?.mark.color, ground);
    assert.equal(browser?.mark.ink, false, "a light glyph on the dark tone");
    const [bare] = homeApps({ entries: teal, live: {}, icons: "/icons/", ground }).pinned;
    assert.equal(bare?.mark.on, "ink", "with no ink given, its glyph alone as before");
  });

  it("says what is new, missed or left in a few words", () => {
    assert.deepEqual(homeLive({ hub: [{ id: "messages", count: 6 }, { id: "whatsapp", count: 0 }], missed: 1, tasksLeft: 4 }), { messages: "6 new", phone: "1 missed", tasks: "4 left" });
    assert.deepEqual(homeLive({ hub: [], missed: 0, tasksLeft: 0 }), {});
  });
});
