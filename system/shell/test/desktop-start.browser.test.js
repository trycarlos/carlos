import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import desktop from "../src/controllers/desktop.js";
import lock from "../src/controllers/lock.js";
import navigation from "../src/controllers/navigation.js";
import start from "../src/controllers/start.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 5000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @returns {HTMLInputElement} */
const searchInput = () => {
  const input = document.querySelector("#taskbar input[data-search]");
  if (!(input instanceof HTMLInputElement)) throw new Error("no taskbar search");
  return input;
};

/** @returns {HTMLElement[]} */
const rows = () => [...document.querySelectorAll("carlos-desktop-start .list lc-list-row")].filter((row) => row instanceof HTMLElement);
const labels = () => rows().map((row) => row.getAttribute("label") ?? "");
/** @param {string} label @returns {HTMLElement | null} */
const rowOf = (label) => rows().find((row) => row.getAttribute("label") === label) ?? null;
/** @param {string} label */
const clickRow = (label) => {
  const row = rowOf(label);
  assert.ok(row !== null, "row " + label);
  const button = row.querySelector("[part~=lc-list-row-row]");
  assert.ok(button instanceof HTMLElement, "button for " + label);
  button.click();
};

/** @param {string} value */
const type = async (value) => {
  const input = searchInput();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await opened().settle();
};

describe("desktop Start's folders and search, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.setModeChoice("desktop");
    system.width.value = 1440;
    lock.unlock();
    await opened().settle();
    await until(() => apps.byId("video") !== null && apps.byId("image") !== null && apps.byId("files") !== null);
  });

  after(async () => {
    windows.close("app:video");
    windows.close("app:files");
    await page?.stop();
    page = null;
  });

  beforeEach(async () => {
    desktop.close();
    desktop.setFilter("");
    windows.close("app:video");
    windows.close("app:files");
    await opened().settle();
  });

  it("shows Studio with its folder mark, opens its page and opens Video from it", async () => {
    desktop.open();
    await opened().settle();
    await until(() => rowOf("Studio") !== null);
    const folder = rowOf("Studio");
    assert.ok(folder !== null);
    assert.equal(folder.classList.contains("folder"), true);
    assert.equal(folder.querySelectorAll(".fold-mark i").length, 4);
    clickRow("Studio");
    await until(() => start.folder.value === "studio" && document.querySelector("carlos-desktop-start .folder-page") !== null);
    await opened().settle();
    const title = document.querySelector("carlos-desktop-start .folder-title");
    assert.equal(title?.textContent, "Studio");
    const caption = document.querySelector("carlos-desktop-start .folder-caption");
    assert.ok((caption?.textContent ?? "").includes("creator apps"));
    assert.ok(labels().includes("Video"));
    assert.ok(labels().includes("Image"));
    clickRow("Video");
    await until(() => windows.front.value === "app:video");
    assert.equal(desktop.shown.value, false);
    assert.equal(start.folder.value, "");
  });

  it("finds each app by name with a filter, and lists a folder's apps by its name", async () => {
    desktop.open();
    await opened().settle();
    await type("video");
    await until(() => rowOf("Video") !== null);
    assert.equal(rowOf("Studio"), null, "no folder row in a filtered list");
    assert.ok(labels().includes("Video"));

    await type("studio");
    await until(() => rowOf("Video") !== null && rowOf("Image") !== null);
    for (const name of ["Audio", "Carousel", "Coach", "Deals", "Image", "Posts", "Video"]) assert.ok(labels().includes(name), name + " in Studio");
    assert.equal(rowOf("Studio"), null, "the folder is opened into its apps");
    assert.equal(rows().some((row) => row.classList.contains("folder")), false);
  });

  it("goes back to the list on Back and Escape first, and closing Start resets the folder", async () => {
    desktop.open();
    await opened().settle();
    clickRow("Studio");
    await until(() => start.folder.value === "studio");
    assert.equal(navigation.back(), true);
    await until(() => start.folder.value === "" && desktop.shown.value);
    assert.ok(rowOf("Studio") !== null, "the list is back");

    clickRow("Studio");
    await until(() => start.folder.value === "studio");
    const input = searchInput();
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await until(() => start.folder.value === "" && desktop.shown.value);
    assert.ok(rowOf("Studio") !== null);

    clickRow("Studio");
    await until(() => start.folder.value === "studio");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await until(() => start.folder.value === "" && desktop.shown.value);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await until(() => !desktop.shown.value);
    assert.equal(start.folder.value, "");

    desktop.open();
    await opened().settle();
    clickRow("Studio");
    await until(() => start.folder.value === "studio");
    desktop.close();
    assert.equal(start.folder.value, "");
    desktop.open();
    await opened().settle();
    assert.ok(rowOf("Studio") !== null, "reopening shows the list again");
    assert.equal(document.querySelector("carlos-desktop-start .folder-page"), null);
  });
});
