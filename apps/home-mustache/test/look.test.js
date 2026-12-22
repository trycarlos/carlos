import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { BLOCK, appBlocks, blocksOf, contrast, greeting, lineApp, lineWord } from "../src/lib/look.js";
import { dateText } from "../src/lib/words.js";

const record = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8"));

describe("the face's words", () => {
  it("greets by the hour, to the first name", () => {
    const afternoon = new Date(2026, 11, 2, 14, 32);
    assert.equal(greeting(afternoon, "Alan Meira"), "Good afternoon, Alan");
    assert.equal(greeting(new Date(2026, 11, 2, 8, 0), ""), "Good morning");
    assert.equal(greeting(new Date(2026, 11, 2, 21, 0), "Ana"), "Good evening, Ana");
  });

  it("greets in Portuguese", () => {
    assert.equal(greeting(new Date(2026, 11, 2, 14, 32), "Alan Meira", "pt"), "Boa tarde, Alan");
    assert.equal(greeting(new Date(2026, 11, 2, 8, 0), "", "pt"), "Bom dia");
    assert.equal(greeting(new Date(2026, 11, 2, 21, 0), "Ana", "pt"), "Boa noite, Ana");
  });

  it("writes the date through Intl in the person's language", () => {
    const date = new Date(2026, 11, 2, 20, 2);
    assert.equal(dateText(date, "en"), "Wednesday, 2 December");
    assert.equal(dateText(date, "pt"), "quarta-feira, 2 de dezembro");
  });
});

describe("the apps in blocks", () => {
  it("keeps the person's own block first and cuts the rest in blocks of ten", () => {
    const pinned = Array.from({ length: 4 }, (_, i) => "p" + String(i));
    const others = Array.from({ length: 13 }, (_, i) => "o" + String(i));
    const blocks = blocksOf(pinned, others, BLOCK);
    assert.deepEqual(blocks.map((block) => block.length), [4, 10, 3]);
    assert.deepEqual(blocks[0], pinned);
    assert.equal(blocks[1]?.[0], "o0");
  });

  it("runs the apps on from the pinned ones, leaving no hole where they end", () => {
    const pinned = Array.from({ length: 9 }, (_, i) => "p" + String(i));
    const others = Array.from({ length: 5 }, (_, i) => "o" + String(i));
    const blocks = appBlocks(pinned, others, BLOCK);
    assert.deepEqual(blocks.map((block) => block.length), [10, 4]);
    assert.deepEqual(blocks[0], [...pinned, "o0"]);
    assert.deepEqual(appBlocks([], [], BLOCK), []);
  });

  it("moves a first block too long for one into the next, and has none for nothing", () => {
    assert.deepEqual(blocksOf([1, 2, 3], [4], 2), [[1, 2], [3, 4]]);
    assert.deepEqual(blocksOf([], [], 10), []);
  });
});

describe("the lines as doors", () => {
  it("open their app, and the weather opens none", () => {
    assert.equal(lineApp("messages"), "messages");
    assert.equal(lineApp("next"), "tasks");
    assert.equal(lineApp("playing"), "music");
    assert.equal(lineApp("weather"), "");
  });

  it("become words with their line as the caption", () => {
    assert.deepEqual(lineWord({ kind: "next", label: "Next", text: "Book the flat", detail: "14:00" }), { word: "Today", caption: "Book the flat · 14:00", app: "tasks" });
    assert.deepEqual(lineWord({ kind: "next", label: "Next", text: "Book the flat", detail: "14:00" }, "pt"), { word: "Hoje", caption: "Book the flat · 14:00", app: "tasks" });
  });
});

describe("the record", () => {
  it("is a home that suggests Cobalt and brings no colours of its own", () => {
    assert.equal(record.kind, "home");
    assert.equal(record.api, 10);
    assert.equal(record.home.theme, "cobalt");
    assert.equal(record.home.themes, undefined);
    assert.ok(contrast("#f3ead8", "#2457c5") >= 4.5);
  });

  it("offers its layouts and its marks, each with a known default", () => {
    const options = Object.fromEntries(record.home.options.map((/** @type {{ id: string, choices: { id: string }[], default: string }} */ option) => [option.id, option]));
    assert.deepEqual(options.layout.choices.map((/** @type {{ id: string }} */ c) => c.id), ["lines", "words"]);
    assert.deepEqual(options.marks.choices.map((/** @type {{ id: string }} */ c) => c.id), ["square", "glyph", "plain"]);
    assert.equal(options.layout.default, "lines");
    assert.equal(options.marks.default, "square");
  });
});
