import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadBundle, prerenderBoards, preparePage } from "./prerender.mjs";

const { chromium } = await import(new URL("../../../light/node_modules/playwright/index.mjs", import.meta.url).href);

const fixture = fileURLToPath(new URL("./test-fixtures/tags.dc.html", import.meta.url));

const tempBoard = () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-prerender-test-"));
  const file = join(dir, "tags.dc.html");
  cpSync(fixture, file);
  return { dir, file };
};

const viewport = { width: 360, height: 320 };

const loadImageDiff = async (page, first, second) => {
  const url = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;
  return page.evaluate(async ([a, b]) => {
    const load = (src) => new Promise((done, fail) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = fail;
      image.src = src;
    });
    const [one, two] = await Promise.all([load(a), load(b)]);
    const width = one.naturalWidth;
    const height = one.naturalHeight;
    const canvas = (image) => {
      const element = document.createElement("canvas");
      element.width = width;
      element.height = height;
      const context = element.getContext("2d");
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, width, height).data;
    };
    const left = canvas(one);
    const right = canvas(two);
    let differing = 0;
    for (let i = 0; i < left.length; i += 4) {
      if (Math.abs(left[i] - right[i]) > 2 || Math.abs(left[i + 1] - right[i + 1]) > 2 || Math.abs(left[i + 2] - right[i + 2]) > 2 || Math.abs(left[i + 3] - right[i + 3]) > 2) differing++;
    }
    return differing;
  }, [url(first), url(second)]);
};

test("a tagged board is prerendered to static HTML", async () => {
  const { dir, file } = tempBoard();
  const written = await prerenderBoards(dir, { theme: "night" });
  assert.deepEqual(written, ["tags.dc.html"]);
  const html = readFileSync(file, "utf8");
  assert.doesNotMatch(html, /<script\b/i);
  assert.match(html, /carlos-tile-name/);
  assert.match(html, /part="lc-list-row-label"/);
  assert.match(html, /label="Files"/);
  assert.match(html, /<svg\b/i);
  assert.match(html, /data-inline-icon/);
});

test("data-props sets an object or array prop before the tag renders", async () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-prerender-test-"));
  const file = join(dir, "Props.dc.html");
  const sections = [{ label: "Places", items: [{ id: "home", icon: "os-home", text: "Home", on: true }] }];
  writeFileSync(file, `<!doctype html>\n<html lang="en"><head><title>Props</title></head><body><carlos-nav-pane data-props='${JSON.stringify({ sections })}'></carlos-nav-pane></body></html>\n`);
  const written = await prerenderBoards(dir, { theme: "night" });
  assert.deepEqual(written, ["Props.dc.html"]);
  const html = readFileSync(file, "utf8");
  assert.doesNotMatch(html, /data-props/);
  assert.match(html, /Home/);
  assert.match(html, /class="item on"/);
});

test("a board without tags is left byte for byte unchanged", async () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-prerender-test-"));
  const file = join(dir, "Plain.dc.html");
  const html = "<!doctype html>\n<html lang=\"en\"><head><title>Plain</title></head><body><p>Nothing live.</p></body></html>\n";
  writeFileSync(file, html);
  const written = await prerenderBoards(dir, { theme: "night" });
  assert.deepEqual(written, []);
  assert.equal(readFileSync(file, "utf8"), html);
});

test("the static board screenshots like the live one", async () => {
  const { dir, file } = tempBoard();
  await prerenderBoards(dir, { theme: "night" });
  const bundle = await loadBundle();
  const browser = await chromium.launch();
  try {
    const live = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    await live.goto(pathToFileURL(fixture).href, { waitUntil: "load" });
    await live.setViewportSize(viewport);
    await preparePage(live, { theme: "night", bundle });
    const liveShot = await live.screenshot();

    const fixed = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    await fixed.goto(pathToFileURL(file).href, { waitUntil: "load" });
    const fixedShot = await fixed.screenshot();

    const differing = await loadImageDiff(fixed, liveShot, fixedShot);
    assert.ok(differing <= 4, `screenshots differ in ${differing} pixels`);
  } finally {
    await browser.close();
  }
});
