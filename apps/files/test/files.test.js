import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dateText, folderRoute, formatBytes, gigabytes, isPictureName, joinPath, kindOf, parentOf, pathFromLocation, pathFromParam, pictureRoute, visibleEntries } from "../src/lib/files.js";

/** @typedef {{ name: string, kind: "file" | "folder", size: number, modified: number, type: string }} Entry */
/**
 * @param {Partial<Entry>} patch
 * @returns {Entry}
 */
const entry = (patch) => ({ name: "file.txt", kind: "file", size: 0, modified: 0, type: "File", ...patch });

describe("sizes and paths", () => {
  it("keeps the old units for bytes", () => {
    assert.equal(formatBytes(0), "0 B");
    assert.equal(formatBytes(1023), "1023 B");
    assert.equal(formatBytes(1024), "1.0 KiB");
    assert.equal(formatBytes(1024 * 1024), "1.0 MiB");
    assert.equal(formatBytes(1024 * 1024 * 1024), "1.00 GiB");
    assert.equal(formatBytes(-4), "0 B");
  });

  it("shows a whole gigabyte without a decimal", () => {
    assert.equal(gigabytes(2 * 1024 * 1024 * 1024), "2 GB");
    assert.equal(gigabytes(1.5 * 1024 * 1024 * 1024), "1.5 GB");
  });

  it("adds a trimmed name to a base and walks back up", () => {
    assert.equal(joinPath("", "Photos"), "Photos");
    assert.equal(joinPath("Downloads", "  x  "), "Downloads/x");
    assert.equal(joinPath("Downloads", "   "), "Downloads");
    assert.equal(parentOf(""), "");
    assert.equal(parentOf("Downloads"), "");
    assert.equal(parentOf("Downloads/a/b"), "Downloads/a");
  });

  it("names today and yesterday", () => {
    const now = new Date(2026, 4, 12, 15, 30);
    assert.equal(dateText(new Date(2026, 4, 12, 9, 5).getTime(), now), "Today, 09:05");
    assert.equal(dateText(new Date(2026, 4, 11, 23, 59).getTime(), now), "Yesterday, 23:59");
    assert.equal(dateText(new Date(2026, 3, 1, 8, 7).getTime(), now), "01/04/2026 08:07");
  });
});

describe("the route of a folder", () => {
  it("is / at the home and /folder/<encoded path> in a folder", () => {
    assert.equal(folderRoute(""), "/");
    assert.equal(folderRoute("Downloads"), "/folder/Downloads");
    assert.equal(folderRoute("Downloads/Invoices"), "/folder/Downloads%2FInvoices");
    assert.equal(folderRoute("a b & c"), "/folder/a%20b%20%26%20c");
  });

  it("decodes the path its route carries, even when the text is not well-formed", () => {
    assert.equal(pathFromParam("Downloads"), "Downloads");
    assert.equal(pathFromParam("Downloads%2FInvoices"), "Downloads/Invoices");
    assert.equal(pathFromLocation("/"), "", "the home, which carries no parameter");
    assert.equal(pathFromLocation("/folder/Downloads%2FInvoices"), "Downloads/Invoices");
    assert.equal(pathFromLocation("/something-else"), "");
    assert.equal(pathFromParam("a%20b%20%26%20c"), "a b & c");
    assert.equal(pathFromParam("a%ZZ"), "a%ZZ");
  });

  it("round-trips a path through its route", () => {
    const path = "Documents/Projects/carlOS";
    const param = folderRoute(path).slice("/folder/".length);
    assert.equal(pathFromParam(param), path);
  });
});

describe("pictures and entry kinds", () => {
  it("calls a picture by its extension", () => {
    assert.equal(isPictureName("IMG_1.JPG"), true);
    assert.equal(isPictureName("sunset.png"), true);
    assert.equal(isPictureName("photo.webp"), true);
    assert.equal(isPictureName("notes.md"), false);
    assert.equal(isPictureName("folder"), false);
  });

  it("opens a picture in Pictures through Photos' photo route", () => {
    assert.equal(pictureRoute("IMG 1 & 2.jpg"), "/photo/IMG%201%20%26%202.jpg");
  });

  it("gives each kind its icon and colour", () => {
    assert.deepEqual(kindOf(entry({ kind: "folder" })), ["folder", "#f0a30a"]);
    assert.deepEqual(kindOf(entry({ name: "a.zip" })), ["archive", "#6a00ff"]);
    assert.deepEqual(kindOf(entry({ name: "a.iso" })), ["disk", "#00aba9"]);
    assert.deepEqual(kindOf(entry({ name: "a.png" })), ["image", "#008a00"]);
    assert.deepEqual(kindOf(entry({ name: "a.mp3" })), ["music", "#d80073"]);
    assert.deepEqual(kindOf(entry({ name: "a.pdf" })), ["doc", "#a20025"]);
    assert.deepEqual(kindOf(entry({ name: "a.md" })), ["notes", "#4d5b70"]);
    assert.deepEqual(kindOf(entry({ name: "a.sh" })), ["terminal", "#4d5b70"]);
  });

  it("filters and puts folders first, by size in both directions", () => {
    const entries = [entry({ name: "b.txt" }), entry({ name: "A", kind: "folder" }), entry({ name: "a.txt" })];
    assert.deepEqual(visibleEntries(entries, "", "name", true).map((item) => item.name), ["A", "a.txt", "b.txt"]);
    assert.deepEqual(visibleEntries(entries, "a.t", "name", true).map((item) => item.name), ["a.txt"]);
    const sized = [entry({ name: "a", size: 3 }), entry({ name: "b", size: 1 }), entry({ name: "c", size: 2 })];
    assert.deepEqual(visibleEntries(sized, "", "size", true).map((item) => item.name), ["b", "c", "a"]);
    assert.deepEqual(visibleEntries(sized, "", "size", false).map((item) => item.name), ["a", "c", "b"]);
  });
});
