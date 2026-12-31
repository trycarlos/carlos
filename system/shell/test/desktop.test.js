import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clockParts, dateParts, dragPlace, filterEntries, groupByLetter, isPageScreenQuery, isPageScreenStart, marqueeRect, pageScreenCommand, resizeRect, resizeSize, tabLabel, touching } from "../src/lib/desktop.js";

describe("desktop", () => {
  it("writes the taskbar's clock", () => {
    const parts = clockParts(new Date(2026, 11, 1, 9, 5));
    assert.equal(parts.time, "09:05");
    assert.match(parts.date, /1/);
    assert.doesNotMatch(parts.date, /2026|,/);
  });

  it("writes the date tile", () => {
    const parts = dateParts(new Date(2026, 11, 1, 9, 5));
    assert.deepEqual(parts, { day: "1", weekday: "Tuesday", month: "December" });
  });

  it("keeps a dragged window inside the area", () => {
    const area = { width: 1000, height: 800 };
    assert.deepEqual(dragPlace({ x: 100, y: 100 }, 50, -20, area), { x: 150, y: 80 });
    assert.deepEqual(dragPlace({ x: 100, y: 100 }, -300, -300, area), { x: 0, y: 0 });
    assert.deepEqual(dragPlace({ x: 900, y: 700 }, 500, 500, area), { x: 910, y: 760 });
  });

  it("resizes from an edge or the corner, never past its minimum or the area", () => {
    const area = { width: 1000, height: 800 };
    const origin = { x: 100, y: 100 };
    const start = { width: 800, height: 600 };
    assert.deepEqual(resizeSize(start, -500, 0, "r", area, origin), { width: 420, height: 600 });
    assert.deepEqual(resizeSize(start, 500, 0, "r", area, origin), { width: 900, height: 600 });
    assert.deepEqual(resizeSize(start, 0, -500, "b", area, origin), { width: 800, height: 260 });
    assert.deepEqual(resizeSize(start, 0, 500, "b", area, origin), { width: 800, height: 700 });
    assert.deepEqual(resizeSize(start, -500, -500, "br", area, origin), { width: 420, height: 260 });
  });

  it("resizes from the left and the top, moving the origin and keeping the minimum", () => {
    const area = { width: 1000, height: 800 };
    const start = { x: 200, y: 150, width: 600, height: 500 };
    assert.deepEqual(resizeRect(start, -100, 0, "l", area), { x: 100, y: 150, width: 700, height: 500 });
    assert.deepEqual(resizeRect(start, 500, 0, "l", area), { x: 380, y: 150, width: 420, height: 500 });
    assert.deepEqual(resizeRect(start, -500, 0, "l", area), { x: 0, y: 150, width: 800, height: 500 });
    assert.deepEqual(resizeRect(start, 0, -100, "t", area), { x: 200, y: 50, width: 600, height: 600 });
    assert.deepEqual(resizeRect(start, 0, 500, "t", area), { x: 200, y: 390, width: 600, height: 260 });
    assert.deepEqual(resizeRect(start, 0, -500, "t", area), { x: 200, y: 0, width: 600, height: 650 });
  });

  it("resizes from the right and bottom and every corner, keeping the minimum and the area", () => {
    const area = { width: 1000, height: 800 };
    const start = { x: 100, y: 100, width: 600, height: 400 };
    assert.deepEqual(resizeRect(start, -500, 0, "r", area), { x: 100, y: 100, width: 420, height: 400 });
    assert.deepEqual(resizeRect(start, 500, 0, "r", area), { x: 100, y: 100, width: 900, height: 400 });
    assert.deepEqual(resizeRect(start, 0, -500, "b", area), { x: 100, y: 100, width: 600, height: 260 });
    assert.deepEqual(resizeRect(start, 0, 500, "b", area), { x: 100, y: 100, width: 600, height: 700 });
    assert.deepEqual(resizeRect(start, -100, -100, "tl", area), { x: 0, y: 0, width: 700, height: 500 });
    assert.deepEqual(resizeRect(start, 100, 100, "br", area), { x: 100, y: 100, width: 700, height: 500 });
    assert.deepEqual(resizeRect(start, -100, 100, "bl", area), { x: 0, y: 100, width: 700, height: 500 });
    assert.deepEqual(resizeRect(start, 100, -100, "tr", area), { x: 100, y: 0, width: 700, height: 500 });
  });

  it("filters All apps by name, ignoring case and whitespace", () => {
    const entries = [{ name: "Files" }, { name: "Settings" }, { name: "Browser" }];
    assert.deepEqual(filterEntries(entries, " fi ").map((entry) => entry.name), ["Files"]);
    assert.deepEqual(filterEntries(entries, "BROW").map((entry) => entry.name), ["Browser"]);
    assert.equal(filterEntries(entries, ""), entries);
  });

  it("groups All apps under their initial", () => {
    const entries = [{ name: "Files" }, { name: "Firefox" }, { name: "Settings" }];
    assert.deepEqual(groupByLetter(entries).map((group) => [group.letter, group.entries.map((entry) => entry.name)]), [
      ["F", ["Files", "Firefox"]],
      ["S", ["Settings"]],
    ]);
  });

  it("recognises the taskbar search's full screen command in both languages", () => {
    for (const text of ["full screen", "Full Screen", "fullscreen", " tela cheia "]) assert.equal(isPageScreenQuery(text), true, text);
    for (const text of ["full", "screen", "tela", "full screen saver", ""]) assert.equal(isPageScreenQuery(text), false, text);
  });

  it("shows the Full screen row from three letters, and runs it only on the whole phrase", () => {
    for (const text of ["ful", "full", "full scr", "full screen", "fullscreen", "tela", "tela cheia"]) assert.equal(isPageScreenStart(text), true, text);
    for (const text of ["fu", "full screen saver", "fullscreenx", ""]) assert.equal(isPageScreenStart(text), false, text);
    assert.deepEqual(pageScreenCommand("ful"), { show: true, run: false });
    assert.deepEqual(pageScreenCommand("full"), { show: true, run: false });
    assert.deepEqual(pageScreenCommand("full scr"), { show: true, run: false });
    assert.deepEqual(pageScreenCommand("tela"), { show: true, run: false });
    assert.deepEqual(pageScreenCommand("full screen"), { show: true, run: true });
    assert.deepEqual(pageScreenCommand("fullscreen"), { show: true, run: true });
    assert.deepEqual(pageScreenCommand("tela cheia"), { show: true, run: true });
    assert.equal(isPageScreenQuery("full"), false);
    assert.equal(isPageScreenQuery("full scr"), false);
  });

  it("says the browser's tab count", () => {
    assert.equal(tabLabel(0), "0 tabs");
    assert.equal(tabLabel(1), "1 tab");
    assert.equal(tabLabel(3), "3 tabs");
  });
});

it("a marquee spans from the press to the pointer, either way, and selects what it touches", () => {
  assert.deepEqual(marqueeRect({ x: 100, y: 80 }, { x: 40, y: 200 }), { x: 40, y: 80, width: 60, height: 120 });
  const icon = { x: 18, y: 18, width: 86, height: 80 };
  assert.equal(touching({ x: 90, y: 90, width: 50, height: 50 }, icon), true);
  assert.equal(touching({ x: 110, y: 0, width: 50, height: 50 }, icon), false);
});
