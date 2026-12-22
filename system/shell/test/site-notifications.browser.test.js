import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import hub from "../src/controllers/hub.js";
import lock from "../src/controllers/lock.js";
import notifications from "../src/controllers/notifications.js";
import siteNotifications from "../src/controllers/site-notifications.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";
import { backend } from "../src/lib/backend/index.js";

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

/**
 * @param {import("../../backend/contract.ts").SiteNotificationEvent} value
 * @returns {Promise<void>}
 */
const emitSiteNotification = async (value) => {
  const emit = /** @type {(name: string, value: unknown) => Promise<void>} */ (/** @type {unknown} */ (backend().emit));
  await emit("siteNotification", value);
};

const base = {
  description: "A site in a bundle.",
  icon: { name: "", url: "", file: "", text: "N", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: /** @type {("phone" | "desktop")[]} */ (["phone"]),
  window: null,
  adapter: null,
  version: "",
  lock: null,
  home: null,
  source: /** @type {const} */ ("site"),
  tested: [],
};

/**
 * @param {string} id
 * @param {string} entry
 * @param {boolean} notificationsOn
 * @returns {Promise<void>}
 */
const install = async (id, entry, notificationsOn) => {
  await act("apps.install", {
    app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ ({
      ...base,
      id,
      kind: "pwa",
      name: id,
      entry,
      uses: ["notifications"],
    })),
    choice: { granted: notificationsOn ? ["notifications"] : [], refused: notificationsOn ? [] : ["notifications"], start: false, notifications: notificationsOn },
  });
  await until(() => apps.byId(id) !== null);
};

describe("site notifications through the broker, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("sends the hosts of the installed sites and PWAs that keep notifications on", async () => {
    await install("notify-on", "https://notify.example/inbox", true);
    await until(() => siteNotifications.hosts.value.includes("notify.example"));

    await install("notify-off", "https://quiet.example/", false);
    await until(() => apps.byId("notify-off") !== null);
    assert.equal(siteNotifications.hosts.value.includes("quiet.example"), false);
    assert.equal(siteNotifications.hosts.value.includes("notify.example"), true);
  });

  it("shows a caught notification for an allowed app and drops one for a refused app", async () => {
    await install("notify-refused", "https://refused.example/", false);
    await emitSiteNotification({ origin: "https://notify.example", title: "A new message", body: "Hello", tag: "", at: Date.now(), app: "" });
    await until(() => notifications.items.value.some((item) => item.app === "notify-on" && item.title === "A new message"));
    const shown = notifications.items.value.find((item) => item.app === "notify-on");
    assert.equal(shown?.appName, "notify-on");
    assert.equal(shown?.text, "Hello");
    assert.equal(shown?.record?.id, "notify-on");

    const before = notifications.items.value.filter((item) => item.app === "notify-on").length;
    await emitSiteNotification({ origin: "https://refused.example", title: "Should not show", body: "No", tag: "", at: Date.now(), app: "" });
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(notifications.items.value.some((item) => item.app === "notify-refused"), false);
    assert.equal(notifications.items.value.filter((item) => item.app === "notify-on").length, before);
  });

  it("gives a companion page's notification to its app, and none while the app is in front", async () => {
    await install("notify-page", "https://elsewhere.example/", true);
    const of = () => notifications.items.value.filter((item) => item.app === "notify-page").length;
    const event = { origin: "https://notify.example", title: "From a page", body: "Hello", tag: "", at: Date.now(), app: "notify-page" };
    await emitSiteNotification(event);
    await until(() => of() === 1);
    lock.unlock();
    apps.launch("notify-page");
    await until(() => windows.front.value === apps.windowId("notify-page"));
    await emitSiteNotification(event);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(of(), 0);
  });

  it("opens the app from its notification, and clears what waited once the app is in front", async () => {
    const id = "notify-page";
    const of = () => notifications.items.value.filter((item) => item.app === id);
    const send = (/** @type {string} */ title) => emitSiteNotification({ origin: "https://notify.example", title, body: "Hello", tag: "", at: Date.now(), app: id });
    windows.close(apps.windowId(id));
    notifications.clear();
    await send("One");
    await send("Two");
    await until(() => of().length === 2);
    notifications.open(of()[0]);
    await until(() => windows.front.value === apps.windowId(id));
    await until(() => of().length === 0);
  });

  it("opens a companion page's notice at the place its tag names", async () => {
    const id = "notify-companion";
    const page = { entry: "https://chat.example/", script: "page.js", hosts: ["chat.example"], opens: "/chat/{tag}" };
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ ({
        ...base,
        id,
        kind: "light",
        name: id,
        entry: "https://chat.example/app/",
        version: "1.0.0",
        api: 10,
        uses: ["notifications", "page"],
        page,
      })),
      choice: { granted: ["notifications", "page"], refused: [], start: false, notifications: true },
    });
    await until(() => apps.byId(id) !== null);
    windows.close(apps.windowId(id));
    await emitSiteNotification({ origin: "https://chat.example", title: "Ana", body: "Hello", tag: "a/b c", at: Date.now(), app: id });
    await until(() => notifications.items.value.some((item) => item.app === id));
    const notice = notifications.items.value.find((item) => item.app === id);
    assert.ok(notice !== undefined);
    notifications.open(notice);
    await until(() => windows.list.value.some((win) => win.id === apps.windowId(id) && win.route === "/chat/a%2Fb%20c"));
    windows.close(apps.windowId(id));
  });

  it("does not count a companion page's message as the site's own", async () => {
    const before = hub.summary.value.latest;
    await emitSiteNotification({ origin: "https://notify.example", title: "Ana", body: "For Chats", tag: "", at: Date.now(), app: "notify-page" });
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.deepEqual(hub.summary.value.latest, before);
  });
});
