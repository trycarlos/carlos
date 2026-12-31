import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { env } from "@lightstart/light/env";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import { attachFrame } from "../src/attach/frame.js";
import desktop from "../src/controllers/desktop.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @import { FrameElement } from "../src/lib/frame.js" */
/** @import { Installed } from "../../backend/contract.ts" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** @type {HTMLIFrameElement | null} */
let frame = null;
let fullRequests = 0;
/** @type {Record<string, PropertyDescriptor | undefined>} */
const original = {};

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {number} ms */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @returns {Document} */
const innerDoc = () => {
  const doc = frame?.contentDocument ?? null;
  if (doc === null) throw new Error("no frame document");
  return doc;
};

/** @param {string} type @param {KeyboardEventInit} init */
const send = (type, init) => {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, ...init });
  innerDoc().body.dispatchEvent(event);
  return event;
};

const record = /** @type {Installed} */ (/** @type {unknown} */ ({
  id: "frame-keys-demo",
  kind: "light",
  name: "Frame Keys",
  description: "A same-origin frame for key forwarding.",
  icon: { name: "", url: "", file: "", text: "K", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: ["phone", "desktop"],
  entry: "/apps/frame-keys-demo/",
  window: null,
  adapter: null,
  uses: [],
  version: "1.0.0",
  lock: null,
  home: null,
  source: "catalogue",
  tested: [],
  api: 1,
  granted: [],
  refused: [],
  start: false,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
}));

describe("the shell's keys from a same-origin iframe", () => {
  before(async () => {
    original.enabled = Object.getOwnPropertyDescriptor(document, "fullscreenEnabled");
    original.request = Object.getOwnPropertyDescriptor(document.documentElement, "requestFullscreen");
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: () => {
        fullRequests += 1;
        return Promise.resolve();
      },
    });
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.setModeChoice("desktop");
    system.width.value = 1440;
    lock.unlock();
    await opened().settle();
    frame = document.createElement("iframe");
    document.body.append(frame);
    await attachFrame(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), record, { kind: "app", attached: new WeakSet() });
    await opened().settle();
  });

  after(async () => {
    frame?.remove();
    await page?.stop();
    page = null;
    for (const [name, descriptor] of Object.entries(original)) {
      const target = name === "request" ? document.documentElement : document;
      if (descriptor === undefined) Reflect.deleteProperty(target, name === "request" ? "requestFullscreen" : name);
      else Object.defineProperty(target, name === "request" ? "requestFullscreen" : name, descriptor);
    }
  });

  beforeEach(async () => {
    desktop.close();
    windows.close("app:files");
    await opened().settle();
  });

  it("passes F11 to the shell and cancels it in the app", async () => {
    const before = fullRequests;
    const event = send("keydown", { key: "F11", code: "F11" });
    await until(() => fullRequests > before);
    assert.equal(event.defaultPrevented, true, "the app's F11 was prevented");
  });

  it("passes a bare Meta tap to the shell and toggles Start once each way", async () => {
    send("keydown", { key: "Meta", code: "MetaLeft" });
    send("keyup", { key: "Meta", code: "MetaLeft" });
    await until(() => desktop.shown.value);
    send("keydown", { key: "Meta", code: "MetaLeft" });
    send("keyup", { key: "Meta", code: "MetaLeft" });
    await until(() => !desktop.shown.value);
  });

  it("leaves a plain letter to the app, untouched and not sent to the shell", async () => {
    let heard = 0;
    const listener = (/** @type {KeyboardEvent} */ event) => {
      if (event.key === "a" && event.target === document) heard += 1;
    };
    document.addEventListener("keydown", listener, true);
    try {
      const event = send("keydown", { key: "a", code: "KeyA" });
      await wait(30);
      assert.equal(event.defaultPrevented, false);
      assert.equal(heard, 0, "the letter did not reach the shell");
    } finally {
      document.removeEventListener("keydown", listener, true);
    }
  });

  it("cancels Super+E in the app without counting it as a bare Super tap", async () => {
    const down = send("keydown", { key: "Meta", code: "MetaLeft" });
    const e = send("keydown", { key: "e", code: "KeyE", metaKey: true });
    send("keyup", { key: "e", code: "KeyE", metaKey: true });
    send("keyup", { key: "Meta", code: "MetaLeft" });
    await wait(30);
    assert.equal(e.defaultPrevented, true, "Super+E was taken by the shell");
    assert.equal(down.defaultPrevented, false);
    assert.equal(desktop.shown.value, false, "Super+E did not toggle Start");
    assert.ok(windows.list.value.some((win) => win.id === "app:files"), "Super+E opened Files");
  });

  it("leaves Command with a key to a text field on a Mac, without counting a bare tap", async () => {
    const os = env.os;
    const field = innerDoc().createElement("input");
    innerDoc().body.append(field);
    try {
      env.os = "macos";
      send("keydown", { key: "Meta", code: "MetaLeft" });
      const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, composed: true, key: "e", code: "KeyE", metaKey: true });
      field.dispatchEvent(event);
      send("keyup", { key: "Meta", code: "MetaLeft" });
      await wait(30);
      assert.equal(event.defaultPrevented, false, "the field kept the key");
      assert.equal(windows.list.value.some((win) => win.id === "app:files"), false, "Files did not open");
      assert.equal(desktop.shown.value, false, "Start did not open");
    } finally {
      env.os = os;
      field.remove();
    }
  });
});
