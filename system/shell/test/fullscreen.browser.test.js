import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoLocked, demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import host from "../src/controllers/host-api.js";
import lock from "../src/controllers/lock.js";
import power from "../src/controllers/power.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";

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
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const lightApp = {
  id: "full-a",
  kind: /** @type {const} */ ("light"),
  name: "Full A",
  description: "An app that asks for fullscreen.",
  icon: { name: "", url: "", file: "", text: "A", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: /** @type {("phone" | "desktop")[]} */ (["phone", "desktop"]),
  entry: "https://example.com/full-a/",
  window: null,
  adapter: null,
  uses: [],
  version: "1.0.0",
  lock: null,
  home: null,
  source: /** @type {const} */ ("catalogue"),
  tested: [],
  api: 8,
};

/**
 * @param {string} id
 * @returns {import("../../backend/contract.ts").Installed}
 */
const hosted = (id) => /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
  ...lightApp,
  id,
  name: "Full " + id.slice(-1).toUpperCase(),
  entry: "https://example.com/" + id + "/",
  granted: [],
  start: false,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
}));

/** @returns {import("../src/lib/frame.js").FrameElement} */
const fakeFrame = () => /** @type {import("../src/lib/frame.js").FrameElement} */ (/** @type {unknown} */ ({}));

/**
 * Opens an app's window and a host session for it.
 * @param {string} id
 * @returns {{ ask: (id: string, name: string, args: unknown[]) => void, sent: Array<Record<string, unknown>> }}
 */
const sessionOf = (id) => {
  const record = apps.byId(id);
  assert.ok(record !== null);
  assert.equal(apps.open(id), true);
  /** @type {Array<Record<string, unknown>>} */
  const sent = [];
  const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
  /** @param {string} requestId @param {string} name @param {unknown[]} args */
  const ask = (requestId, name, args) => host.accept(id, session.token + JSON.stringify({ kind: "request", id: requestId, name, payload: args }));
  return { ask, sent };
};

/** @param {Array<Record<string, unknown>>} sent @param {string} id */
const responseOf = (sent, id) => sent.find((message) => message.id === id && message.kind === "response");

/** @param {string} id */
const frameOf = (id) => /** @type {HTMLElement} */ (document.querySelector('.fwin[data-app="app:' + id + '"]'));

