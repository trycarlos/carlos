import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import homeLook from "../src/controllers/home-look.js";
import lock from "../src/controllers/lock.js";
import notifications from "../src/controllers/notifications.js";
import power from "../src/controllers/power.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { TILES } from "../src/lib/home-look.js";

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
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @returns {Document | null} */
const homeDocument = () => {
  const found = document.querySelector("carlos-component-frame[component=home] iframe");
  return found instanceof HTMLIFrameElement ? found.contentDocument : null;
};

describe("a home package on Start, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    system.width.value = 390;
    await until(() => homeLook.homes.value.some((home) => home.id === "home-mustache"));
    lock.unlock();
  });

  after(async () => {
    await page?.stop();
  });

  it("shows Mustache by default, drawn in its frame with the apps carlOS lists", async () => {
    await until(() => homeDocument()?.querySelector(".mh.ready") !== null && homeDocument() !== null);
    await until(() => homeLook.shownId.value === "home-mustache");
    const doc = /** @type {Document} */ (homeDocument());
    await until(() => doc.querySelectorAll(".mh-block .mh-app").length > 0);
    const names = [...doc.querySelectorAll(".mh-block:first-child .mh-name")].map((name) => name.textContent?.trim() ?? "");
    assert.ok(names.some((name) => name.startsWith("Files")), names.join(", "));
  });

  it("lets the next block show at the edge, a swipe away", async () => {
    const doc = /** @type {Document} */ (homeDocument());
    const blocks = [...doc.querySelectorAll(".mh-block")];
    assert.ok(blocks.length >= 2, "more than one block");
    const width = doc.documentElement.clientWidth;
    const second = blocks[1].getBoundingClientRect();
    assert.ok(second.left < width && second.left > width - 60, "the next block starts at the edge (" + String(second.left) + " of " + String(width) + ")");
    const strip = /** @type {HTMLElement} */ (doc.querySelector(".mh-pages"));
    strip.scrollTo({ left: strip.scrollWidth, behavior: "instant" });
    await until(() => blocks[1].getBoundingClientRect().left < 40);
    strip.scrollTo({ left: 0, behavior: "instant" });
  });

  it("opens an app when it is tapped", async () => {
    const doc = /** @type {Document} */ (homeDocument());
    const files = [...doc.querySelectorAll(".mh-app")].find((button) => button.textContent?.trim().startsWith("Files"));
    assert.ok(files !== undefined, "Files is listed");
    /** @type {HTMLElement} */ (files).click();
    await until(() => windows.list.value.some((win) => win.id === "app:files"));
    windows.home();
  });

  it("keeps an app opened while Home still takes the last one away", async () => {
    await until(() => windows.front.value === null);
    windows.open("tasks");
    await until(() => document.querySelector('.fwin[data-app="tasks"]') !== null);
    assert.equal(windows.front.value, "tasks");
    windows.home();
    windows.open("settings");
    await until(() => windows.list.value.find((win) => win.id === "tasks")?.minimized === true);
    assert.equal(windows.front.value, "settings");
    assert.equal(windows.focused.value, "settings");
    windows.home();
    await until(() => windows.front.value === null);
    windows.close("tasks");
    windows.close("settings");
  });

  it("draws a line for a notification that waits, silent or not, which opens its app", async () => {
    const doc = /** @type {Document} */ (homeDocument());
    const line = () => /** @type {HTMLElement | undefined} */ ([...doc.querySelectorAll(".mh-live-open")].find((button) => button.textContent?.includes("Copied")));
    notifications.clear();
    windows.close("app:files");
    await notifications.setQuiet(true);
    notifications.notify({ app: "files", appName: "Files", title: "Copied", text: "3 files", record: apps.byId("files") });
    await until(() => line() !== undefined);
    assert.equal(line()?.textContent?.trim(), "Copied: 3 files");
    line()?.click();
    await until(() => windows.front.value === "app:files");
    await until(() => line() === undefined);
    await notifications.setQuiet(false);
    windows.home();
  });

  it("draws what is ready as one line with no button, which opens Today", async () => {
    const doc = /** @type {Document} */ (homeDocument());
    await until(() => windows.front.value === null);
    const line = () => /** @type {HTMLElement | undefined} */ ([...doc.querySelectorAll(".mh-live")].find((entry) => entry.previousElementSibling?.textContent === "Ready"));
    await until(() => line() !== undefined);
    assert.equal(line()?.querySelectorAll("button").length, 1);
    line()?.querySelector("button")?.click();
    await until(() => windows.front.value === "today");
    windows.home();
  });

  it("follows a setting at once, and gives way to the tiles when chosen", async () => {
    await homeLook.setOption("layout", "words");
    const doc = /** @type {Document} */ (homeDocument());
    await until(() => doc.querySelector(".mh.words") !== null);
    await homeLook.setOption("layout", "lines");
    await homeLook.setHome(TILES);
    await until(() => document.querySelector("carlos-component-frame[component=home]") === null && document.querySelector("carlos-start .start-pages") !== null);
    await homeLook.setHome("home-mustache");
    await until(() => document.querySelector("carlos-component-frame[component=home] iframe") !== null);
  });

  it("does not count a home as failed while the screen is off, and gives it its time once it is on", async () => {
    const mustache = /** @type {import("../../backend/contract.ts").App} */ (homeLook.homes.value.find((home) => home.id === "home-mustache"));
    homeLook.homeLooks.mutate(() => [mustache, { ...mustache, id: "home-dark", entry: "/test/fixtures/home-missing/index.html" }]);
    power.screenOn.value = false;
    await homeLook.setHome("home-dark");
    await until(() => document.querySelector("carlos-component-frame[component=home] iframe") !== null);
    await new Promise((resolve) => setTimeout(resolve, 5000));
    assert.equal(homeLook.failedId.value, "", "not failed with the screen off");
    power.screenOn.value = true;
    await until(() => homeLook.failedId.value === "home-dark", 7000);
    await homeLook.setHome("home-mustache");
    await opened().settle();
  });

  it("gives way to the tiles when a home never draws", async () => {
    const mustache = /** @type {import("../../backend/contract.ts").App} */ (homeLook.homes.value.find((home) => home.id === "home-mustache"));
    homeLook.homeLooks.mutate(() => [{ ...mustache, id: "home-missing", entry: "/test/fixtures/home-missing/index.html" }]);
    await homeLook.setHome("home-missing");
    await until(() => document.querySelector("carlos-component-frame[component=home] iframe") !== null);
    await until(() => document.querySelector("carlos-start .start-pages") !== null, 7000);
    assert.equal(homeLook.failedId.value, "home-missing");
    await opened().settle();
  });
});
