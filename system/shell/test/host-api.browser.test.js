import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import device from "../src/controllers/device.js";
import host from "../src/controllers/host-api.js";
import look from "../src/controllers/look.js";
import hostFiles from "../src/controllers/host-files.js";
import lock from "../src/controllers/lock.js";
import lockLook from "../src/controllers/lock-look.js";
import power from "../src/controllers/power.js";
import preferences from "../src/controllers/preferences.js";
import hostMedia from "../src/controllers/host-media.js";
import hostTerminal from "../src/controllers/host-terminal.js";
import mediaPicker from "../src/controllers/media-picker.js";
import photoModel from "../src/models/photo.js";
import notifications from "../src/controllers/notifications.js";
import computerSessions from "../src/controllers/computer-sessions.js";
import permissions from "../src/controllers/permissions.js";
import settings from "../src/controllers/settings.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";
import { refusal } from "../src/lib/host-api.js";
import { CLIENT_CODE } from "../src/lib/host-scripts.js";
import { backend } from "../src/lib/backend/index.js";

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

const lightApp = {
  id: "light-demo",
  kind: /** @type {const} */ ("light"),
  name: "Light Demo",
  description: "A Light app in a bundle.",
  icon: { name: "", url: "", file: "", text: "L", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: /** @type {("phone" | "desktop")[]} */ (["phone", "desktop"]),
  entry: "https://example.com/light-demo/",
  window: null,
  adapter: null,
  uses: ["system:battery", "notifications"],
  version: "1.0.0",
  lock: null,
  home: null,
  source: /** @type {const} */ ("catalogue"),
  tested: [],
};

/**
 * @param {string} id
 * @param {string[]} granted
 * @returns {import("../../backend/contract.ts").Installed}
 */
const hosted = (id, granted) => /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
  ...lightApp,
  id,
  name: id,
  granted,
  start: false,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
}));

/** @returns {import("../src/lib/frame.js").FrameElement} */
const fakeFrame = () => /** @type {import("../src/lib/frame.js").FrameElement} */ (/** @type {unknown} */ ({}));

/**
 * @param {unknown} reading
 * @param {unknown} value
 */
const setReading = (reading, value) => {
  const writable = /** @type {import("@lightstart/light/signals").Signal<{ value: unknown, error: string }>} */ (reading);
  writable.value = { value, error: "" };
};

