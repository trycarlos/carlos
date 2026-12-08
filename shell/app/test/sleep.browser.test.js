import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import preferences from "../src/controllers/preferences.js";
import sleep from "../src/controllers/sleep.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 3000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/**
 * @param {string} id
 * @param {string} name
 * @returns {import("../../contract.ts").Installed}
 */
const lightApp = (id, name) => /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
  id,
  kind: "light",
  name,
  description: "A Light app that can sleep.",
  icon: { name: "", url: "", file: "", text: name.slice(0, 1), ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: ["phone", "desktop"],
  entry: "https://example.com/" + id + "/",
  window: null,
  adapter: null,
  uses: [],
  version: "1.0.0",
  lock: null,
  home: null,
  source: "catalogue",
  tested: [],
  granted: [],
  start: false,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
}));

/**
 * @param {string} id
 * @returns {Promise<void>}
 */
const install = async (id) => {
  const record = lightApp(id, id);
  await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)), choice: { granted: [], start: false, notifications: false } });
  await until(() => apps.byId(id) !== null);
  assert.equal(apps.open(id), true);
  const opened = page;
  if (opened === null) throw new Error("the page is not open");
  await opened.find('.fwin[data-app="app:' + id + '"] carlos-app-site');
};

/**
 * @param {string} id
 * @returns {Element | null}
 */
const site = (id) => document.querySelector('.fwin[data-app="app:' + id + '"] carlos-app-site');

describe("an app's window asleep", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("has no frame, stays in the list, and comes back with one when focused", async () => {
    await install("sleep-one");
    await install("sleep-two");
    await until(() => windows.front.value === "app:sleep-two");
    assert.ok(site("sleep-one")?.querySelector(".outside-card"), "the hidden app is still drawn");

    sleep.memory({ level: "low", availableMiB: 300, totalMiB: 4096, some10: 20, full10: 5 });
    await until(() => windows.list.value.some((win) => win.id === "app:sleep-one" && win.asleep === true));
    assert.equal(windows.list.value.find((win) => win.id === "app:sleep-two")?.asleep, undefined, "the front window is never chosen");
    await until(() => {
      const el = site("sleep-one");
      return el !== null && el.querySelector(".outside-card") === null;
    });
    assert.equal(site("sleep-one")?.querySelector("controlledframe"), null, "an asleep window has no frame");

    windows.focus("app:sleep-one");
    await until(() => windows.list.value.some((win) => win.id === "app:sleep-one" && win.asleep === false));
    await until(() => {
      const el = site("sleep-one");
      return el !== null && el.querySelector(".outside-card") !== null;
    });

    sleep.memory({ level: "ok", availableMiB: 1200, totalMiB: 4096, some10: 0, full10: 0 });
    windows.close("app:sleep-one");
    windows.close("app:sleep-two");
    await act("apps.uninstall", { id: "sleep-one" });
    await act("apps.uninstall", { id: "sleep-two" });
  });

  it("sleeps as it leaves the front when sleepAtOnce is on", async () => {
    await preferences.save({ sleepAtOnce: true });
    await install("sleep-three");
    await install("sleep-four");
    await until(() => windows.list.value.some((win) => win.id === "app:sleep-three" && win.asleep === true));
    assert.equal(windows.front.value, "app:sleep-four");
    assert.equal(windows.list.value.find((win) => win.id === "app:sleep-four")?.asleep, undefined);

    await preferences.save({ sleepAtOnce: false });
    windows.close("app:sleep-three");
    windows.close("app:sleep-four");
    await act("apps.uninstall", { id: "sleep-three" });
    await act("apps.uninstall", { id: "sleep-four" });
  });
});
