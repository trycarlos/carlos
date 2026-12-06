import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import lock from "../src/controllers/lock.js";
import permissions from "../src/controllers/permissions.js";
import preferences from "../src/controllers/preferences.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";
import { windowId } from "../src/lib/installed.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const base = {
  kind: /** @type {const} */ ("light"),
  description: "A Light app in a bundle.",
  icon: { name: "", url: "", file: "", text: "P", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: /** @type {("phone" | "desktop")[]} */ (["phone", "desktop"]),
  entry: "https://example.com/light-demo/",
  window: null,
  adapter: null,
  version: "1.0.0",
  lock: null,
  home: null,
  source: /** @type {const} */ ("catalogue"),
  tested: [],
};

/**
 * @param {string} id
 * @param {string[]} uses
 * @returns {Promise<void>}
 */
const installAndOpen = async (id, uses) => {
  await act("apps.install", {
    app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ ({ ...base, id, name: id, uses })),
    choice: { granted: [], refused: [], start: false, notifications: false },
  });
  await until(() => apps.byId(id) !== null);
  windows.open(windowId(id), { name: id, width: 400, height: 800 });
  windows.focus(windowId(id));
};

/** Open Settings on its Permissions page. @returns {Promise<void>} */
const openPermissions = async () => {
  windows.open("settings");
  await until(() => document.querySelector("carlos-app-settings") !== null);
  settings.setPage("permissions");
  await until(() => settings.page.value === "permissions");
  await page?.settle();
  await until(() => document.querySelector("carlos-settings-permissions") !== null);
};

/** @param {string} label @returns {Element | null} */
const row = (label) =>
  document.querySelector('carlos-settings-permissions lc-setting-row[label="' + label + '"]');

describe("the permission signs and the permissions page, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
  });

  after(async () => {
    await page?.stop();
  });

  it("shows the sign when a use starts and keeps it 3 s after it stops", async () => {
    await installAndOpen("perm-sign", ["microphone"]);
    permissions.started("app:perm-sign", "perm-sign", "microphone");
    await until(() => document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]') !== null);
    const dot = document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]');
    assert.equal(dot?.getAttribute("aria-label"), "Microphone in use");
    assert.ok(dot?.classList.contains("microphone"));

    permissions.stopped("app:perm-sign", "microphone");
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.notEqual(document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]'), null);
    await new Promise((resolve) => setTimeout(resolve, 3200));
    assert.equal(document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]'), null);
  });

  it("lists an app that declares the microphone, and Allow writes granted", async () => {
    await installAndOpen("perm-page", ["microphone"]);
    await openPermissions();
    await page?.shows("Microphone");
    await until(() => row("perm-page") !== null);
    assert.match(row("perm-page")?.textContent ?? "", /Asks/);

    row("perm-page")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await until(() => settings.choice.value !== null);
    await page?.settle();
    await until(() => [...document.querySelectorAll(".settings-sheet-option")]
      .some((option) => option.textContent?.trim() === "Allow"));
    const allow = [...document.querySelectorAll(".settings-sheet-option")]
      .find((option) => option.textContent?.trim() === "Allow");
    assert.ok(allow instanceof HTMLElement);
    allow.click();
    await until(() => apps.byId("perm-page")?.granted.includes("microphone") === true);
    await page?.settle();
    await until(() => /Allowed/.test(row("perm-page")?.textContent ?? ""));
  });

  it("lists a Browser site's kept answers and Forget removes them", async () => {
    const origin = "https://kept.example";
    await preferences.save({ sitePermissions: { [origin]: { granted: ["camera"], refused: ["microphone"] } } });
    await openPermissions();
    await page?.shows("Sites in the Browser");
    await page?.shows(origin);
    await until(() => row("Forget") !== null);

    row("Forget")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await until(() => preferences.saved.value?.sitePermissions?.[origin] === undefined);
    await page?.settle();
    await page?.shows("No site has asked for anything");
  });
});
