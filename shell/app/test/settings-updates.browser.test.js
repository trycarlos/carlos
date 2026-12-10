import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import device from "../src/controllers/device.js";
import notifications from "../src/controllers/notifications.js";
import preferences from "../src/controllers/preferences.js";
import settings from "../src/controllers/settings.js";
import updates from "../src/controllers/updates.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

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

/** The original request, put back when the page closes. */
const originalRequest = worker.request.bind(worker);
const base = /** @type {import("../../contract.ts").Updates} */ ({ current: "20261120", available: "", state: "idle", message: "", checked: 0, server: "http://x/", channel: "stable", changes: [], previous: "" });
/** The state the test's backend answers with, and what a check, install or restart answers next. */
let updateState = { ...base };
/** @type {import("../../contract.ts").Updates[]} */
let updateNext = [];
let updateNotes = "";
const calls = { check: 0, install: 0, restart: 0 };

/** @param {import("../../contract.ts").Updates} fallback @returns {import("../../contract.ts").Updates} */
const nextUpdate = (fallback) => {
  const next = updateNext.shift();
  updateState = next !== undefined ? { ...next } : fallback;
  return updateState;
};

/** @param {Partial<import("../../contract.ts").Updates>} patch @returns {import("../../contract.ts").Updates} */
const updateStateOf = (patch) => ({ ...base, ...patch });

/** @param {import("../../contract.ts").Updates[]} states */
const setUpdates = async (states) => {
  const [first, ...rest] = states;
  if (first !== undefined) updateState = { ...first };
  updateNext = rest;
  await updates.info.refresh();
};

const DAY = 24 * 60 * 60 * 1000;

describe("Updates on the demo backend", () => {
  before(async () => {
    for (const key of ["carlos.updates.announced", "carlos.updates.pending"]) {
      try {
        localStorage.removeItem(key);
      } catch {}
    }
    updateState = updateStateOf({ checked: Date.now() });
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    worker.request = (name, payload) => {
      if (name === "updates") return Promise.resolve({ ...updateState });
      if (name === "updateNotes") return Promise.resolve(updateNotes);
      if (name === "checkUpdates") {
        calls.check += 1;
        return Promise.resolve(nextUpdate({ ...updateState, state: "checking", message: "" }));
      }
      if (name === "installUpdate") {
        calls.install += 1;
        return Promise.resolve(nextUpdate({ ...updateState, state: "installing", message: "" }));
      }
      if (name === "restart") {
        calls.restart += 1;
        nextUpdate({ ...updateState, current: updateState.available.length > 0 ? updateState.available : updateState.current, available: "", state: "idle", message: "" });
        return Promise.resolve(true);
      }
      return originalRequest(name, payload);
    };
    await preferences.save({ onboarded: true });
    await until(() => preferences.saved.value?.onboarded === true);
  });

  after(async () => {
    worker.request = originalRequest;
    await page?.stop();
  });

  it("checks once a day only when it is set up, online and the last check is old", async () => {
    const network = device.now("network");
    if (network === null) throw new Error("the demo has no network");
    device.readings.network.value = { value: { ...network, online: false }, error: "" };
    await setUpdates([updateStateOf({ checked: Date.now() - 2 * DAY }), updateStateOf({ checked: Date.now() - 2 * DAY })]);
    await updates.maybeCheck();
    assert.equal(calls.check, 0, "offline is not checked");

    device.readings.network.value = { value: { ...network, online: true }, error: "" };
    await updates.maybeCheck();
    assert.equal(calls.check, 1, "an old check is done when online");

    await setUpdates([updateStateOf({ checked: Date.now() }), updateStateOf({ checked: Date.now() })]);
    await updates.maybeCheck();
    assert.equal(calls.check, 1, "a recent check is not done again");
  });

  it("posts one notice for a new version and shows the badge", async () => {
    updateNotes = "The first line of what's new.\n\nMore detail.";
    await setUpdates([updateStateOf({ available: "0.4.0", checked: Date.now() })]);
    await until(() => notifications.items.value.some((notice) => notice.title === "carlOS 0.4.0 is available"));
    await until(() => updates.notes.value.includes("The first line of what's new."));
    assert.equal(updates.badge.value, true);

    const notice = notifications.items.value.find((entry) => entry.title === "carlOS 0.4.0 is available");
    assert.equal(notice?.text, "The first line of what's new.");
    assert.deepEqual(notice?.actions.map((action) => action.label), ["Install", "Later"]);

    await setUpdates([updateStateOf({ available: "0.4.0", checked: Date.now() })]);
    await opened().settle();
    assert.equal(notifications.items.value.filter((entry) => entry.title === "carlOS 0.4.0 is available").length, 1);

    windows.open("settings");
    await opened().find("carlos-app-settings");
    await until(() => document.querySelector('[part~="lc-list-row-dot"]') !== null);
    const row = [...document.querySelectorAll("carlos-app-settings .settings-list-row")].find((entry) => entry.textContent?.includes("Updates"));
    assert.ok(row?.querySelector('[part~="lc-list-row-dot"]'), "the Updates row shows a dot");
    settings.setPage("updates");
    await opened().find("carlos-settings-updates");
    const labels = [...document.querySelectorAll("carlos-settings-updates .settings-updates-action lc-button")].map((entry) => entry.textContent?.trim());
    assert.deepEqual(labels, ["Install", "Check for updates"], "an update waiting still offers a fresh check");
  });

  it("installs from the notice, follows it, and shows Restart now", async () => {
    const notice = notifications.items.value.find((entry) => entry.title === "carlOS 0.4.0 is available");
    const install = notice?.actions.find((action) => action.label === "Install");
    if (install === undefined) throw new Error("the notice has no Install");
    await setUpdates([updateStateOf({ available: "0.4.0", checked: Date.now() }), updateStateOf({ available: "0.4.0", state: "installed", checked: Date.now() })]);
    install.run();
    await until(() => updates.updates.value?.state === "installed");
    assert.equal(calls.install, 1);
    await until(() => notifications.items.value.some((entry) => entry.title === "carlOS 0.4.0 is installed. Restart to use it."));
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("updates");
    await opened().find("carlos-settings-updates");
    await opened().shows("Restart now");
  });

  it("says Updated to the new version once after the restart", async () => {
    await updates.restart();
    await until(() => notifications.items.value.some((entry) => entry.title === "Updated to carlOS 0.4.0"));
    await updates.restart();
    await opened().settle();
    assert.equal(notifications.items.value.filter((entry) => entry.title === "Updated to carlOS 0.4.0").length, 1);
  });
});
