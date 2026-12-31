import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import installed from "../src/models/installed.js";
import search from "../src/controllers/search.js";
import store from "../src/controllers/store.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";
import { shelves, updatesFor, weekPick } from "../src/lib/store.js";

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
    await opened().shows(`0.9.0 → ${notes.version}`, { timeout: 5000 });
  });

  it("offers the Store's version of an app installed from an address, on its page", async () => {
    store.setPlace("discover");
    const notes = store.catalogue.value?.apps.find((app) => app.id === "notes");
    assert.ok(notes !== undefined);
    const had = apps.installed.value.find((app) => app.id === "notes");
    assert.ok(had !== undefined);
    const button = () => document.querySelector('carlos-store-app-page [data-action="store-version"]');
    store.openApp(notes);
    await opened().settle();
    assert.equal(button(), null, "the Store's own has nothing to change");
    await installed.edit("notes", { source: "developer" });
    await waitFor(() => button() !== null);
    /** @type {HTMLButtonElement} */ (button()).click();
    await opened().settle();
    assert.equal(store.sheet.value?.app.id, "notes");
    assert.equal(store.sheet.value?.app.source, "catalogue");
    store.closeSheet();
    await installed.edit("notes", { source: had.source });
    store.closeApp();
    await opened().settle();
  });

  it("offers an update for an app that ships with carlOS, and to take it off, never to remove the app", async () => {
    await store.setPlace("installed");
    await waitFor(() => store.catalogue.value !== null);
    const catalogue = store.catalogue.value;
    const notes = catalogue?.apps.find((entry) => entry.id === "notes");
    if (catalogue === null || notes === undefined) throw new Error("the catalogue lists Notes");
    const music = { ...notes, id: "music", name: "Music", system: true };
    const had = await installed.get("music");
    const row = { ...music, version: "0.9.0", source: "shell", granted: [], refused: [], media: [], start: true, notifications: false, addedAt: 1, updatedAt: 1 };
    if (had === null) await installed.add(row);
    else await installed.edit("music", row);
    try {
      store.catalogue.value = { ...catalogue, system: [music] };
      const update = '.store-installed [data-app-id="music"] [data-action="update"]';
      await waitFor(() => document.querySelector(update) !== null);
      const words = () => [...document.querySelectorAll(".store-menu [role=menuitem]")].map((entry) => entry.textContent?.trim());
      store.openMenu("music");
      await waitFor(() => words().length > 0);
      assert.equal(words().includes("Remove"), false, "it ships with carlOS");
      assert.equal(words().includes("Remove the update"), false, "it has none yet");
      store.closeMenu();
      await installed.edit("music", { version: music.version, source: "catalogue" });
      await waitFor(() => document.querySelector(update) === null);
      store.openMenu("music");
      await waitFor(() => words().includes("Remove the update"));
    } finally {
      store.closeMenu();
      store.catalogue.value = catalogue;
      if (had === null) await installed.remove("music");
      else await installed.edit("music", had);
    }
  });

  it("finds Excalidraw in the store from search", async () => {
    await act("apps.uninstall", { id: "excalidraw" });
    system.width.value = 390;
    search.open();
    search.query.value = "excal";
    await opened().settle();
    await opened().find("carlos-search");
    await opened().shows("From the App Store", { timeout: 5000 });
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

  it("shows Installing… while an install from the sheet runs, ignores a second confirm, and closes on success", async () => {
    await act("apps.uninstall", { id: "notes" });
    windows.open("store");
    await waitFor(() => store.catalogue.value !== null);
    const app = store.catalogue.value?.apps.find((entry) => entry.id === "notes");
    assert.ok(app !== undefined, "the catalogue lists Notes");
    if (app === undefined) return;
    store.openApp(app);
    await opened().settle();
    await opened().find('carlos-store-app-page .store-appbody [data-action="primary"]');
    const primary = document.querySelector('carlos-store-app-page .store-appbody [data-action="primary"]');
    if (!(primary instanceof HTMLButtonElement)) throw new Error("no app page install button");
    primary.click();
    await opened().find("carlos-store-install carlos-sheet");
    await opened().settle();
    const originalRequest = worker.request.bind(worker);
    /** @type {Array<() => void>} */
    const releases = [];
    let calls = 0;
    worker.request = (name, payload) => {
      if (name !== "apps.install") return originalRequest(name, payload);
      calls += 1;
      return new Promise((resolve, reject) => {
        releases.push(() => { originalRequest(name, payload).then(resolve, reject); });
      });
    };
    try {
      const confirm = document.querySelector('carlos-store-install [data-action="confirm"]');
      if (!(confirm instanceof HTMLButtonElement)) throw new Error("no confirm button");
      confirm.click();
      assert.equal(store.isInstalling("notes"), true, "the install is marked busy at once");
      const second = store.confirmSheet();
      assert.equal(calls, 1, "a second confirm during the install does nothing");
      await second;
      assert.equal(calls, 1, "no second install starts");
      store.closeSheet();
      assert.notEqual(store.sheet.value, null, "Back cannot close the sheet mid-install");
      const scrim = document.querySelector('carlos-store-install [part~="carlos-sheet-scrim"]');
      if (!(scrim instanceof HTMLElement)) throw new Error("no sheet scrim");
      scrim.click();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await opened().settle();
      assert.notEqual(store.sheet.value, null, "the sheet stays open mid-install");
      await waitFor(() => document.querySelector('carlos-store-install [data-action="confirm"]')?.hasAttribute("disabled") === true);
      const busyConfirm = document.querySelector('carlos-store-install [data-action="confirm"]');
      if (!(busyConfirm instanceof HTMLButtonElement)) throw new Error("no confirm button");
      assert.equal(busyConfirm.textContent?.includes("Installing…"), true);
      assert.ok(busyConfirm.querySelector("carlos-busy-ring[data-busy]") !== null);
      const busyCancel = document.querySelector('carlos-store-install [data-action="cancel"]');
      if (!(busyCancel instanceof HTMLButtonElement)) throw new Error("no cancel button");
      assert.equal(busyCancel.disabled, true);
      const pageButton = document.querySelector('carlos-store-app-page .store-appbody [data-action="primary"]');
      if (!(pageButton instanceof HTMLButtonElement)) throw new Error("no app page install button");
      assert.equal(pageButton.disabled, true);
      assert.equal(pageButton.textContent?.includes("Installing…"), true);
      assert.ok(pageButton.querySelector("carlos-busy-ring[data-busy]") !== null);
      const run = releases[0];
      if (run === undefined) throw new Error("the install was not held");
      run();
      await waitFor(() => store.sheet.value === null && !store.isInstalling("notes"));
      await opened().settle();
      assert.equal(store.isInstalling("notes"), false);
      assert.equal(apps.installed.value.some((entry) => entry.id === "notes"), true);
    } finally {
      worker.request = originalRequest;
      store.closeSheet();
      store.closeApp();
      await act("apps.uninstall", { id: "notes" });
    }
  });

  it("clears the busy state and shows the error when an install fails", async () => {
    await act("apps.uninstall", { id: "streaming" });
    windows.open("store");
    await waitFor(() => store.catalogue.value !== null);
    const app = store.catalogue.value?.apps.find((entry) => entry.id === "streaming");
    assert.ok(app !== undefined, "the catalogue lists Streaming");
    if (app === undefined) return;
    store.openApp(app);
    store.openSheet(app, null);
    await opened().find("carlos-store-install carlos-sheet");
    await opened().settle();
    const originalRequest = worker.request.bind(worker);
    /** @type {Array<() => void>} */
    const fails = [];
    worker.request = (name, payload) => {
      if (name !== "apps.install") return originalRequest(name, payload);
      return new Promise((_resolve, reject) => {
        fails.push(() => { reject(new Error("Download failed")); });
      });
    };
    try {
      const confirm = document.querySelector('carlos-store-install [data-action="confirm"]');
      if (!(confirm instanceof HTMLButtonElement)) throw new Error("no confirm button");
      confirm.click();
      assert.equal(store.isInstalling("streaming"), true);
      await waitFor(() => fails.length === 1);
      const fail = fails[0];
      if (fail === undefined) throw new Error("the install was not held");
      fail();
      await waitFor(() => !store.isInstalling("streaming"));
      await opened().settle();
      assert.equal(store.isInstalling("streaming"), false);
      assert.equal(store.sheet.value?.error, "Download failed");
      const error = document.querySelector("carlos-store-install .store-error");
      assert.equal(error?.textContent?.includes("Download failed"), true);
      const button = document.querySelector('carlos-store-install [data-action="confirm"]');
      if (!(button instanceof HTMLButtonElement)) throw new Error("no confirm button");
      assert.equal(button.disabled, false);
      assert.equal(button.textContent?.includes("Installing…"), false);
      assert.equal(button.querySelector("carlos-busy-ring"), null);
      const cancel = document.querySelector('carlos-store-install [data-action="cancel"]');
      if (!(cancel instanceof HTMLButtonElement)) throw new Error("no cancel button");
      assert.equal(cancel.disabled, false);
      const pageButton = document.querySelector('carlos-store-app-page .store-appbody [data-action="primary"]');
      if (!(pageButton instanceof HTMLButtonElement)) throw new Error("no app page install button");
      assert.equal(pageButton.disabled, false);
      assert.equal(pageButton.querySelector("carlos-busy-ring"), null);
      assert.equal(apps.installed.value.some((entry) => entry.id === "streaming"), false);
    } finally {
      worker.request = originalRequest;
      store.closeSheet();
      store.closeApp();
    }
  });

  it("shows Updating… while an update from the sheet runs and closes the sheet on success", async () => {
    windows.open("store");
    await waitFor(() => store.catalogue.value !== null);
    const notes = store.catalogue.value?.apps.find((entry) => entry.id === "notes");
    assert.ok(notes !== undefined, "the catalogue lists Notes");
    if (notes === undefined) return;
    if (store.installedFor("notes") === null) {
      await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (notes)), choice: { granted: [], refused: [], start: true, notifications: false } });
    }
    await installed.edit("notes", { version: "0.9.0" });
    await waitFor(() => apps.installed.value.some((entry) => entry.id === "notes" && entry.version === "0.9.0"));
    store.openApp(notes);
    await opened().settle();
    store.openSheet(notes, store.installedFor("notes"));
    await opened().find("carlos-store-install carlos-sheet");
    await opened().settle();
    const originalRequest = worker.request.bind(worker);
    /** @type {Array<() => void>} */
    const releases = [];
    let calls = 0;
    worker.request = (name, payload) => {
      if (name !== "apps.update") return originalRequest(name, payload);
      calls += 1;
      return new Promise((resolve, reject) => {
        releases.push(() => { originalRequest(name, payload).then(resolve, reject); });
      });
    };
    try {
      const confirm = document.querySelector('carlos-store-install [data-action="confirm"]');
      if (!(confirm instanceof HTMLButtonElement)) throw new Error("no confirm button");
      confirm.click();
      assert.equal(store.isUpdating("notes"), true, "the update is marked busy at once");
      assert.equal(store.isInstalling("notes"), false);
      const second = store.confirmSheet();
      assert.equal(calls, 1, "a second confirm during the update does nothing");
      await second;
      assert.equal(calls, 1, "no second update starts");
      await waitFor(() => document.querySelector('carlos-store-install [data-action="confirm"]')?.hasAttribute("disabled") === true);
      const busyConfirm = document.querySelector('carlos-store-install [data-action="confirm"]');
      if (!(busyConfirm instanceof HTMLButtonElement)) throw new Error("no confirm button");
      assert.equal(busyConfirm.textContent?.includes("Updating…"), true);
      assert.ok(busyConfirm.querySelector("carlos-busy-ring[data-busy]") !== null);
      const busyCancel = document.querySelector('carlos-store-install [data-action="cancel"]');
      if (!(busyCancel instanceof HTMLButtonElement)) throw new Error("no cancel button");
      assert.equal(busyCancel.disabled, true);
      const pageUpdate = document.querySelector('carlos-store-app-page .store-appbody [data-action="update"]');
      if (!(pageUpdate instanceof HTMLButtonElement)) throw new Error("no app page update button");
      assert.equal(pageUpdate.disabled, true);
      assert.equal(pageUpdate.textContent?.includes("Updating…"), true);
      assert.ok(pageUpdate.querySelector("carlos-busy-ring[data-busy]") !== null);
      const run = releases[0];
      if (run === undefined) throw new Error("the update was not held");
      run();
      await waitFor(() => store.sheet.value === null && !store.isUpdating("notes"));
      await opened().settle();
      assert.equal(store.isUpdating("notes"), false);
    } finally {
      worker.request = originalRequest;
      store.closeSheet();
      store.closeApp();
    }
  });
  it("lists carlOS's own apps in Categories > Make, and Video's page opens with Open and carlOS as its source", async () => {
    windows.open("store");
    await waitFor(() => store.catalogue.value !== null);
    store.setPlace("categories");
    await opened().settle();
    await opened().find("carlos-store-categories");
    const make = await opened().find('carlos-store-categories .store-category[data-category="Make"]');
    make.click();
    await opened().settle();
    const tiles = [...document.querySelectorAll("carlos-store-categories .store-tile")].map((entry) => /** @type {HTMLElement} */ (entry).dataset.appId);
    for (const id of ["notes", "video", "image", "carousel", "audio", "posts", "deals", "coach"]) {
      assert.ok(tiles.includes(id), `Make lists ${id}`);
    }
    const video = await opened().find('carlos-store-categories .store-tile[data-app-id="video"]');
    video.click();
    await opened().settle();
    await opened().find("carlos-store-app-page");
    const primary = document.querySelector('carlos-store-app-page .store-appbody [data-action="primary"]');
    assert.ok(primary !== null, "the page has its primary action");
    assert.equal(primary?.textContent?.includes("Open"), true);
    assert.equal(primary?.textContent?.includes("Install"), false);
    assert.equal(document.querySelector('carlos-store-app-page [data-action="update"]'), null);
    const captions = [...document.querySelectorAll("carlos-store-app-page .store-fact-caption")].map((entry) => entry.textContent?.trim());
    assert.ok(captions.includes("carlOS"), "the source line reads carlOS");
    const cap = document.querySelector("carlos-store-app-page .store-apphead-cap")?.textContent ?? "";
    assert.equal(cap.includes("bundle"), false, "a relative entry is not shown as a host");
    store.closeApp();
    store.setCategory(null);
    await opened().settle();
  });

  it("finds the seven studio apps from the Store's own search", async () => {
    store.setPlace("discover");
    store.setQuery("studio");
    await opened().settle();
    const ids = [...document.querySelectorAll("carlos-store-discover .store-tile")].map((entry) => /** @type {HTMLElement} */ (entry).dataset.appId).sort();
    assert.deepEqual(ids, ["audio", "carousel", "coach", "deals", "image", "posts", "video"]);
    store.setQuery("");
    await opened().settle();
  });

  it("shows Update and carlOS as the source for a built-in updated from the catalogue", async () => {
    await waitFor(() => store.catalogue.value !== null);
    const catalogue = store.catalogue.value;
    if (catalogue === null) throw new Error("the catalogue is loaded");
    const base = store.installedFor("video");
    assert.ok(base !== null, "Video ships with carlOS");
    if (base === null) return;
    const newer = { ...base, api: 1, version: "99.0.0", source: /** @type {const} */ ("catalogue"), system: true };
    try {
      store.catalogue.value = { ...catalogue, system: [newer] };
      store.openApp(newer);
      await opened().settle();
      await opened().find("carlos-store-app-page");
      const update = document.querySelector('carlos-store-app-page .store-appbody [data-action="update"]');
      assert.ok(update !== null, "the page offers Update");
      assert.equal(update?.textContent?.includes("Update"), true);
      assert.equal(document.querySelector('carlos-store-app-page [data-action="primary"]'), null);
      const captions = [...document.querySelectorAll("carlos-store-app-page .store-fact-caption")].map((entry) => entry.textContent?.trim());
      assert.ok(captions.includes("carlOS"));
      const body = document.querySelector("carlos-store-app-page .store-appbody")?.textContent ?? "";
      assert.equal(body.includes("Install"), false);
      assert.equal(body.includes("Remove"), false);
    } finally {
      store.closeApp();
      store.catalogue.value = catalogue;
      await opened().settle();
    }
  });

  it("keeps the week pick and the updates list to the catalogue", async () => {
    await waitFor(() => store.catalogue.value !== null);
    const catalogue = store.catalogue.value;
    if (catalogue === null) throw new Error("the catalogue is loaded");
    assert.equal(catalogue.apps.some((entry) => entry.id === "video"), false, "built-ins are not added to the catalogue's apps");
    const pick = weekPick(catalogue.apps);
    assert.ok(pick !== null, "the catalogue has a week's pick");
    assert.equal(document.querySelector("carlos-store-discover .store-hero")?.getAttribute("data-app-id"), pick?.id);
    assert.deepEqual(
      store.updates().map((entry) => entry.entry.id),
      updatesFor(apps.installed.value, catalogue).map((entry) => entry.entry.id),
    );
    const shelfLabels = [...document.querySelectorAll("carlos-store-discover .store-shelf .store-eyebrow")].map((entry) => entry.textContent?.trim());
    assert.deepEqual(shelfLabels, shelves(catalogue.apps).map((shelf) => shelf.label));
    assert.equal(document.querySelector('carlos-store-discover .store-shelf .store-tile[data-app-id="video"]'), null, "shelves stay catalogue-only");
  });
});
