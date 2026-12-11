import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import windows from "../src/controllers/windows.js";
import navigation from "../src/controllers/navigation.js";
import search from "../src/controllers/search.js";
import notifications from "../src/controllers/notifications.js";
import system from "../src/controllers/system.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

describe("the shell on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("draws Start's home on the tile grid", async () => {
    await opened().find("carlos-start lc-tile-grid");
    for (const kind of ["person", "hub", "today", "player", "door", "runs", "suggested", "workshop"])
      await opened().find("carlos-tile-" + kind, { timeout: 5000 });
  });

  it("counts the unread messages on the hub", async () => {
    await opened().shows("4 new", { timeout: 5000 });
  });

  it("takes the tile style from its argument, and the colours of the default theme", () => {
    assert.equal(document.documentElement.dataset.tiles, "dark");
    assert.equal(document.documentElement.dataset.colors, "cobalt");
  });

  it("opens an app in a window and goes home", async () => {
    windows.open("tasks");
    await opened().find("carlos-app-tasks");
    assert.equal(windows.front.value, "tasks");
    navigation.home();
    await opened().settle();
    await new Promise((resolve) => setTimeout(resolve, 600));
    assert.equal(windows.front.value, null);
  });

  it("adds a task from search, with a notice", async () => {
    await search.addTask("dentist tomorrow at 3pm");
    const notice = notifications.items.value[0];
    assert.equal(notice?.title, "Dentist");
    assert.equal(notice?.text, "Added to Inbox");
  });

  it("holds back the long press's menu on a phone, except in a field", () => {
    const before = system.width.value;
    system.width.value = 390;
    const menu = (/** @type {Element} */ target) => {
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const field = document.createElement("input");
    document.body.append(field);
    try {
      assert.equal(menu(document.body), true);
      assert.equal(menu(field), false);
      system.width.value = 1440;
      assert.equal(menu(document.body), false);
    } finally {
      field.remove();
      system.width.value = before;
    }
  });
});