describe("window.fullscreen and window.keepAwake", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/src/styles.css";
    await new Promise((resolve, reject) => {
      link.onload = () => resolve(undefined);
      link.onerror = () => reject(new Error("the page's stylesheet did not load"));
      document.head.append(link);
    });
    for (const id of ["full-a", "full-b"]) {
      await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (hosted(id))), choice: { granted: [], refused: [], start: false, notifications: false } });
    }
    await until(() => apps.byId("full-a") !== null && apps.byId("full-b") !== null);
  });

  beforeEach(async () => {
    system.setModeChoice("phone");
    system.width.value = 390;
    lock.unlock();
    await opened().settle();
    await until(() => !lock.locked.value);
  });

  afterEach(async () => {
    for (const win of [...windows.list.value]) windows.close(win.id);
    for (const id of ["full-a", "full-b"]) host.forget(id);
    if (windows.fullscreen.value !== null) windows.exitFullscreen("app");
    lock.unlock();
    power.hold(false, "app:full-a");
    power.hold(false, "app:full-b");
    await opened().settle();
  });

  after(async () => {
    for (const id of ["full-a", "full-b"]) {
      if (apps.byId(id) !== null) await act("apps.uninstall", { id });
    }
    await page?.stop();
    page = null;
  });

  it("enters and leaves fullscreen in front, hiding the bars and filling the screen", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    await opened().settle();
    const statusbar = /** @type {HTMLElement} */ (document.getElementById("statusbar"));
    const navbar = /** @type {HTMLElement} */ (document.getElementById("navbar"));
    assert.notEqual(getComputedStyle(statusbar).display, "none");
    assert.notEqual(getComputedStyle(navbar).display, "none");

    ask("f1", "window.fullscreen", [true]);
    await until(() => sent.some((message) => message.id === "f1"));
    assert.equal(responseOf(sent, "f1")?.ok, true);
    assert.equal(responseOf(sent, "f1")?.value, true);
    await until(() => windows.fullscreen.value === "app:full-a");
    await opened().settle();
    assert.equal(document.body.classList.contains("fullscreen"), true);
    assert.equal(getComputedStyle(statusbar).display, "none");
    assert.equal(getComputedStyle(navbar).display, "none");
    const full = frameOf("full-a").getBoundingClientRect();
    assert.equal(Math.round(full.top), 0);
    assert.equal(Math.round(full.width), window.innerWidth);
    assert.equal(Math.round(full.height), window.innerHeight);
    assert.equal(getComputedStyle(/** @type {HTMLElement} */ (frameOf("full-a").querySelector(".win-content"))).paddingBottom, "0px");

    ask("f2", "window.fullscreen", [false]);
    await until(() => sent.some((message) => message.id === "f2"));
    assert.equal(responseOf(sent, "f2")?.ok, true);
    await until(() => windows.fullscreen.value === null);
    await opened().settle();
    assert.equal(document.body.classList.contains("fullscreen"), false);
    assert.notEqual(getComputedStyle(statusbar).display, "none");
    assert.notEqual(getComputedStyle(navbar).display, "none");
    assert.ok(frameOf("full-a").getBoundingClientRect().top > 0, "the frame is back below the status bar");
  });

  it("leaves fullscreen on Back before the app's own Back and relays reason back", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    let appBack = 0;
    const stop = windows.onBack("app:full-a", () => {
      appBack += 1;
      return true;
    });
    try {
      ask("f1", "window.fullscreen", [true]);
      await until(() => windows.fullscreen.value === "app:full-a");
      windows.back();
      await until(() => windows.fullscreen.value === null);
      assert.equal(appBack, 0, "Back left fullscreen before the app's own Back");
      await until(() => sent.some((message) => message.kind === "event" && message.event === "window.fullscreen"));
      const event = sent.find((message) => message.kind === "event" && message.event === "window.fullscreen");
      assert.deepEqual(event?.value, { on: false, reason: "back" });
    } finally {
      stop();
    }
  });

  it("leaves fullscreen when another app comes to the front and relays reason background", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    ask("f1", "window.fullscreen", [true]);
    await until(() => windows.fullscreen.value === "app:full-a");
    windows.open("settings");
    await until(() => windows.front.value === "settings");
    await until(() => windows.fullscreen.value === null);
    await until(() => sent.some((message) => message.kind === "event" && message.event === "window.fullscreen"));
    const event = sent.find((message) => message.kind === "event" && message.event === "window.fullscreen");
    assert.deepEqual(event?.value, { on: false, reason: "background" });
  });

  it("leaves fullscreen when the phone locks and relays reason lock", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    ask("f1", "window.fullscreen", [true]);
    await until(() => windows.fullscreen.value === "app:full-a");
    await demoLocked(true);
    await until(() => windows.fullscreen.value === null);
    await until(() => sent.some((message) => message.kind === "event" && message.event === "window.fullscreen"));
    const event = sent.find((message) => message.kind === "event" && message.event === "window.fullscreen");
    assert.deepEqual(event?.value, { on: false, reason: "lock" });
  });

  it("holds and releases the screen awake, and lets it go when the app leaves the front", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    ask("k1", "window.keepAwake", [true]);
    await until(() => sent.some((message) => message.id === "k1"));
    assert.equal(responseOf(sent, "k1")?.ok, true);
    assert.equal(responseOf(sent, "k1")?.value, true);
    assert.equal(power._held, true);
    assert.equal(power._holds.has("app:full-a"), true);

    ask("k2", "window.keepAwake", [false]);
    await until(() => sent.some((message) => message.id === "k2"));
    assert.equal(responseOf(sent, "k2")?.ok, true);
    assert.equal(power._held, false);
    assert.equal(power._holds.has("app:full-a"), false);

    ask("k3", "window.keepAwake", [true]);
    await until(() => sent.some((message) => message.id === "k3"));
    assert.equal(power._held, true);
    windows.open("settings");
    await until(() => windows.front.value === "settings");
    await until(() => !power._held);
    assert.equal(power._holds.has("app:full-a"), false);
  });

  it("releases an app's keep-awake when the phone locks", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    ask("k1", "window.keepAwake", [true]);
    await until(() => sent.some((message) => message.id === "k1"));
    assert.equal(power._held, true);
    await demoLocked(true);
    await until(() => !power._held);
    assert.equal(power._holds.has("app:full-a"), false);
  });

  it("leaves fullscreen with reason app when the app closes and lets its keep-awake go", async () => {
    const { ask, sent } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    ask("f1", "window.fullscreen", [true]);
    await until(() => windows.fullscreen.value === "app:full-a");
    ask("k1", "window.keepAwake", [true]);
    await until(() => power._held);
    windows.close("app:full-a");
    await until(() => windows.fullscreen.value === null);
    await until(() => !power._held);
    await until(() => sent.some((message) => message.kind === "event" && message.event === "window.fullscreen"));
    const event = sent.find((message) => message.kind === "event" && message.event === "window.fullscreen");
    assert.deepEqual(event?.value, { on: false, reason: "app" });
  });

  it("refuses fullscreen to an app that is not in front", async () => {
    const front = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    const behindRecord = apps.byId("full-b");
    assert.ok(behindRecord !== null);
    /** @type {Array<Record<string, unknown>>} */
    const behindSent = [];
    const behind = host.open(behindRecord, fakeFrame(), "https://example.com/", (message) => behindSent.push(/** @type {Record<string, unknown>} */ (message)));
    try {
      host.accept(behindRecord.id, behind.token + JSON.stringify({ kind: "request", id: "f1", name: "window.fullscreen", payload: [true] }));
      await until(() => behindSent.some((message) => message.id === "f1"));
      const refused = responseOf(behindSent, "f1");
      assert.equal(refused?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (refused?.error).message), /may only go fullscreen while it is in front/);
      assert.equal(windows.fullscreen.value, null);
      assert.equal(front.sent.some((message) => message.id === "f1"), false);
    } finally {
      host.forget("full-b");
    }
  });

  it("fills a desktop window's screen the same way, hiding the taskbar and title bar", async () => {
    system.setModeChoice("desktop");
    system.width.value = 1440;
    await opened().settle();
    const { ask } = sessionOf("full-a");
    await until(() => windows.front.value === "app:full-a");
    await opened().settle();
    ask("f1", "window.fullscreen", [true]);
    await until(() => windows.fullscreen.value === "app:full-a");
    await opened().settle();
    const taskbar = /** @type {HTMLElement} */ (document.getElementById("taskbar"));
    assert.equal(getComputedStyle(taskbar).display, "none");
    const frame = frameOf("full-a");
    assert.equal(getComputedStyle(/** @type {HTMLElement} */ (frame.querySelector(".titlebar"))).display, "none");
    const rect = frame.getBoundingClientRect();
    assert.equal(Math.round(rect.top), 0);
    assert.equal(Math.round(rect.width), window.innerWidth);
    assert.equal(Math.round(rect.height), window.innerHeight);
  });
});