describe("a Light app's window", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("shows the runs-on-carlOS card in a browser tab, and closes when uninstalled", async () => {
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (lightApp)), choice: { granted: ["system:battery", "notifications"], start: false, notifications: false } });
    await until(() => apps.byId("light-demo") !== null);
    assert.equal(apps.open("light-demo"), true);
    await opened().find('.fwin[data-app="app:light-demo"] carlos-app-site');
    const card = await opened().find('.fwin[data-app="app:light-demo"] carlos-app-site .outside-card');
    assert.match(card.textContent ?? "", /runs on carlOS/);

    await act("apps.uninstall", { id: "light-demo" });
    await until(() => document.querySelector('.fwin[data-app="app:light-demo"]') === null);
    assert.equal(document.querySelector('.fwin[data-app="app:light-demo"]'), null);
  });

  it("opens another app at a route from the front, and refuses from behind", async () => {
    const caller = { ...lightApp, id: "caller-demo", name: "Caller Demo", entry: "https://example.com/caller-demo/", uses: [], api: 2 };
    const target = { ...lightApp, id: "target-demo", name: "Target Demo", entry: "https://example.com/target-demo/", uses: [], api: 2 };
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (caller)), choice: { granted: [], start: false, notifications: false } });
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (target)), choice: { granted: [], start: false, notifications: false } });
    await until(() => apps.byId("caller-demo") !== null && apps.byId("target-demo") !== null);
    assert.equal(apps.open("caller-demo"), true);
    await until(() => windows.front.value === "app:caller-demo");
    const record = apps.byId("caller-demo");
    assert.ok(record !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {unknown[]} args */
    const ask = (id, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name: "apps.open", payload: args }));
    try {
      ask("r1", ["target-demo", "/photo/abc"]);
      await until(() => windows.list.value.some((win) => win.id === "app:target-demo" && win.route === "/photo/abc"));
      assert.equal(windows.front.value, "app:target-demo");
      ask("r2", ["target-demo", "/photo/def"]);
      await until(() => sent.some((message) => message.id === "r2" && message.kind === "response"));
      const refused = sent.find((message) => message.id === "r2");
      assert.equal(refused?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (refused?.error).message), /may open another app only while it is in front/);
      windows.focus("app:caller-demo");
      ask("r3", ["target-demo", "/photo/def"]);
      await until(() => windows.list.value.some((win) => win.id === "app:target-demo" && win.route === "/photo/def"));
      assert.equal(windows.front.value, "app:target-demo");
      windows.focus("app:caller-demo");
      ask("r4", ["settings", "/privacy"]);
      await until(() => sent.some((message) => message.id === "r4" && message.kind === "response"));
      assert.equal(sent.find((message) => message.id === "r4")?.ok, true);
      await until(() => settings.page.value === "privacy");
      assert.equal(windows.front.value, "settings");
    } finally {
      host.forget(record.id);
      windows.close("settings");
      windows.close("app:target-demo");
      windows.close("app:caller-demo");
      await act("apps.uninstall", { id: "target-demo" });
      await act("apps.uninstall", { id: "caller-demo" });
    }
  });

  it("starts a level 5 workout only from the front and tells its app only", async () => {
    const fit = { ...lightApp, id: "fit-demo", name: "Fit Demo", entry: "https://example.com/fit-demo/", uses: ["workout", "live"], api: 5 };
    const other = { ...lightApp, id: "other-demo", name: "Other Demo", entry: "https://example.com/other-demo/", uses: ["workout"], api: 5 };
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (fit)), choice: { granted: ["workout", "live"], refused: [], start: false, notifications: false } });
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (other)), choice: { granted: ["workout"], refused: [], start: false, notifications: false } });
    await until(() => apps.byId("fit-demo") !== null && apps.byId("other-demo") !== null);
    assert.equal(apps.open("fit-demo"), true);
    await until(() => windows.front.value === "app:fit-demo");
    const fitRecord = apps.byId("fit-demo");
    const otherRecord = apps.byId("other-demo");
    assert.ok(fitRecord !== null && otherRecord !== null);
    /** @type {Array<Record<string, unknown>>} */
    const fitSent = [];
    /** @type {Array<Record<string, unknown>>} */
    const otherSent = [];
    const fitSession = host.open(fitRecord, fakeFrame(), "https://example.com/", (message) => fitSent.push(/** @type {Record<string, unknown>} */ (message)));
    const otherSession = host.open(otherRecord, fakeFrame(), "https://example.com/", (message) => otherSent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {import("../../backend/contract.ts").Installed} record @param {{ token: string }} session @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (record, session, id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      ask(fitRecord, fitSession, "r1", "workout.start", [{ kind: "run" }]);
      await until(() => fitSent.some((message) => message.id === "r1" && message.kind === "response"));
      assert.equal(fitSent.find((message) => message.id === "r1")?.ok, true);
      const started = /** @type {{ id: string }} */ (fitSent.find((message) => message.id === "r1")?.value);
      ask(otherRecord, otherSession, "r2", "workout.start", [{ kind: "walk" }]);
      await until(() => otherSent.some((message) => message.id === "r2" && message.kind === "response"));
      const refused = otherSent.find((message) => message.id === "r2");
      assert.equal(refused?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (refused?.error).message), /may only start a workout while it is in front/);
      await until(() => host._workoutApp === "fit-demo");
      host._relayWorkout("workoutSample", { id: "w", at: 1, lat: 0, lon: 0, alt: 0, accuracy: 0, speed: 0, heading: 0 });
      assert.ok(fitSent.some((message) => message.kind === "event" && message.event === "workout.sample"));
      assert.equal(otherSent.some((message) => message.kind === "event" && message.event === "workout.sample"), false);

      const lockRecord = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({ ...lightApp, id: "lock-demo", kind: "lockscreen", name: "Lock Demo", uses: [], api: 5 }));
      /** @type {Array<Record<string, unknown>>} */
      const lockSent = [];
      const lockSession = host.open(lockRecord, fakeFrame(), "https://example.com/", (message) => lockSent.push(/** @type {Record<string, unknown>} */ (message)));
      /** @param {string} id @param {string} name @param {unknown[]} args */
      const lockAsk = (id, name, args) => host.accept(lockRecord.id, lockSession.token + JSON.stringify({ kind: "request", id, name, payload: args }));
      try {
        lockAsk("l1", "lock.workout", []);
        await until(() => lockSent.some((message) => message.id === "l1" && message.kind === "response"));
        const box = /** @type {{ app: string, appName: string, state: string }} */ (lockSent.find((message) => message.id === "l1")?.value);
        assert.equal(box.app, "fit-demo");
        assert.equal(box.appName, "Fit Demo");
        assert.equal(box.state, "recording");

        ask(fitRecord, fitSession, "r4", "live.set", [{ label: "Moved", text: "6,240 steps · 40 push-ups", action: { id: "count", label: "+20" } }]);
        await until(() => fitSent.some((message) => message.id === "r4" && message.kind === "response"));
        lockAsk("l2", "lock.live", []);
        await until(() => lockSent.some((message) => message.id === "l2" && message.kind === "response"));
        const lines = /** @type {Array<{ app: string, label: string, text: string, action?: { id: string, label: string } }>} */ (lockSent.find((message) => message.id === "l2")?.value);
        // Today's own Ready line may stand beside it: the app's line is found by its app.
        const fitLine = lines.find((line) => line.app === "fit-demo");
        assert.equal(fitLine?.label, "Moved");
        assert.deepEqual(fitLine?.action, { id: "count", label: "+20" });
        lockAsk("l3", "lock.live.action", ["fit-demo", "count"]);
        await until(() => fitSent.some((message) => message.kind === "event" && message.event === "live.action"));

        await lockLook.setPrivacy({ live: false });
        await until(() => host._liveValue(lockLook.privacy.value.live).length === 0);
        lockAsk("l4", "lock.live", []);
        await until(() => lockSent.some((message) => message.id === "l4" && message.kind === "response"));
        assert.deepEqual(lockSent.find((message) => message.id === "l4")?.value, []);
        notifications.notify({ app: "files", appName: "Files", title: "Copied", text: "3 files", record: apps.byId("files") });
        await lockLook.setPrivacy({ messages: "names" });
        await until(() => lockLook.privacy.value.messages === "names");
        lockAsk("l4n", "lock.live", []);
        await until(() => lockSent.some((message) => message.id === "l4n" && message.kind === "response"));
        assert.deepEqual(lockSent.find((message) => message.id === "l4n")?.value, [{ app: "files", appName: "Files", label: "Files", text: "Copied · 1 new" }]);
        await lockLook.setPrivacy({ messages: "count" });
        await until(() => lockLook.privacy.value.messages === "count");
        lockAsk("l4c", "lock.live", []);
        await until(() => lockSent.some((message) => message.id === "l4c" && message.kind === "response"));
        assert.deepEqual(lockSent.find((message) => message.id === "l4c")?.value, [{ app: "files", appName: "Files", label: "Files", text: "1 new" }]);
        notifications.clear();
        await lockLook.setPrivacy({ live: true });

        lockAsk("l5", "lock.workout.control", ["pause"]);
        await until(() => lockSent.some((message) => message.id === "l5" && message.kind === "response"));
        assert.equal(lockSent.find((message) => message.id === "l5")?.ok, true);
        await until(() => fitSent.some((message) => message.kind === "event" && message.event === "workout.control" && /** @type {Record<string, unknown>} */ (message.value)?.from === "lock"));
        lockAsk("l6", "lock.workout.control", ["end"]);
        await until(() => lockSent.some((message) => message.id === "l6" && message.kind === "response"));
        const refusedEnd = lockSent.find((message) => message.id === "l6");
        assert.equal(refusedEnd?.ok, false);
        assert.match(String(/** @type {Record<string, unknown>} */ (refusedEnd?.error).message), /pause, resume, lap/);
      } finally {
        host.forget(lockRecord.id);
      }

      ask(fitRecord, fitSession, "r3", "workout.end", [{ id: started.id }]);
      await until(() => fitSent.some((message) => message.id === "r3" && message.kind === "response"));
      assert.equal(fitSent.find((message) => message.id === "r3")?.ok, true);
    } finally {
      host.forget(fitRecord.id);
      host.forget(otherRecord.id);
      windows.close("app:fit-demo");
      windows.close("app:other-demo");
      await act("apps.uninstall", { id: "fit-demo" });
      await act("apps.uninstall", { id: "other-demo" });
    }
  });

  it("picks media through the seam, records the grants, and refuses the library without its permission", async () => {
    const app = { ...lightApp, id: "library-demo", name: "Library Demo", entry: "https://example.com/library-demo/", uses: [], api: 6 };
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (app)), choice: { granted: [], refused: [], start: false, notifications: false } });
    await until(() => apps.byId("library-demo") !== null);
    const record = apps.byId("library-demo");
    assert.ok(record !== null);
    const hash = "0123456789abcdef01234567";
    const previous = mediaPicker.pick;
    mediaPicker.pick = () => Promise.resolve({ items: [{ hash, kind: "image", mime: "image/png", name: "dunes.png", title: "Dunes", width: 1024, height: 768 }] });
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      ask("r1", "media.pick", [{}]);
      await until(() => sent.some((message) => message.id === "r1" && message.kind === "response"));
      const response = sent.find((message) => message.id === "r1");
      assert.equal(response?.ok, true);
      const picked = /** @type {{ items: Array<{ hash: string, url: string }> }} */ (response?.value);
      assert.equal(picked.items[0]?.hash, hash);
      assert.match(picked.items[0]?.url ?? "", /\/\.carlos\/media\/0123456789abcdef01234567$/);
      await until(() => (apps.byId("library-demo")?.media ?? []).includes(hash));
      assert.deepEqual(apps.byId("library-demo")?.media, [hash]);

      ask("r2", "library.list", []);
      await until(() => sent.some((message) => message.id === "r2" && message.kind === "response"));
      const refused = sent.find((message) => message.id === "r2");
      assert.equal(refused?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (refused?.error).message), /may not use library:read/);
      assert.equal(permissions.prompt.value, null, "an undeclared permission asks no one");
    } finally {
      mediaPicker.pick = previous;
      host.forget(record.id);
      await act("apps.uninstall", { id: "library-demo" });
    }
  });

  it("reads and writes a file inside an app's folder scope, and refuses another folder", async () => {
    const app = { ...lightApp, id: "video-demo", name: "Video Demo", entry: "https://example.com/video-demo/", uses: ["files:videos"], api: 6 };
    const older = { ...lightApp, id: "video-old", name: "Video Old", entry: "https://example.com/video-old/", uses: ["files:videos"], api: 5 };
    for (const entry of [app, older]) {
      await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (entry)), choice: { granted: ["files:videos"], refused: [], start: false, notifications: false } });
      await until(() => apps.byId(entry.id) !== null);
    }
    const record = apps.byId("video-demo");
    assert.ok(record !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      ask("f1", "files.read", [{ path: "Videos/Projects/demo/project.json" }]);
      await until(() => sent.some((message) => message.id === "f1" && message.kind === "response"));
      const read = sent.find((message) => message.id === "f1");
      assert.equal(read?.ok, true, JSON.stringify(read?.error));
      assert.match(String(/** @type {{ text: string }} */ (read?.value).text), /Demo project/);

      ask("f2", "files.write", [{ path: "Videos/Projects/demo/render.json", text: '{"ok":true}' }]);
      await until(() => sent.some((message) => message.id === "f2" && message.kind === "response"));
      assert.equal(sent.find((message) => message.id === "f2")?.ok, true);

      ask("f3", "files.read", [{ path: "Videos/Projects/demo/render.json" }]);
      await until(() => sent.some((message) => message.id === "f3" && message.kind === "response"));
      assert.equal(/** @type {{ text: string }} */ (sent.find((message) => message.id === "f3")?.value).text, '{"ok":true}');

      ask("f4", "files.stat", [{ path: "Videos/Projects/demo/render.json" }]);
      await until(() => sent.some((message) => message.id === "f4" && message.kind === "response"));
      assert.equal(/** @type {{ kind: string }} */ (sent.find((message) => message.id === "f4")?.value).kind, "file");

      ask("f5", "files.read", [{ path: "Pictures/Screenshot 2026-11-21 at 10.44.png" }]);
      await until(() => sent.some((message) => message.id === "f5" && message.kind === "response"));
      const refused = sent.find((message) => message.id === "f5");
      assert.equal(refused?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (refused?.error).message), /may not use Pictures\//);

      const oldRecord = apps.byId("video-old");
      assert.ok(oldRecord !== null);
      /** @type {Array<Record<string, unknown>>} */
      const oldSent = [];
      const oldSession = host.open(oldRecord, fakeFrame(), "https://example.com/", (message) => oldSent.push(/** @type {Record<string, unknown>} */ (message)));
      host.accept(oldRecord.id, oldSession.token + JSON.stringify({ kind: "request", id: "o1", name: "files.read", payload: [{ path: "Videos/Projects/demo/project.json" }] }));
      await until(() => oldSent.some((message) => message.id === "o1" && message.kind === "response"));
      const tooOld = oldSent.find((message) => message.id === "o1");
      assert.equal(tooOld?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (tooOld?.error).message), /must name api 6 to use files\.read/);
      host.forget(oldRecord.id);
    } finally {
      host.forget(record.id);
      for (const id of ["video-demo", "video-old"]) if (apps.byId(id) !== null) await act("apps.uninstall", { id });
    }
  });

  it("answers a refused method with an error and never runs it", async () => {
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const record = hosted("refused-demo", []);
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    let ran = 0;
    const original = notifications.notify;
    notifications.notify = () => {
      ran += 1;
      return "n";
    };
    try {
      host.accept(record.id, session.token + JSON.stringify({ kind: "request", id: "r1", name: "notify", payload: [{ title: "Hi" }] }));
      await until(() => sent.some((message) => message.kind === "response"));
      const response = sent.find((message) => message.kind === "response");
      assert.equal(response?.ok, false);
      const error = /** @type {Record<string, unknown>} */ (response?.error);
      assert.match(String(error.message), /may not use notifications/);
      assert.equal(ran, 0);
    } finally {
      notifications.notify = original;
      host.forget(record.id);
    }
  });

  it("answers false to page.open in a tab, where no companion page can run, and keeps none", async () => {
    const app = { ...lightApp, id: "page-demo", name: "Page Demo", entry: "https://example.com/page-demo/", uses: ["page"], api: 10, page: { entry: "https://example.com/", script: "page.js", hosts: ["example.com"] } };
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (app)), choice: { granted: ["page"], start: false, notifications: false } });
    await until(() => apps.byId("page-demo") !== null);
    const record = apps.byId("page-demo");
    assert.ok(record !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    try {
      host.accept(record.id, session.token + JSON.stringify({ kind: "request", id: "r1", name: "page.open", payload: [] }));
      await until(() => sent.some((message) => message.kind === "response"));
      const response = sent.find((message) => message.kind === "response");
      assert.equal(response?.ok, true, JSON.stringify(response));
      assert.equal(response?.value, false);
      assert.equal((preferences.saved.peek()?.pages ?? []).includes("page-demo"), false);
    } finally {
      host.forget(record.id);
    }
  });

  it("refuses Bluetooth to an app that did not declare it, with no prompt", async () => {
    const app = { ...lightApp, id: "nobt-demo", name: "No Bluetooth Demo", entry: "https://example.com/nobt-demo/", uses: [], api: 5 };
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (app)), choice: { granted: [], refused: [], start: false, notifications: false } });
    await until(() => apps.byId("nobt-demo") !== null);
    const record = apps.byId("nobt-demo");
    assert.ok(record !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    try {
      host.accept(record.id, session.token + JSON.stringify({ kind: "request", id: "r1", name: "bluetooth.devices", payload: [{}] }));
      await until(() => sent.some((message) => message.kind === "response"));
      const response = sent.find((message) => message.kind === "response");
      assert.equal(response?.ok, false);
      const error = /** @type {Record<string, unknown>} */ (response?.error);
      assert.match(String(error.message), /may not use bluetooth/);
      assert.equal(permissions.prompt.value, null, "no prompt is shown for an install permission");
    } finally {
      host.forget(record.id);
    }
  });

  it("carries a terminal's session to its owner", async () => {
    const record = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...lightApp,
      id: "terminal-demo",
      name: "Terminal Demo",
      entry: "https://example.com/terminal-demo/",
      uses: ["terminal"],
      system: true,
      api: 2,
      granted: ["terminal"],
      refused: [],
      start: false,
      notifications: false,
      addedAt: 0,
      updatedAt: 0,
    }));
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)),
      choice: { granted: ["terminal"], refused: [], start: false, notifications: false },
    });
    await until(() => apps.byId("terminal-demo") !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    /** @type {string[]} */
    const written = [];
    const previous = hostTerminal.api;
    hostTerminal.api = {
      status: () => ({ available: true, mode: "vm" }),
      open: () => "t1",
      write: (id, data) => {
        written.push(id + ":" + data);
      },
      resize: () => {},
      close: () => {},
    };
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      ask("r1", "terminal.open", [80, 24]);
      await until(() => sent.some((message) => message.id === "r1" && message.kind === "response"));
      assert.equal(sent.find((message) => message.id === "r1")?.value, "t1");
      hostTerminal.received({ id: "t1", kind: "data", data: "hello", status: 0 });
      await until(() => sent.some((message) => message.kind === "event" && message.event === "terminal.data"));
      assert.deepEqual(sent.find((message) => message.event === "terminal.data")?.value, { id: "t1", data: "hello" });
      ask("r2", "terminal.write", ["t1", "ls\n"]);
      await until(() => written.length === 1);
      assert.deepEqual(written, ["t1:ls\n"]);
      hostTerminal.received({ id: "t1", kind: "exit", data: "", status: 0 });
      await until(() => sent.some((message) => message.kind === "event" && message.event === "terminal.exit"));
      assert.deepEqual(sent.find((message) => message.event === "terminal.exit")?.value, { id: "t1", status: 0 });
      assert.equal(hostTerminal.attach(record.id, "t1"), false);
    } finally {
      hostTerminal.api = previous;
      host.forget(record.id);
      await act("apps.uninstall", { id: "terminal-demo" });
    }
  });

  it("answers a camera's list and photos' thumbnails through the host API", async () => {
    const record = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...hosted("media-demo", ["camera", "photos:read"]),
      uses: ["camera", "photos:read"],
      api: 2,
    }));
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)),
      choice: { granted: ["camera", "photos:read"], refused: [], start: false, notifications: false },
    });
    await until(() => apps.byId("media-demo") !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const cameras = { current: "ultrawide", cameras: [{ id: "ultrawide", label: "Ultrawide · 8 MP" }, { id: "macro", label: "Macro · 5 MP" }] };
    const thumbs = [{ name: "a.jpg", data: "data:image/jpeg;base64,AAA" }];
    const answered = [{ id: "a.jpg", data: "data:image/jpeg;base64,AAA" }];
    const previous = hostMedia.api;
    hostMedia.api = {
      cameras: () => cameras,
      selectCamera: () => cameras,
      cameraUrl: () => "",
      takePhoto: () => ({ path: "Pictures/a.jpg", preview: "" }),
      photoThumbs: () => thumbs,
      photoView: () => "",
    };
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      ask("r1", "camera.list", []);
      await until(() => sent.some((message) => message.id === "r1" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r1")?.value, cameras);
      ask("r2", "photos.thumbs", [["a.jpg"]]);
      await until(() => sent.some((message) => message.id === "r2" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r2")?.value, answered);
    } finally {
      hostMedia.api = previous;
      host.forget(record.id);
      await act("apps.uninstall", { id: "media-demo" });
    }
  });

  it("answers the person's files through the host API", async () => {
    const record = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...hosted("files-demo", ["files:all"]),
      uses: ["files:all"],
      system: true,
      api: 3,
    }));
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)),
      choice: { granted: ["files:all"], refused: [], start: false, notifications: false },
    });
    await until(() => apps.byId("files-demo") !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    /** @type {import("../../backend/contract.ts").Place[]} */
    const places = [{ id: "home", name: "Home", path: "" }];
    const listing = { path: "Downloads", entries: [] };
    const storage = { total: 1000, free: 400 };
    const previous = hostFiles.api;
    hostFiles.api = {
      places: () => places,
      listDir: () => listing,
      makeDir: () => listing,
      rename: () => listing,
      remove: () => listing,
      move: () => listing,
      copy: () => listing,
      readFile: () => ({ text: "" }),
      writeFile: () => true,
      stat: () => null,
      storage: () => storage,
      saveGame: () => true,
      loadGame: () => null,
      saveProgress: () => true,
      loadProgress: () => null,
    };
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      ask("r1", "files.places", []);
      await until(() => sent.some((message) => message.id === "r1" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r1")?.value, places);
      ask("r2", "files.list", ["Downloads"]);
      await until(() => sent.some((message) => message.id === "r2" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r2")?.value, listing);
      ask("r3", "files.storage", []);
      await until(() => sent.some((message) => message.id === "r3" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r3")?.value, storage);
      ask("r4", "files.move", [["Downloads/report.pdf"], "Documents"]);
      await until(() => sent.some((message) => message.id === "r4" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r4")?.value, listing);
      ask("r5", "files.copy", [["Downloads/report.pdf"], "Documents"]);
      await until(() => sent.some((message) => message.id === "r5" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "r5")?.value, listing);
    } finally {
      hostFiles.api = previous;
      host.forget(record.id);
      await act("apps.uninstall", { id: "files-demo" });
    }
  });

  it("tells a level 3 app when its window is paused and resumed", async () => {
    const record = { ...hosted("pause-demo", []), api: 3 };
    const wasLocked = lock.locked.value;
    const wasOn = power.screenOn.value;
    lock.locked.value = false;
    power.screenOn.value = true;
    windows.open("app:pause-demo", { name: "Pause Demo", width: 800, height: 600 });
    host.open(record, fakeFrame(), "https://example.com/", () => {});
    assert.equal(host._visible(record), true, "the window starts visible");
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const events = host._sessions.get(record.id)?.events;
    assert.ok(events?.paused !== undefined && events?.resumed !== undefined);
    /** @param {unknown} value */
    const heard = (value) => sent.push({ value });
    const stopPaused = events?.paused?.on(heard) ?? (() => {});
    const stopResumed = events?.resumed?.on(heard) ?? (() => {});
    try {
      windows.minimize("app:pause-demo");
      await until(() => sent.length === 1);
      assert.equal(sent[0]?.value, null);
      windows.focus("app:pause-demo");
      await until(() => sent.length === 2);
      assert.equal(sent[1]?.value, null);
    } finally {
      stopPaused();
      stopResumed();
      host.forget(record.id);
      windows.close("app:pause-demo");
      lock.locked.value = wasLocked;
      power.screenOn.value = wasOn;
    }
  });

  it("sends a followed value through the mirror when the shell's value changes", async () => {
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const record = hosted("mirror-demo", ["system:battery"]);
    assert.equal(refusal(record, "system.battery"), null, "the battery is granted");
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    assert.ok((host._sessions.get(record.id)?.stops.length ?? 0) >= 2, "the table and the mirror are listening");
    const mirrors = () => sent.filter((message) => message.kind === "mirror" && message.signal === "system.battery");
    try {
      host.accept(record.id, session.token + JSON.stringify({ kind: "hello", signal: "system.battery" }));
      await until(() => mirrors().length > 0);
      const before = mirrors().at(-1)?.value;
      const previous = typeof before === "object" && before !== null ? /** @type {Record<string, unknown>} */ (before) : null;
      const level = previous !== null && previous.level === 87 ? 88 : 87;
      setReading(device.readings.battery, { present: true, charging: "no", level });
      await until(() => {
        const value = mirrors().at(-1)?.value;
        return typeof value === "object" && value !== null && /** @type {Record<string, unknown>} */ (value).level === level;
      });
    } finally {
      host.forget(record.id);
    }
  });

  it("serves an app the system theme and sends it again when the theme changes", async () => {
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const record = { ...hosted("theme-demo", []), api: 2 };
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    const mirrors = () => sent.filter((message) => message.kind === "mirror" && message.signal === "system.theme");
    const before = look.visit.value;
    try {
      host.accept(record.id, session.token + JSON.stringify({ kind: "hello", signal: "system.theme" }));
      await until(() => mirrors().length > 0);
      const first = /** @type {Record<string, unknown>} */ (mirrors().at(-1)?.value);
      assert.equal(first.id, look.theme.value.id);
      assert.equal(first.scheme, look.theme.value.scheme);
      assert.equal(typeof /** @type {Record<string, unknown>} */ (first.roles).layer, "string", "the second colour's roles come too");
      assert.equal(typeof /** @type {Record<string, unknown>} */ (first.roles).layerText, "string");
      const next = first.id === "palette" ? "cobalt" : "palette";
      look.visit.value = { theme: next, layout: "" };
      await until(() => {
        const value = /** @type {Record<string, unknown>} */ (mirrors().at(-1)?.value);
        return value.id === next && value.id !== first.id;
      });
      const last = /** @type {{ roles: Record<string, string> }} */ (mirrors().at(-1)?.value);
      assert.equal(look.theme.value.roles.layer, last.roles.layer);
    } finally {
      look.visit.value = before;
      host.forget(record.id);
    }
  });

  it("gives an api-3 app its window and title, and neither to an api-2 app", async () => {
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const record = { ...hosted("window-demo", []), api: 3 };
    await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)), choice: { granted: [], start: false, notifications: false } });
    await until(() => apps.byId("window-demo") !== null);
    const previousWidth = system.width.value;
    const previousChoice = system.choice.value;
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    const mirrors = () => sent.filter((message) => message.kind === "mirror" && message.signal === "system.window");
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    try {
      system.choice.value = "phone";
      system.width.value = 360;
      host.accept(record.id, session.token + JSON.stringify({ kind: "hello", signal: "system.window" }));
      await until(() => mirrors().length > 0);
      const phone = /** @type {Record<string, unknown>} */ (mirrors().at(-1)?.value);
      assert.equal(phone.mode, "phone");
      assert.equal(phone.size, "compact");
      assert.equal(typeof phone.width, "number");
      assert.equal(typeof /** @type {Record<string, unknown>} */ (phone.input).touch, "boolean");

      system.choice.value = "desktop";
      system.width.value = 1440;
      windows.area.value = { width: 1440, height: 900 };
      windows.open("app:window-demo", { name: "Window Demo", width: 900, height: 700, minWidth: 420, minHeight: 260, resizable: true });
      const win = windows.list.value.find((entry) => entry.id === "app:window-demo");
      assert.ok(win !== undefined);
      await until(() => {
        const value = /** @type {Record<string, unknown>} */ (mirrors().at(-1)?.value);
        return value.mode === "desktop" && value.width === win.width;
      });
      const desktop = /** @type {Record<string, unknown>} */ (mirrors().at(-1)?.value);
      assert.equal(desktop.size, win.width < 1200 ? "medium" : "expanded");
      assert.equal(desktop.height, win.height);

      ask("t1", "window.setTitle", ["A new title"]);
      await until(() => sent.some((message) => message.id === "t1" && message.kind === "response"));
      assert.equal(sent.find((message) => message.id === "t1")?.ok, true);
      assert.equal(windows.list.value.find((win) => win.id === "app:window-demo")?.title, "A new title");
    } finally {
      system.width.value = previousWidth;
      system.choice.value = previousChoice;
      windows.close("app:window-demo");
      host.forget(record.id);
      await act("apps.uninstall", { id: "window-demo" });
    }

    /** @type {Array<Record<string, unknown>>} */
    const older = [];
    const olderRecord = { ...hosted("older-demo", []), api: 2 };
    const olderSession = host.open(olderRecord, fakeFrame(), "https://example.com/", (message) => older.push(/** @type {Record<string, unknown>} */ (message)));
    try {
      host.accept(olderRecord.id, olderSession.token + JSON.stringify({ kind: "hello", signal: "system.window" }));
      host.accept(olderRecord.id, olderSession.token + JSON.stringify({ kind: "request", id: "t1", name: "window.setTitle", payload: ["Nope"] }));
      await until(() => older.some((message) => message.id === "t1" && message.kind === "response"));
      assert.equal(older.some((message) => message.kind === "mirror" && message.signal === "system.window"), false);
      const response = older.find((message) => message.id === "t1");
      assert.equal(response?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (response?.error).message), /must name api 3/);
    } finally {
      host.forget(olderRecord.id);
    }
  });

  it("lists a model's rows to a framed app and relays a new row", async () => {
    const record = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...hosted("rows-demo", ["photos:read", "photos:write"]),
      uses: ["photos:read", "photos:write"],
      api: 2,
    }));
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)),
      choice: { granted: ["photos:read", "photos:write"], refused: [], start: false, notifications: false },
    });
    await until(() => apps.byId("rows-demo") !== null);
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {Record<string, unknown>} frame */
    const ask = (id, frame) => host.accept("rows-demo", session.token + JSON.stringify({ kind: "request", id, name: "stores.request", payload: [frame] }));
    /** @param {string} id */
    const answer = (id) => /** @type {Record<string, unknown>} */ (sent.find((message) => message.id === id && message.kind === "response")?.value);
    try {
      ask("q1", { kind: "request", id: "m1", name: "model", payload: { action: "MODEL:QUERY", model: "photo", payload: { opts: {} } } });
      await until(() => sent.some((message) => message.id === "q1"));
      const before = answer("q1");
      assert.equal(before?.ok, true);
      assert.ok(Array.isArray(/** @type {Record<string, unknown>} */ (before?.value)["rows"]));

      ask("q2", { kind: "request", id: "m2", name: "model", payload: { action: "MODEL:QUERY", model: "contact", payload: { opts: {} } } });
      await until(() => sent.some((message) => message.id === "q2"));
      const refused = answer("q2");
      assert.equal(refused?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (refused?.error).message), /does not give an app the contact rows/);

      const row = await photoModel.add({ name: "frame-test.jpg", takenAt: Date.now(), width: 1, height: 1 });
      await until(() => sent.some((message) => message.kind === "event" && message.event === "stores.event" && /** @type {Record<string, unknown>} */ (message.value)["model"] === "photo"));
      const change = /** @type {Record<string, unknown>} */ (sent.find((message) => message.event === "stores.event")?.value);
      assert.equal(change["action"], "add");
      assert.equal(/** @type {Record<string, unknown>} */ (change["row"])["id"], row.id);

      ask("q3", { kind: "request", id: "m3", name: "model", payload: { action: "MODEL:QUERY", model: "photo", payload: { opts: {} } } });
      await until(() => sent.some((message) => message.id === "q3"));
      const after = answer("q3");
      const rows = /** @type {Record<string, unknown>[]} */ (/** @type {Record<string, unknown>} */ (after?.value)["rows"]);
      assert.ok(rows.some((entry) => entry["id"] === row.id), "the new row is in the app's next query");
      await photoModel.remove(row.id);
    } finally {
      host.forget("rows-demo");
      await act("apps.uninstall", { id: "rows-demo" });
    }
  });

  it("serves computer.computers, sessions and transcript behind computer:sessions and relays the event", async () => {
    /** @type {import("@carlos/ai").HostSessionSummary} */
    const summary = {
      key: "claude-live",
      live: true,
      pid: 12,
      folder: "/home/me/app",
      project: "p1",
      projectName: "App",
      agent: "claude",
      harness: "claude-code",
      session: "live",
      device: "",
      state: "working",
      title: "Fix the tests",
      task: "",
      turns: 1,
      outcome: "",
      assistant: false,
      model: "Claude Code · Opus 4.5",
      costUsd: 0.1,
      contextUsed: 10,
      contextSize: 100,
      activity: "",
      activitySince: 0,
      lastActivity: "",
      startedMs: 1,
      updatedMs: 2,
      endedMs: 0,
      ended: false,
      approval: "ask",
    };
    /** @type {Array<{ method: string, target: string, text?: string, request?: unknown, mode?: string, page?: string, parent?: string, row?: string }>} */
    const actionCalls = [];
    let snapshotCount = 0;
    let rowsCount = 0;
    /** @type {import("@carlos/ai").HostSessions} */
    const client = {
      async snapshot() {
        snapshotCount += 1;
        return {
          computer: { name: "Studio" },
          sessions: [summary],
          requests: [],
          limits: [{ agent: "claude", fiveHour: { usedPercent: 44, resetsAt: 1797868800 }, sevenDay: { usedPercent: 24, resetsAt: 1798228800 }, updatedMs: 5 }],
          generatedMs: 10,
        };
      },
      async rows() {
        rowsCount += 1;
        return { revision: 1 + rowsCount, seq: 2 + rowsCount, rows: [], hasMore: false, lastRowId: "" };
      },
      async send(target, text) {
        actionCalls.push({ method: "send", target, text });
        return { delivered: true, queued: false, why: "" };
      },
      async answer(target, request) {
        actionCalls.push({ method: "answer", target, request });
        return { ok: true, why: "" };
      },
      async approval(target, mode) {
        actionCalls.push({ method: "approval", target, mode });
        return { ok: true, why: "" };
      },
      async suggest(target, text) {
        actionCalls.push({ method: "suggest", target, text });
        return [{ value: "/model", label: "/model", detail: "choose a model", confirm: "" }];
      },
      async command(target, text) {
        actionCalls.push({ method: "command", target, text });
        return { ok: true, why: "", said: "model set" };
      },
      async offers(target) {
        actionCalls.push({ method: "offers", target });
        return { settings: [{ id: "s1", title: "Title", value: "v", detail: "d", confirm: "" }], pages: [], actions: [] };
      },
      async page(target, page, parent) {
        actionCalls.push({ method: "page", target, page, parent });
        return { ok: true, why: "", title: "Settings", info: "Info", nodes: [] };
      },
      async item(target, page, row) {
        actionCalls.push({ method: "item", target, page, row });
        return { ok: true, why: "", title: "Row", detail: "D", kind: "text", text: "Hi", rows: [] };
      },
      async close() {},
      async start() {
        return { started: true, pid: 1, why: "" };
      },
    };
    const timers = new Map();
    let nextTimer = 0;
    computerSessions.use({
      pairings: async () => [{ id: "c1", url: "http://192.168.1.10:8765", hostKey: "aG9zdA==", hostName: "Studio", phoneId: "phone-1", pairedAt: "2026-12-20" }],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: {
        sessions: { read: async () => null, save: async () => {}, touch: async () => {} },
        rows: { read: async () => null, save: async () => {} },
      },
      timers: {
        setTimeout: (fn, ms) => {
          const id = ++nextTimer;
          timers.set(id, { fn, ms });
          return id;
        },
        clearTimeout: (id) => {
          timers.delete(id);
        },
        now: () => 100,
      },
    });
    const allowed = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...hosted("sessions-demo", ["computer:sessions"]),
      uses: ["computer:sessions"],
      api: 11,
    }));
    const refused = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...hosted("sessions-refused", []),
      uses: [],
      api: 9,
    }));
    for (const record of [allowed, refused]) {
      await act("apps.install", {
        app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (record)),
        choice: { granted: record.id === "sessions-demo" ? ["computer:sessions"] : [], refused: [], start: false, notifications: false },
      });
      await until(() => apps.byId(record.id) !== null);
    }
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(allowed, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(allowed.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    /** @type {Array<Record<string, unknown>>} */
    const refusedSent = [];
    const deniedSession = host.open(refused, fakeFrame(), "https://example.com/", (message) => refusedSent.push(/** @type {Record<string, unknown>} */ (message)));
    const originalLog = backend().log;
    /** @type {string[]} */
    const logs = [];
    backend().log = async (/** @type {string} */ _level, /** @type {string} */ text) => {
      logs.push(text);
    };
    try {
      host.accept(refused.id, deniedSession.token + JSON.stringify({ kind: "request", id: "d1", name: "computer.computers", payload: [] }));
      await until(() => refusedSent.some((message) => message.id === "d1" && message.kind === "response"));
      const denied = refusedSent.find((message) => message.id === "d1");
      assert.equal(denied?.ok, false);
      assert.match(String(/** @type {Record<string, unknown>} */ (denied?.error).message), /may not use computer:sessions/);

      ask("q1", "computer.computers", []);
      await until(() => sent.some((message) => message.id === "q1" && message.kind === "response"));
      const computers = /** @type {Array<Record<string, unknown>>} */ (sent.find((message) => message.id === "q1")?.value);
      assert.equal(computers[0]?.["id"], "c1");
      assert.equal(computers[0]?.["name"], "Studio");

      ask("q2", "computer.sessions", [{ computer: "c1" }]);
      await until(() => sent.some((message) => message.id === "q2" && message.kind === "response"));
      const snapshot = /** @type {{ computers: Array<{ id: string, online: boolean, sessions: Array<{ computer: string, key: string }>, requests: unknown[], limits: Array<{ agent: string, fiveHour: { usedPercent: number } }> }>, generatedMs: number }} */ (sent.find((message) => message.id === "q2")?.value);
      assert.equal(snapshot.computers.length, 1);
      assert.equal(snapshot.computers[0]?.online, true);
      assert.equal(snapshot.computers[0]?.sessions[0]?.computer, "c1");
      assert.equal(snapshot.computers[0]?.sessions[0]?.key, "claude-live");
      assert.equal(snapshot.computers[0]?.limits[0]?.agent, "claude");
      assert.equal(snapshot.computers[0]?.limits[0]?.fiveHour.usedPercent, 44);

      ask("q3", "computer.transcript", [{ computer: "c1", target: "claude-live", limit: 20 }]);
      await until(() => sent.some((message) => message.id === "q3" && message.kind === "response"));
      const transcript = /** @type {{ revision: number, seq: number, rows: unknown[] }} */ (sent.find((message) => message.id === "q3")?.value);
      assert.equal(transcript.revision, 2);
      assert.equal(transcript.seq, 3);
      assert.deepEqual(transcript.rows, []);

      const snapshotsBefore = snapshotCount;
      const rowsBefore = rowsCount;
      ask("q4", "computer.send", [{ computer: "c1", target: "claude-live", text: "Please fix it" }]);
      await until(() => sent.some((message) => message.id === "q4" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q4")?.value, { delivered: true, queued: false, why: "" });
      assert.deepEqual(actionCalls[0], { method: "send", target: "claude-live", text: "Please fix it" });
      assert.ok(snapshotCount > snapshotsBefore, "send refreshes the snapshot");
      assert.ok(rowsCount > rowsBefore, "send refreshes the session rows");

      const snapshotsBeforeAnswer = snapshotCount;
      const rowsBeforeAnswer = rowsCount;
      ask("q5", "computer.answer", [{ computer: "c1", target: "claude-live", id: "r1", choice: "Allow once" }]);
      await until(() => sent.some((message) => message.id === "q5" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q5")?.value, { ok: true, why: "" });
      assert.deepEqual(actionCalls[1], { method: "answer", target: "claude-live", request: { id: "r1", choice: "Allow once" } });
      assert.ok(snapshotCount > snapshotsBeforeAnswer, "answer refreshes the snapshot");
      assert.ok(rowsCount > rowsBeforeAnswer, "answer refreshes the session rows");

      ask("q7", "computer.approval", [{ computer: "c1", target: "claude-live", mode: "full" }]);
      await until(() => sent.some((message) => message.id === "q7" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q7")?.value, { ok: true, why: "" });
      assert.equal(actionCalls.at(-1)?.method, "approval");

      const snapshotsBeforeSuggest = snapshotCount;
      const rowsBeforeSuggest = rowsCount;
      ask("q8", "computer.suggest", [{ computer: "c1", target: "claude-live", text: "/mo" }]);
      await until(() => sent.some((message) => message.id === "q8" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q8")?.value, {
        items: [{ value: "/model", label: "/model", detail: "choose a model", confirm: "" }],
      });
      assert.equal(actionCalls.at(-1)?.method, "suggest");
      assert.equal(snapshotCount, snapshotsBeforeSuggest, "suggest requests no snapshot");
      assert.equal(rowsCount, rowsBeforeSuggest, "suggest requests no rows");

      ask("q9", "computer.command", [{ computer: "c1", target: "claude-live", text: "/model" }]);
      await until(() => sent.some((message) => message.id === "q9" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q9")?.value, { ok: true, why: "", said: "model set" });
      assert.equal(actionCalls.at(-1)?.method, "command");

      const snapshotsBeforeOffers = snapshotCount;
      const rowsBeforeOffers = rowsCount;
      ask("q10", "computer.offers", [{ computer: "c1", target: "claude-live" }]);
      await until(() => sent.some((message) => message.id === "q10" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q10")?.value, { settings: [{ id: "s1", title: "Title", value: "v", detail: "d", confirm: "" }], pages: [], actions: [] });
      assert.deepEqual(actionCalls.at(-1), { method: "offers", target: "claude-live" });
      assert.equal(snapshotCount, snapshotsBeforeOffers, "offers requests no snapshot");
      assert.equal(rowsCount, rowsBeforeOffers, "offers requests no rows");

      ask("q11", "computer.page", [{ computer: "c1", target: "claude-live", page: "settings" }]);
      await until(() => sent.some((message) => message.id === "q11" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q11")?.value, { ok: true, why: "", title: "Settings", info: "Info", nodes: [] });
      assert.deepEqual(actionCalls.at(-1), { method: "page", target: "claude-live", page: "settings", parent: undefined });

      ask("q12", "computer.item", [{ computer: "c1", target: "claude-live", page: "settings", row: "r1" }]);
      await until(() => sent.some((message) => message.id === "q12" && message.kind === "response"));
      assert.deepEqual(sent.find((message) => message.id === "q12")?.value, { ok: true, why: "", title: "Row", detail: "D", kind: "text", text: "Hi", rows: [] });
      assert.deepEqual(actionCalls.at(-1), { method: "item", target: "claude-live", page: "settings", row: "r1" });

      const invalidSend = "q6";
      host.accept(allowed.id, session.token + JSON.stringify({ kind: "request", id: invalidSend, name: "computer.send", payload: [{ computer: "c1", target: "claude-live", text: "" }] }));
      await until(() => sent.some((message) => message.id === invalidSend && message.kind === "response"));
      assert.equal(sent.find((message) => message.id === invalidSend)?.ok, false);
      assert.equal(
        logs.some((line) => /host sessions-demo: computer\.(computers|sessions|transcript)$/.test(line)),
        false,
        "successful session polls are not logged",
      );
      assert.ok(logs.some((line) => /host sessions-demo: computer\.(send|answer)$/.test(line)), "send and answer stay logged");
      assert.ok(logs.some((line) => line.startsWith("host sessions-demo: computer.send (")), "argument refusals still log");
      assert.ok(logs.some((line) => line.startsWith("host sessions-refused: computer.computers (")), "permission refusals still log");

      computerSessions.changed.value += 1;
      await until(() => sent.some((message) => message.kind === "event" && message.event === "computer.sessions"));
      assert.deepEqual(sent.find((message) => message.kind === "event" && message.event === "computer.sessions")?.value, { changed: true });
      assert.equal(refusedSent.some((message) => message.kind === "event" && message.event === "computer.sessions"), false, "an app without the permission does not hear it");
    } finally {
      backend().log = originalLog;
      host.forget(allowed.id);
      host.forget(refused.id);
      await computerSessions.forgetComputer("c1");
      computerSessions.deactivate();
      for (const id of ["sessions-demo", "sessions-refused"]) if (apps.byId(id) !== null) await act("apps.uninstall", { id });
    }
  });

  it("opens the newest waiting notice of an app from a home's line, else opens the app", async () => {
    const target = { ...lightApp, id: "notify-line", name: "Notify Line", entry: "https://example.com/notify-line/", uses: [], api: 2 };
    await act("apps.install", {
      app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (target)),
      choice: { granted: [], start: false, notifications: false },
    });
    await until(() => apps.byId("notify-line") !== null);
    const homeRecord = /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ ({
      ...lightApp,
      id: "home-line-test",
      kind: "home",
      name: "Home Line Test",
      entry: "bundle/",
      uses: [],
      api: 10,
      granted: [],
      start: false,
      notifications: false,
      addedAt: 0,
      updatedAt: 0,
    }));
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(homeRecord, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)));
    /** @param {string} id @param {unknown[]} args */
    const ask = (id, args) => host.accept(homeRecord.id, session.token + JSON.stringify({ kind: "request", id, name: "home.live.open", payload: args }));
    try {
      windows.close(apps.windowId(target.id));
      notifications.clear();
      notifications.notify({ app: target.id, appName: target.name, title: "Old", text: "One", onOpen: () => void apps.open(target.id, "/notice/old"), record: apps.byId(target.id) });
      notifications.notify({ app: target.id, appName: target.name, title: "New", text: "Two", onOpen: () => void apps.open(target.id, "/notice/new"), record: apps.byId(target.id) });
      ask("n1", [target.id]);
      await until(() => sent.some((message) => message.id === "n1" && message.kind === "response"));
      await until(() => windows.list.value.some((win) => win.id === apps.windowId(target.id) && win.route === "/notice/new"));
      assert.equal(notifications.items.value.some((item) => item.title === "New"), false, "the opened notice went");
      assert.equal(notifications.items.value.some((item) => item.title === "Old"), true, "the older one stays");

      windows.close(apps.windowId(target.id));
      notifications.clear();
      ask("n2", [target.id]);
      await until(() => sent.some((message) => message.id === "n2" && message.kind === "response"));
      await until(() => windows.list.value.some((win) => win.id === apps.windowId(target.id)));
      assert.equal(windows.list.value.find((win) => win.id === apps.windowId(target.id))?.route, undefined);
    } finally {
      host.forget(homeRecord.id);
      notifications.clear();
      windows.close(apps.windowId(target.id));
      await act("apps.uninstall", { id: target.id });
    }
  });

  it("carries a request and its response over window.carlos.port", async () => {
    const fake = new EventTarget();
    const api = /** @type {{ carlos: { port: { postMessage: (frame: unknown) => void, addEventListener: (type: string, fn: (event: { data: unknown }) => void) => void } } }} */ (/** @type {unknown} */ (fake));
    new Function("window", "CustomEvent", CLIENT_CODE)(fake, CustomEvent);
    /** @type {Array<Record<string, unknown>>} */
    const out = [];
    /** @type {Array<Record<string, unknown>>} */
    const incoming = [];
    fake.addEventListener("carlos-request", (event) => {
      const detail = /** @type {CustomEvent} */ (event).detail;
      if (typeof detail === "string") out.push(JSON.parse(detail));
    });
    api.carlos.port.addEventListener("message", (event) => incoming.push(/** @type {Record<string, unknown>} */ (event.data)));
    api.carlos.port.postMessage({ kind: "request", id: "p1", name: "app.info", payload: [] });
    await until(() => out.some((frame) => frame.id === "p1"));
    const request = out.find((frame) => frame.id === "p1");
    assert.deepEqual(request, { kind: "request", id: "p1", name: "app.info", payload: [] });
    fake.dispatchEvent(new CustomEvent("carlos-message", { detail: JSON.stringify({ kind: "response", id: "p1", ok: true, value: { carried: true } }) }));
    await until(() => incoming.some((frame) => frame.id === "p1"));
    const response = incoming.find((frame) => frame.id === "p1");
    assert.equal(response?.kind, "response");
    assert.deepEqual(response?.value, { carried: true });
  });
});
