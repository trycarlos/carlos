import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import settings from "../src/controllers/settings.js";
import start from "../src/controllers/start.js";
import switcher from "../src/controllers/switcher.js";
import system from "../src/controllers/system.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

describe("an app opened from its icon", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.setModeChoice("phone");
    system.width.value = 390;
  });

  after(async () => {
    await page?.stop();
  });

  it("starts Settings at its first page from Start, but keeps the page through the switcher", async () => {
    start.launch("settings");
    await opened().find("carlos-app-settings");
    await opened().settle();
    assert.equal(settings.page.value, "about");
    assert.equal(settings.listView.value, true);

    settings.setPage("look");
    await opened().settle();
    start.launch("settings");
    await opened().settle();
    assert.equal(settings.page.value, "about");
    assert.equal(settings.listView.value, true);

    settings.setPage("display");
    await opened().settle();
    switcher.open();
    await opened().settle();
    await switcher.close({ to: "settings" });
    await opened().settle();
    assert.equal(settings.page.value, "display");
    assert.equal(settings.listView.value, false);
  });

  it("keeps the page when Start launches on a desktop", async () => {
    system.setModeChoice("desktop");
    system.width.value = 1440;
    await opened().settle();
    start.launch("settings");
    await opened().settle();
    assert.equal(settings.page.value, "display");
    assert.equal(settings.listView.value, false);
  });
});
