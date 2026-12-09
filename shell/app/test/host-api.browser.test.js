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
import power from "../src/controllers/power.js";
import hostMedia from "../src/controllers/host-media.js";
import hostTerminal from "../src/controllers/host-terminal.js";
import photoModel from "../src/models/photo.js";
import notifications from "../src/controllers/notifications.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";
import { refusal } from "../src/lib/host-api.js";
import { CLIENT_CODE } from "../src/lib/host-scripts.js";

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
 * @returns {import("../../contract.ts").Installed}
 */
const hosted = (id, granted) => /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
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
    } finally {
      host.forget(record.id);
      windows.close("app:target-demo");
      windows.close("app:caller-demo");
      await act("apps.uninstall", { id: "target-demo" });
      await act("apps.uninstall", { id: "caller-demo" });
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

  it("carries a terminal's session to its owner", async () => {
    const record = /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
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
    const record = /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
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
    const record = /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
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
    /** @type {import("../../contract.ts").Place[]} */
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
    const record = /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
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
