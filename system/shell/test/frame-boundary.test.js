import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

/**
 * @param {string} dir
 * @returns {string[]}
 */
const filesIn = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? filesIn(path) : [path];
});

/** @param {string} path @returns {string} */
const relativeOf = (path) => relative(src, path).split(sep).join("/");

/** @param {string} path @returns {boolean} */
const isFrameAdapter = (path) => /^attach\/frame[^/]*\.js$/.test(path);

/** @type {Set<string>} */
const CONTROLLED_TAG_VIEWS = new Set(["views/carlos-frame.js"]);

// `loadstart` is left out: it is also the DOM's own event for media and requests.
const ENGINE_API = /\b(?:addContentScripts|removeContentScripts|executeScript|createWebRequestInterceptor|clearData|setZoom|loadstop|loadabort|loadcommit|consolemessage|newwindow|permissionrequest)\b/;

describe("the page's frame boundary", () => {
  const files = filesIn(src).map((path) => ({ path: relativeOf(path), text: readFileSync(path, "utf8") }));

  it("keeps the engine API and its events inside attach/frame*.js", () => {
    /** @type {string[]} */
    const offenders = [];
    for (const file of files) {
      if (isFrameAdapter(file.path)) continue;
      const match = ENGINE_API.exec(file.text);
      if (match !== null) offenders.push(file.path + ": " + match[0]);
    }
    assert.deepEqual(offenders, []);
  });

  it("keeps the controlledframe tag in the adapter and carlos-frame view", () => {
    /** @type {string[]} */
    const offenders = [];
    for (const file of files) {
      if (isFrameAdapter(file.path) || CONTROLLED_TAG_VIEWS.has(file.path)) continue;
      if (file.text.includes("controlledframe")) offenders.push(file.path);
    }
    assert.deepEqual(offenders, []);
  });
});
