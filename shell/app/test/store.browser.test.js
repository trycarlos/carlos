import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import installed from "../src/models/installed.js";
import search from "../src/controllers/search.js";
import store from "../src/controllers/store.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {() => boolean} test */
const waitFor = async (test) => {
  for (let at = 0; at < 150; at += 1) {
    if (test()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.fail("the page did not get there in time");
};

describe("the Store on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("installs WhatsApp from its page with Pin to Start on, then lists it as installed", async () => {
    await act("apps.uninstall", { id: "whatsapp" });
    windows.open("store");
    const root = await opened().find("carlos-app-store .store-app");
    await waitFor(() => store.catalogue.value !== null);
    await opened().settle();
    assert.equal(root.dataset.place, "discover");

    const tile = await opened().find('carlos-app-store .store-tile[data-app-id="whatsapp"]', { timeout: 5000 });
    tile.click();
    await opened().settle();
    await opened().find("carlos-store-app-page");
    await opened().shows("web.whatsapp.com", { timeout: 5000 });

    const primary = await opened().find("carlos-store-app-page .store-btn.primary");
    primary.click();
    await opened().find("carlos-store-install carlos-sheet");
    const pin = /** @type {HTMLElement | null} */ ((await opened().find('carlos-store-install [data-option="start"]')).querySelector("[role=\"switch\"]"));
    assert.equal(pin?.getAttribute("aria-checked"), "true");

    const confirm = await opened().find('carlos-store-install [data-action="confirm"]');
    confirm.click();
    await waitFor(() => apps.installed.value.some((entry) => entry.id === "whatsapp" && entry.start));
    store.closeApp();
    await opened().settle();

    const installed = await opened().find("carlos-app-store .store-pivots .segmented-option:nth-child(3)");
    installed.click();
    await opened().settle();
    await opened().find("carlos-store-installed");
    await opened().shows("Phone layout · notifications", { timeout: 5000 });
    assert.equal(store.sheet.value, null);
  });

  it("shows Update and Update all for an installed app behind the catalogue", async () => {
    windows.open("store");
    await waitFor(() => store.catalogue.value !== null);
    await opened().settle();
    const notes = store.catalogue.value?.apps.find((app) => app.id === "notes");
    assert.ok(notes !== undefined, "the catalogue lists Notes");
    if (notes === undefined) return;
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (notes)),
      choice: { granted: [], refused: [], start: true, notifications: false },
    });
    await installed.edit("notes", { version: "0.9.0" });
    await waitFor(() => apps.installed.value.some((entry) => entry.id === "notes" && entry.version === "0.9.0"));

    store.setPlace("installed");
    await opened().settle();
    await opened().find("carlos-store-installed");
    await opened().shows("Updates available", { timeout: 5000 });
    await opened().find('carlos-store-installed .store-update[data-action="update"]', { timeout: 5000 });
    await opened().find("carlos-store-installed .store-update-all", { timeout: 5000 });
    await opened().shows("0.9.0 → 1.1.0", { timeout: 5000 });
  });

  it("finds Excalidraw in the store from search", async () => {
    await act("apps.uninstall", { id: "excalidraw" });
    system.width.value = 390;
    search.open();
    search.query.value = "excal";
    await opened().settle();
    await opened().find("carlos-search");
    await opened().shows("From the store", { timeout: 5000 });
    await opened().shows("Excalidraw", { timeout: 5000 });
    assert.deepEqual(store.catalogue.value?.apps.map((app) => app.id).includes("excalidraw"), true);
  });

  it("refreshes the catalogue on a pull from the top of the phone's Store", async () => {
    system.width.value = 390;
    store.setPlace("discover");
    windows.open("store");
    await waitFor(() => store.catalogue.value !== null);
    await opened().settle();
    const page = await opened().find("carlos-app-store .store-page");
    const original = store.refresh;
    let calls = 0;
    store.refresh = async () => { calls += 1; };
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    /** @param {string} type @param {number} y */
    const touch = (type, y) => {
      const spot = new Touch({ identifier: 1, target: page, clientX: 0, clientY: y });
      const list = type === "touchend" || type === "touchcancel" ? [] : [spot];
      page.dispatchEvent(new TouchEvent(type, {
        touches: list, targetTouches: list, changedTouches: [spot],
        bubbles: true, composed: true, cancelable: true,
      }));
    };
    try {
      page.scrollTop = 0;
      touch("touchstart", 0);
      touch("touchmove", 220);
      await frame();
      touch("touchend", 220);
      await waitFor(() => calls === 1);
      assert.equal(calls, 1, "the pull refreshed the catalogue once");
    } finally {
      store.refresh = original;
    }
  });
});
