import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import lock from "../src/controllers/lock.js";
import windows from "../src/controllers/windows.js";
import { commitRoute, followRoute, wakeAddress } from "../src/attach/app-route.js";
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

const record = {
  id: "route-demo",
  kind: /** @type {const} */ ("light"),
  name: "Route Demo",
  description: "A Light app that takes routes.",
  icon: { name: "", url: "", file: "", text: "R", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: /** @type {("phone" | "desktop")[]} */ (["phone", "desktop"]),
  entry: "/apps/route-demo/",
  window: null,
  adapter: null,
  uses: [],
  version: "1.0.0",
  lock: null,
  home: null,
  source: /** @type {const} */ ("catalogue"),
  api: 2,
  tested: [],
};

describe("an installed app's window routes", () => {
  before(async () => {
    (/** @type {{ HTMLControlledFrameElement?: unknown }} */ (globalThis)).HTMLControlledFrameElement = function HTMLControlledFrameElement() {};
    const proto = Document.prototype;
    const create = proto.createElement;
    proto.createElement = /** @type {typeof proto.createElement} */ (/** @type {unknown} */ (function (/** @type {string} */ tag, /** @type {ElementCreationOptions} */ options) {
      const element = create.call(this, tag, options);
      if (tag === "controlledframe") Reflect.set(element, "executeScript", () => Promise.resolve(undefined));
      return element;
    }));
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)), choice: { granted: [], start: false, notifications: false } });
    await until(() => apps.byId(record.id) !== null);
  });

  after(async () => {
    if (apps.byId(record.id) !== null) await act("apps.uninstall", { id: record.id });
    windows.close(apps.windowId(record.id));
    delete (/** @type {{ HTMLControlledFrameElement?: unknown }} */ (globalThis)).HTMLControlledFrameElement;
    await page?.stop();
  });

  it("sends an explicit route again when it is the route last given, and not on unrelated changes", async () => {
    const original = apps.originOf;
    const origin = "https://route.example/";
    apps.originOf = (/** @type {string} */ id) => Promise.resolve(id === record.id ? origin : original(id));
    try {
      windows.close(apps.windowId(record.id));
      assert.equal(apps.open(record.id, "/chat/a"), true);
      const address = wakeAddress(origin, "/chat/a");
      await until(() => document.querySelector('.fwin[data-app="app:route-demo"] controlledframe') !== null);
      const frame = /** @type {HTMLElement} */ (document.querySelector('.fwin[data-app="app:route-demo"] controlledframe'));
      await until(() => frame.getAttribute("src") === address);
      /** @type {string[]} */
      const sent = [];
      const setAttribute = frame.setAttribute.bind(frame);
      frame.setAttribute = (name, value) => {
        if (name === "src") sent.push(value);
        return setAttribute(name, value);
      };
      assert.equal(apps.open(record.id, "/chat/a"), true);
      await until(() => sent.includes(address));
      assert.deepEqual(sent, [address]);
      windows.focus(apps.windowId(record.id));
      windows.minimize(apps.windowId(record.id));
      windows.unminimize(apps.windowId(record.id));
      await new Promise((resolve) => setTimeout(resolve, 50));
      assert.deepEqual(sent, [address], "focus, minimise and unminimise send nothing");
      assert.equal(apps.open(record.id, "/chat/a"), true);
      await until(() => sent.length === 2);
      assert.deepEqual(sent, [address, address]);
    } finally {
      apps.originOf = original;
    }
  });

  it("does not send back a route the app's own load produced", () => {
    /** @type {string[]} */
    const sent = [];
    const element = /** @type {import("../src/lib/frame.js").FrameElement} */ (/** @type {unknown} */ ({
      setAttribute: (/** @type {string} */ name, /** @type {string} */ value) => {
        if (name === "src") sent.push(value);
      },
    }));
    const view = {};
    const load = Object.assign(new Event("loadcommit"), { isTopLevel: true, url: "https://example.com/list" });
    commitRoute(view, load, /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ (record)), "https://example.com");
    followRoute(view, element, "https://example.com", "/list");
    assert.deepEqual(sent, []);
    followRoute(view, element, "https://example.com", "/list", true);
    assert.deepEqual(sent, ["https://example.com/list"]);
  });
});
