import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CLIENT_CODE, hostScripts } from "../src/lib/host-scripts.js";
import {
  API_FLOOR,
  API_LEVEL,
  MAX_BODY,
  MAX_ROUTE,
  MAX_TITLE,
  MAX_TYPED,
  MAX_TERMINAL_DATA,
  MAX_TERMINAL_SIZE,
  MAX_CAMERA_ID,
  MAX_PHOTO_NAME,
  MAX_PHOTO_NAMES,
  MAX_PATH,
  MAX_FILE_NAME,
  MAX_FILE_BATCH,
  MAX_MEDIA_TRACKS,
  MAX_MEDIA_TRACK_ID,
  MAX_ALBUM_IDS,
  MAX_ALBUM_ID,
  MAX_WINDOW_TITLE,
  MAX_GAME_SAVE,
  MAX_TILE_TEXT,
  MAX_HANDLE,
  MAX_MESSAGE,
  LEVELS,
  METHOD_LEVELS,
  argumentError,
  capabilityOf,
  isMethod,
  levelOf,
  messageCode,
  newToken,
  pickRows,
  readChannelFrame,
  readGameProgress,
  readGameSave,
  readNotify,
  readTile,
  refusal,
} from "../src/lib/host-api.js";

/** @typedef {{ type: string, detail?: string }} FakeEvent */
/**
 * @typedef {{
 *   addEventListener: (type: string, fn: (event: FakeEvent) => void, capture?: boolean) => void,
 *   removeEventListener: (type: string, fn: (event: FakeEvent) => void, capture?: boolean) => void,
 *   dispatchEvent: (event: FakeEvent) => boolean,
 *   CustomEvent: typeof FakeCustomEvent,
 *   carlos?: ClientApi,
 * }} FakeWindow
 */
/**
 * @typedef {{
 *   present: boolean,
 *   ready: Promise<{ capabilities: string[] }>,
 *   can: (name: string) => boolean,
 *   request: (method: string, args?: unknown[]) => Promise<unknown>,
 *   on: (name: string, fn: (value: unknown) => void) => () => void,
 * }} ClientApi
 */

class FakeCustomEvent {
  /** @param {string} type @param {{ detail?: string }} [init] */
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** @returns {FakeWindow} */
const fakeWindow = () => {
  /** @type {Map<string, Set<(event: FakeEvent) => void>>} */
  const listeners = new Map();
  return {
    addEventListener: (type, fn) => {
      const set = listeners.get(type) ?? new Set();
      listeners.set(type, set);
      set.add(fn);
    },
    removeEventListener: (type, fn) => {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent: (event) => {
      for (const fn of [...(listeners.get(event.type) ?? [])]) fn(event);
      return true;
    },
    CustomEvent: FakeCustomEvent,
  };
};

const runClient = () => {
  /** @type {Record<string, unknown>[]} */
  const sent = [];
  const window = fakeWindow();
  window.addEventListener("carlos-request", (event) => {
    if (typeof event.detail === "string") sent.push(JSON.parse(event.detail));
  });
  new Function("window", "CustomEvent", CLIENT_CODE)(window, FakeCustomEvent);
  const client = window.carlos;
  assert.ok(client !== undefined);
  return { window, sent, client };
};

/** @param {FakeWindow} window @param {Record<string, unknown>} frame */
const respond = (window, frame) => {
  window.dispatchEvent(new FakeCustomEvent("carlos-message", { detail: JSON.stringify(frame) }));
};

describe("the host API's channel", () => {
  it("makes a 32-character hex token per frame", () => {
    const first = newToken();
    assert.match(first, /^[0-9a-f]{32}$/);
    assert.notEqual(first, newToken());
  });

  it("accepts only a token-prefixed, well-formed rpc frame", () => {
    const token = newToken();
    const request = { kind: "request", id: "7", name: "app.info", payload: [] };
    assert.deepEqual(readChannelFrame(token, token + JSON.stringify(request)), request);
    assert.equal(readChannelFrame(token, "not-the-token" + JSON.stringify(request)), null);
    assert.equal(readChannelFrame(token, token + "{bad"), null);
    assert.equal(readChannelFrame(token, token + JSON.stringify({ kind: "request", id: 7, name: "app.info" })), null);
    assert.equal(readChannelFrame(token, token + JSON.stringify({ kind: "request", id: "7", name: 7 })), null);
    assert.equal(readChannelFrame(token, token + JSON.stringify({ kind: "hello" })), null);
    assert.equal(readChannelFrame(token, token + JSON.stringify({ kind: "event" })), null);
    assert.equal(readChannelFrame(token, token + JSON.stringify({ kind: 7 })), null);
    assert.equal(readChannelFrame("", token + JSON.stringify(request)), null);
  });

  it("carries a hello and an event as frames too", () => {
    const token = newToken();
    const hello = { kind: "hello", signal: "lock.lines" };
    const event = { kind: "event", event: "lock.wake", value: null };
    assert.deepEqual(readChannelFrame(token, token + JSON.stringify(hello)), hello);
    assert.deepEqual(readChannelFrame(token, token + JSON.stringify(event)), event);
  });
});

describe("the host API's methods and capabilities", () => {
  it("lists only the methods it offers", () => {
    assert.equal(isMethod("app.info"), true);
    assert.equal(isMethod("system.battery"), true);
    assert.equal(isMethod("system.network"), true);
    assert.equal(isMethod("notify"), true);
    assert.equal(isMethod("lock.info"), true);
    assert.equal(isMethod("lock.lines"), true);
    assert.equal(isMethod("lock.glance"), true);
    assert.equal(isMethod("lock.unlock"), true);
    assert.equal(isMethod("lock.opened"), true);
    assert.equal(isMethod("lock.shown"), true);
    assert.equal(isMethod("terminal.status"), true);
    assert.equal(isMethod("terminal.open"), true);
    assert.equal(isMethod("camera.list"), true);
    assert.equal(isMethod("camera.select"), true);
    assert.equal(isMethod("camera.viewfinder"), true);
    assert.equal(isMethod("camera.take"), true);
    assert.equal(isMethod("photos.scan"), true);
    assert.equal(isMethod("photos.thumbs"), true);
    assert.equal(isMethod("photos.view"), true);
    assert.equal(isMethod("photos.delete"), true);
    assert.equal(isMethod("files.places"), true);
    assert.equal(isMethod("files.list"), true);
    assert.equal(isMethod("files.createFolder"), true);
    assert.equal(isMethod("files.rename"), true);
    assert.equal(isMethod("files.remove"), true);
    assert.equal(isMethod("files.move"), true);
    assert.equal(isMethod("files.copy"), true);
    assert.equal(isMethod("files.storage"), true);
    assert.equal(isMethod("games.save"), true);
    assert.equal(isMethod("games.load"), true);
    assert.equal(isMethod("games.progress"), true);
    assert.equal(isMethod("games.progressRead"), true);
    assert.equal(isMethod("tile.set"), true);
    assert.equal(isMethod("system.vibrate"), true);
    assert.equal(isMethod("media.play"), true);
    assert.equal(isMethod("media.toggle"), true);
    assert.equal(isMethod("media.next"), true);
    assert.equal(isMethod("media.previous"), true);
    assert.equal(isMethod("media.seek"), true);
    assert.equal(isMethod("media.shuffle"), true);
    assert.equal(isMethod("media.repeat"), true);
    assert.equal(isMethod("music.covers"), true);
    assert.equal(isMethod("music.scan"), true);
    assert.equal(isMethod("stores.request"), true);
    assert.equal(isMethod("people.create"), true);
    assert.equal(isMethod("people.update"), true);
    assert.equal(isMethod("people.remove"), true);
    assert.equal(isMethod("people.favorite"), true);
    assert.equal(isMethod("people.setMe"), true);
    assert.equal(isMethod("people.link"), true);
    assert.equal(isMethod("people.unlink"), true);
    assert.equal(isMethod("people.import"), true);
    assert.equal(isMethod("people.export"), true);
    assert.equal(isMethod("calls.place"), true);
    assert.equal(isMethod("calls.forget"), true);
    assert.equal(isMethod("messages.send"), true);
    assert.equal(isMethod("messages.markRead"), true);
    assert.equal(isMethod("messages.remove"), true);
    assert.equal(isMethod("messages.draft"), true);
    assert.equal(isMethod("files.read"), false);
    assert.equal(capabilityOf("app.info"), null);
    assert.equal(capabilityOf("system:battery"), null);
    assert.equal(capabilityOf("system.battery"), "system:battery");
    assert.equal(capabilityOf("system.network"), "system:network");
    assert.equal(capabilityOf("notify"), "notifications");
    assert.equal(capabilityOf("lock.info"), null);
    assert.equal(capabilityOf("lock.lines"), null);
    for (const method of ["terminal.status", "terminal.open", "terminal.attach", "terminal.write", "terminal.resize", "terminal.close"])
      assert.equal(capabilityOf(method), "terminal", method);
    for (const method of ["camera.list", "camera.select", "camera.viewfinder", "camera.take"]) assert.equal(capabilityOf(method), "camera", method);
    for (const method of ["photos.scan", "photos.thumbs", "photos.view"]) assert.equal(capabilityOf(method), "photos:read", method);
    assert.equal(capabilityOf("photos.delete"), "photos:write");
    for (const method of ["files.places", "files.list", "files.createFolder", "files.rename", "files.remove", "files.move", "files.copy", "files.storage"])
      assert.equal(capabilityOf(method), "files:all", method);
    for (const method of ["media.play", "media.toggle", "media.next", "media.previous", "media.seek", "media.shuffle", "media.repeat"])
      assert.equal(capabilityOf(method), "media", method);
    for (const method of ["music.covers", "music.scan"]) assert.equal(capabilityOf(method), "music:read", method);
    for (const method of ["games.save", "games.load"]) assert.equal(capabilityOf(method), "games:saves", method);
    assert.equal(capabilityOf("games.progress"), null);
    assert.equal(capabilityOf("games.progressRead"), null);
    assert.equal(capabilityOf("tile.set"), "tile");
    assert.equal(capabilityOf("system.vibrate"), "vibrate");
    assert.equal(capabilityOf("people.pick"), null);
    assert.equal(capabilityOf("people.rows"), "people:read");
    assert.equal(capabilityOf("people.save"), "people:write");
    assert.equal(capabilityOf("calls.dial"), null);
    assert.equal(capabilityOf("calls.report"), "calls:provide");
    assert.equal(capabilityOf("messages.compose"), null);
    assert.equal(capabilityOf("messages.deliver"), "messages:provide");
    for (const method of ["people.create", "people.update", "people.remove", "people.favorite", "people.setMe", "people.link", "people.unlink", "people.import", "people.importSim", "people.accounts", "people.addAccount", "people.removeAccount", "people.syncAccount", "people.export"])
      assert.equal(capabilityOf(method), "people:all", method);
    for (const method of ["calls.place", "calls.forget"]) assert.equal(capabilityOf(method), "calls:all", method);
    for (const method of ["messages.send", "messages.markRead", "messages.remove", "messages.draft"])
      assert.equal(capabilityOf(method), "messages:all", method);
  });

  it("gives every current method level 1 except the level 2 methods, and the level 3 ones, and refuses a newer level unless the app names it", () => {
    const level2 = new Set([
      "apps.open",
      "stores.request",
      "terminal.status",
      "terminal.open",
      "terminal.attach",
      "terminal.write",
      "terminal.resize",
      "terminal.close",
      "camera.list",
      "camera.select",
      "camera.viewfinder",
      "camera.take",
      "photos.scan",
      "photos.thumbs",
      "photos.view",
      "photos.delete",
      "files.places",
      "files.list",
      "files.createFolder",
      "files.rename",
      "files.remove",
      "files.storage",
      "media.play",
      "media.toggle",
      "media.next",
      "media.previous",
      "media.seek",
      "media.shuffle",
      "media.repeat",
      "music.covers",
      "music.scan",
    ]);
    const level3 = new Set(["window.setTitle", "files.move", "files.copy", "games.save", "games.load", "games.progress", "games.progressRead", "tile.set", "system.vibrate"]);
    const level4 = new Set([
      "people.pick",
      "people.rows",
      "people.save",
      "people.create",
      "people.update",
      "people.remove",
      "people.favorite",
      "people.setMe",
      "people.link",
      "people.unlink",
      "people.import",
      "people.importSim",
      "people.export",
      "people.accounts",
      "people.addAccount",
      "people.removeAccount",
      "people.syncAccount",
      "calls.dial",
      "calls.place",
      "calls.forget",
      "calls.report",
      "messages.compose",
      "messages.deliver",
      "messages.send",
      "messages.markRead",
      "messages.remove",
      "messages.draft",
    ]);
    assert.equal(API_LEVEL, 4);
    assert.equal(API_FLOOR, 1);
    for (const method of Object.keys(METHOD_LEVELS)) assert.equal(levelOf(method), level4.has(method) ? 4 : level3.has(method) ? 3 : level2.has(method) ? 2 : 1, method);
    assert.equal(refusal({ name: "Notes", api: 1 }, "apps.open"), "Notes must name api 2 to use apps.open");
    assert.equal(refusal({ name: "Notes", api: 2 }, "apps.open"), null);
    assert.equal(refusal({ name: "Notes" }, "apps.open"), "Notes must name api 2 to use apps.open");
    assert.equal(refusal({ name: "Terminal", api: 1 }, "terminal.open"), "Terminal must name api 2 to use terminal.open");
    assert.equal(refusal({ name: "Terminal", api: 2 }, "terminal.open"), null);
    const levels = { ...METHOD_LEVELS, notify: 2 };
    assert.equal(refusal({ name: "Notes", api: 1 }, "notify", levels), "Notes must name api 2 to use notify");
    assert.equal(refusal({ name: "Notes", api: 2 }, "notify", levels), null);
    assert.equal(refusal({ name: "Notes" }, "notify"), null, "an app that names no level is level 1");
    assert.equal(refusal({ name: "Notes", api: 2 }, "window.setTitle"), "Notes must name api 3 to use window.setTitle");
    assert.equal(refusal({ name: "Notes", api: 3 }, "window.setTitle"), null);
    assert.equal(refusal({ name: "Notes", api: 2 }, "games.save"), "Notes must name api 3 to use games.save");
    assert.equal(refusal({ name: "Notes", api: 3 }, "games.save"), null);
    for (const method of level4) {
      assert.equal(refusal({ name: "Notes", api: 3 }, method), "Notes must name api 4 to use " + method, method);
      assert.equal(refusal({ name: "Notes", api: 4 }, method), null, method);
    }
    assert.equal(LEVELS[3].released, "0.4.1");
    assert.equal(LEVELS[4].released, "0.5.0");
  });

  it("names a level for every method, and only the highest may be unreleased", () => {
    for (const method of Object.keys(METHOD_LEVELS)) {
      assert.equal(typeof LEVELS[levelOf(method)], "object", "no entry for " + method + "'s level");
    }
    const keys = Object.keys(LEVELS).map(Number);
    assert.equal(Math.max(...keys), API_LEVEL, "API_LEVEL is the highest key");
    const unreleased = keys.filter((level) => LEVELS[level].released === null);
    assert.ok(unreleased.length <= 1, "at most one level is unreleased");
    for (const level of unreleased) assert.equal(level, API_LEVEL, "only the highest level may be unreleased");
  });

  it("leaves capabilities to the broker and refuses an unknown method in plain words", () => {
    assert.equal(refusal({ name: "Notes" }, "system.battery"), null);
    assert.equal(refusal({ name: "Notes" }, "notify"), null);
    assert.equal(refusal({ name: "Notes" }, "app.info"), null);
    assert.equal(refusal({ name: "Notes" }, "steal"), "carlos does not offer steal");
  });

  it("keeps the lock's methods for a lockscreen and everything else for apps", () => {
    const notes = { name: "Notes", granted: [], kind: "light" };
    const mustache = { name: "Mustache", granted: [], kind: "lockscreen", api: 2 };
    assert.equal(refusal(notes, "lock.lines"), "Notes is not a lock screen");
    assert.equal(refusal(notes, "lock.unlock"), "Notes is not a lock screen");
    assert.equal(refusal(mustache, "system.battery"), "Mustache may only use the lock screen's methods");
    assert.equal(refusal(mustache, "notify"), "Mustache may only use the lock screen's methods");
    assert.equal(refusal(mustache, "apps.open"), "Mustache may only use the lock screen's methods");
    assert.equal(refusal(mustache, "app.info"), null);
    assert.equal(refusal(mustache, "lock.info"), null);
    assert.equal(refusal(mustache, "lock.glance"), null);
    assert.equal(refusal(mustache, "steal"), "carlos does not offer steal");
  });

  it("keeps the home's methods for a home, and a home out of everything else", () => {
    const home = { name: "Mustache", granted: [], kind: "home", api: 2 };
    const notes = { name: "Notes", granted: ["notifications"], kind: "light" };
    const lock = { name: "Glance", granted: [], kind: "lockscreen" };
    assert.equal(refusal(home, "home.apps"), null);
    assert.equal(refusal(home, "home.open"), null);
    assert.equal(refusal(home, "app.info"), null);
    assert.equal(refusal(home, "lock.lines"), "Mustache may only use the home's methods");
    assert.equal(refusal(home, "notify"), "Mustache may only use the home's methods");
    assert.equal(refusal(notes, "home.apps"), "Notes is not a home");
    assert.equal(refusal(home, "apps.open"), "Mustache may only use the home's methods");
    assert.equal(refusal(lock, "home.lines"), "Glance may only use the lock screen's methods");
  });

  it("keeps the keyboard's methods for a keyboard, and a keyboard out of everything else", () => {
    const board = { name: "Probe", granted: [], kind: "keyboard", api: 2 };
    const notes = { name: "Notes", granted: ["notifications"], kind: "light" };
    const home = { name: "Mustache", granted: [], kind: "home", api: 2 };
    for (const method of ["keyboard.info", "keyboard.field", "keyboard.type", "keyboard.key", "keyboard.height", "keyboard.shown", "app.info"])
      assert.equal(refusal(board, method), null, method);
    assert.equal(refusal(board, "notify"), "Probe may only use the keyboard's methods");
    assert.equal(refusal(board, "home.apps"), "Probe may only use the keyboard's methods");
    assert.equal(refusal(board, "system.network"), "Probe may only use the keyboard's methods");
    assert.equal(refusal(notes, "keyboard.type"), "Notes is not a keyboard");
    assert.equal(refusal(board, "apps.open"), "Probe may only use the keyboard's methods");
    assert.equal(refusal(home, "keyboard.type"), "Mustache may only use the home's methods");
  });

  it("checks what a keyboard types, presses and asks for", () => {
    assert.equal(argumentError("keyboard.type", ["a"]), null);
    assert.equal(argumentError("keyboard.type", ["olá "]), null);
    assert.equal(argumentError("keyboard.type", [""]), "keyboard.type takes text of 1 to " + String(MAX_TYPED) + " characters");
    assert.equal(argumentError("keyboard.type", ["x".repeat(MAX_TYPED + 1)]), "keyboard.type takes text of 1 to " + String(MAX_TYPED) + " characters");
    assert.equal(argumentError("keyboard.type", [7]), "keyboard.type takes text of 1 to " + String(MAX_TYPED) + " characters");
    assert.equal(argumentError("keyboard.key", ["Backspace"]), null);
    assert.equal(argumentError("keyboard.key", ["Enter"]), null);
    assert.equal(argumentError("keyboard.key", ["ArrowLeft"]), null);
    assert.equal(argumentError("keyboard.key", ["F12"]), "keyboard.key takes one of Backspace, Enter, ArrowLeft, ArrowRight");
    assert.equal(argumentError("keyboard.height", [280]), null);
    assert.equal(argumentError("keyboard.height", [-1]), "keyboard.height takes its height in pixels, 0 to 1000");
    assert.equal(argumentError("keyboard.height", ["280"]), "keyboard.height takes its height in pixels, 0 to 1000");
    assert.equal(argumentError("keyboard.shown", []), null);
  });

  it("lets home.open take one app id and nothing else", () => {
    assert.equal(argumentError("home.open", ["music"]), null);
    assert.equal(argumentError("home.open", []), "home.open takes an app's id");
    assert.equal(argumentError("home.open", ["../x"]), "home.open takes an app's id");
    assert.equal(argumentError("home.open", ["music", "files"]), "home.open takes an app's id");
    assert.equal(argumentError("home.apps", []), null);
  });

  it("lets apps.open take an app id and an optional route inside its origin", () => {
    const routeError = "apps.open's route is a path of at most " + String(MAX_ROUTE) + " characters";
    assert.equal(argumentError("apps.open", ["photos"]), null);
    assert.equal(argumentError("apps.open", ["photos", "/photo/abc"]), null);
    assert.equal(argumentError("apps.open", ["photos", "/photo/abc?size=large#top"]), null);
    assert.equal(argumentError("apps.open", ["photos", "/"]), null);
    assert.equal(argumentError("apps.open", []), "apps.open takes an app's id and an optional route");
    assert.equal(argumentError("apps.open", ["../photos"]), "apps.open takes an app's id and an optional route");
    assert.equal(argumentError("apps.open", ["photos", "photo/abc"]), routeError);
    assert.equal(argumentError("apps.open", ["photos", "//evil.example/"]), routeError);
    assert.equal(argumentError("apps.open", ["photos", "https://evil.example/"]), routeError);
    assert.equal(argumentError("apps.open", ["photos", "/" + "x".repeat(MAX_ROUTE)]), routeError);
    assert.equal(argumentError("apps.open", ["photos", "/a", "/b"]), "apps.open takes an app's id and an optional route");
    assert.equal(argumentError("apps.open", ["photos", 7]), routeError);
  });

  it("checks notify's one object, its title and its body", () => {
    assert.deepEqual(readNotify([{ title: " Hello ", body: "World" }]), { value: { title: "Hello", body: "World" } });
    assert.deepEqual(readNotify([{ title: "Hello" }]), { value: { title: "Hello", body: "" } });
    assert.deepEqual(readNotify([]), { error: "notify takes one object" });
    assert.deepEqual(readNotify([{ title: "Hello" }, { title: "Again" }]), { error: "notify takes one object" });
    assert.deepEqual(readNotify(["Hello"]), { error: "notify takes one object" });
    assert.deepEqual(readNotify([{ title: 7 }]), { error: "notify needs a title" });
    assert.deepEqual(readNotify([{ title: "   " }]), { error: "notify needs a title" });
    assert.deepEqual(readNotify([{ title: "x".repeat(MAX_TITLE + 1) }]), { error: "the title is longer than " + String(MAX_TITLE) + " characters" });
    assert.deepEqual(readNotify([{ title: "Hello", body: 7 }]), { error: "notify's body must be text" });
    assert.deepEqual(readNotify([{ title: "Hello", body: "x".repeat(MAX_BODY + 1) }]), { error: "the body is longer than " + String(MAX_BODY) + " characters" });
  });

  it("checks the terminal's sessions, sizes and text", () => {
    const sizeError = "1 to " + String(MAX_TERMINAL_SIZE);
    assert.equal(argumentError("terminal.status", []), null);
    assert.equal(argumentError("terminal.status", [1]), "terminal.status takes no arguments");
    assert.equal(argumentError("terminal.open", [80, 24]), null);
    assert.equal(argumentError("terminal.open", [1, MAX_TERMINAL_SIZE]), null);
    assert.equal(argumentError("terminal.open", [0, 24]), "terminal.open takes a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.open", [80, MAX_TERMINAL_SIZE + 1]), "terminal.open takes a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.open", [80.5, 24]), "terminal.open takes a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.open", ["80", 24]), "terminal.open takes a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.open", [80]), "terminal.open takes a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.attach", ["t1"]), null);
    assert.equal(argumentError("terminal.attach", []), "terminal.attach takes a session id");
    assert.equal(argumentError("terminal.attach", [7]), "terminal.attach takes a session id");
    assert.equal(argumentError("terminal.attach", ["nope"]), "terminal.attach takes a session id");
    assert.equal(argumentError("terminal.write", ["t1", "ls\n"]), null);
    assert.equal(argumentError("terminal.write", ["t1", "x".repeat(MAX_TERMINAL_DATA)]), null);
    assert.equal(argumentError("terminal.write", ["t1", "x".repeat(MAX_TERMINAL_DATA + 1)]), "terminal.write takes a session id and text of at most " + String(MAX_TERMINAL_DATA) + " characters");
    assert.equal(argumentError("terminal.write", ["t1", 7]), "terminal.write takes a session id and text of at most " + String(MAX_TERMINAL_DATA) + " characters");
    assert.equal(argumentError("terminal.write", ["t1"]), "terminal.write takes a session id and text of at most " + String(MAX_TERMINAL_DATA) + " characters");
    assert.equal(argumentError("terminal.resize", ["t1", 80, 24]), null);
    assert.equal(argumentError("terminal.resize", ["t1", 0, 24]), "terminal.resize takes a session id, a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.resize", ["t1", 80]), "terminal.resize takes a session id, a column count and a row count, " + sizeError);
    assert.equal(argumentError("terminal.close", ["t1"]), null);
    assert.equal(argumentError("terminal.close", []), "terminal.close takes a session id");
  });

  it("checks the camera's id and the photos' names", () => {
    assert.equal(argumentError("camera.list", []), null);
    assert.equal(argumentError("camera.viewfinder", []), null);
    assert.equal(argumentError("camera.take", []), null);
    assert.equal(argumentError("camera.select", ["ultrawide"]), null);
    assert.equal(argumentError("camera.select", ["x".repeat(MAX_CAMERA_ID)]), null);
    assert.equal(argumentError("camera.select", [""]), "camera.select takes a camera id of 1 to " + String(MAX_CAMERA_ID) + " characters");
    assert.equal(argumentError("camera.select", ["x".repeat(MAX_CAMERA_ID + 1)]), "camera.select takes a camera id of 1 to " + String(MAX_CAMERA_ID) + " characters");
    assert.equal(argumentError("camera.select", [7]), "camera.select takes a camera id of 1 to " + String(MAX_CAMERA_ID) + " characters");
    assert.equal(argumentError("camera.select", []), "camera.select takes a camera id of 1 to " + String(MAX_CAMERA_ID) + " characters");

    const nameError = "takes a photo's name of 1 to " + String(MAX_PHOTO_NAME) + " characters, without / or ..";
    assert.equal(argumentError("photos.scan", []), null);
    assert.equal(argumentError("photos.view", ["IMG_20260101_120000.jpg"]), null);
    assert.equal(argumentError("photos.view", [""]), "photos.view " + nameError);
    assert.equal(argumentError("photos.view", ["x".repeat(MAX_PHOTO_NAME + 1)]), "photos.view " + nameError);
    assert.equal(argumentError("photos.view", ["../secret.jpg"]), "photos.view " + nameError);
    assert.equal(argumentError("photos.view", ["folder/photo.jpg"]), "photos.view " + nameError);
    assert.equal(argumentError("photos.view", [7]), "photos.view " + nameError);
    assert.equal(argumentError("photos.delete", ["photo.jpg"]), null);
    assert.equal(argumentError("photos.delete", ["a/../b.jpg"]), "photos.delete " + nameError);
    assert.equal(argumentError("photos.delete", [7]), "photos.delete " + nameError);

    assert.equal(argumentError("photos.thumbs", [["a.jpg", "b.jpg"]]), null);
    assert.equal(argumentError("photos.thumbs", [["x".repeat(MAX_PHOTO_NAME)]]), null);
    assert.equal(argumentError("photos.thumbs", [[]]), "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters without / or ..");
    assert.equal(argumentError("photos.thumbs", [["a.jpg", "../b.jpg"]]), "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters without / or ..");
    assert.equal(argumentError("photos.thumbs", [["folder/b.jpg"]]), "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters without / or ..");
    assert.equal(argumentError("photos.thumbs", [Array.from({ length: MAX_PHOTO_NAMES + 1 }, (_, i) => i + ".jpg")]), "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters without / or ..");
    assert.equal(argumentError("photos.thumbs", ["a.jpg"]), "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters without / or ..");
  });

  it("checks a game's save, progress and live tile, and the vibration's effect", () => {
    assert.equal(argumentError("games.save", [{ deal: 3 }]), null);
    assert.equal(argumentError("games.save", ["x".repeat(MAX_GAME_SAVE - 2)]), null);
    assert.equal(argumentError("games.save", []), "games.save takes one JSON value");
    assert.equal(argumentError("games.save", [1, 2]), "games.save takes one JSON value");
    assert.equal(argumentError("games.save", ["x".repeat(MAX_GAME_SAVE)]), "the save is longer than " + String(MAX_GAME_SAVE) + " characters");
    assert.deepEqual(readGameSave([{ won: 2 }]), { value: '{"won":2}' });
    assert.equal(argumentError("games.load", []), null);
    assert.equal(argumentError("games.load", [1]), "games.load takes no arguments");
    assert.equal(argumentError("games.progressRead", []), null);
    assert.equal(argumentError("games.progressRead", [1]), "games.progressRead takes no arguments");

    assert.equal(argumentError("games.progress", [{ done: 2, total: 3 }]), null);
    assert.equal(argumentError("games.progress", [{ done: 2, total: 3, best: "2:14" }]), null);
    assert.equal(argumentError("games.progress", []), "games.progress takes one object");
    assert.equal(argumentError("games.progress", [{ done: -1, total: 3 }]), "games.progress needs done as a whole number from 0");
    assert.equal(argumentError("games.progress", [{ done: 1 }]), "games.progress needs total as a whole number from 0");
    assert.equal(argumentError("games.progress", [{ done: 1, total: 2, best: 3 }]), "games.progress's best must be text");
    assert.deepEqual(readGameProgress([{ done: 1, total: 2, best: "1:02" }]), { value: '{"done":1,"total":2,"best":"1:02"}' });

    assert.equal(argumentError("tile.set", [{ text: "12 won" }]), null);
    assert.equal(argumentError("tile.set", [{ eyebrow: "Solitaire", text: "12 won", sub: "3 games" }]), null);
    assert.equal(argumentError("tile.set", [{ text: "x".repeat(MAX_TILE_TEXT) }]), null);
    assert.equal(argumentError("tile.set", [null]), null);
    assert.equal(argumentError("tile.set", []), "tile.set takes one object or null");
    assert.equal(argumentError("tile.set", [1]), "tile.set takes one object or null");
    assert.equal(argumentError("tile.set", [{}]), "tile.set needs text");
    assert.equal(argumentError("tile.set", [{ text: 3 }]), "tile.set needs text");
    assert.equal(argumentError("tile.set", [{ eyebrow: 3, text: "x" }]), "tile.set's eyebrow must be text");
    assert.equal(argumentError("tile.set", [{ text: "x", sub: 3 }]), "tile.set's sub must be text");
    assert.equal(argumentError("tile.set", [{ text: "x".repeat(MAX_TILE_TEXT + 1) }]), "each tile string is at most " + String(MAX_TILE_TEXT) + " characters");
    assert.deepEqual(readTile([{ eyebrow: "Solitaire", text: "12 won" }]), { value: { eyebrow: "Solitaire", text: "12 won", sub: "" } });
    assert.deepEqual(readTile([null]), { value: null });

    assert.equal(argumentError("system.vibrate", ["tap"]), null);
    assert.equal(argumentError("system.vibrate", ["drop"]), null);
    assert.equal(argumentError("system.vibrate", ["win"]), null);
    assert.equal(argumentError("system.vibrate", ["buzz"]), "system.vibrate takes one of tap, drop, win");
    assert.equal(argumentError("system.vibrate", []), "system.vibrate takes one of tap, drop, win");
  });

  it("checks the files' paths and names", () => {
    /** @param {string} method @returns {string} */
    const pathError = (method) => method + " takes a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
    const namePart = "a name of 1 to " + String(MAX_FILE_NAME) + " characters, without / or NUL, not . or ..";
    const renameError = "files.rename takes a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL, and " + namePart;
    assert.equal(argumentError("files.places", []), null);
    assert.equal(argumentError("files.storage", []), null);
    for (const method of ["files.list", "files.createFolder", "files.remove"]) {
      assert.equal(argumentError(method, [""]), null, method);
      assert.equal(argumentError(method, ["Downloads/report.pdf"]), null, method);
      assert.equal(argumentError(method, ["x".repeat(MAX_PATH)]), null, method);
      assert.equal(argumentError(method, ["/etc/passwd"]), pathError(method), method);
      assert.equal(argumentError(method, ["x".repeat(MAX_PATH + 1)]), pathError(method), method);
      assert.equal(argumentError(method, ["a\u0000b"]), pathError(method), method);
      assert.equal(argumentError(method, [7]), pathError(method), method);
      assert.equal(argumentError(method, []), pathError(method), method);
    }
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", "renamed.pdf"]), null);
    assert.equal(argumentError("files.rename", ["", "x".repeat(MAX_FILE_NAME)]), null);
    assert.equal(argumentError("files.rename", ["/etc/passwd", "renamed.pdf"]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", ""]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", "."]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", ".."]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", "a/b"]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", "x".repeat(MAX_FILE_NAME + 1)]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", "a\u0000b"]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf"]), renameError);
    assert.equal(argumentError("files.rename", ["Downloads/report.pdf", "renamed.pdf", "again"]), renameError);

    /** @param {string} method @returns {string} */
    const batchError = (method) =>
      method + " takes 1 to " + String(MAX_FILE_BATCH) + " paths, each 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL, and a folder path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
    for (const method of ["files.move", "files.copy"]) {
      assert.equal(argumentError(method, [["Downloads/report.pdf"], ""]), null, method);
      assert.equal(argumentError(method, [["Downloads/report.pdf", "Photos"], "Photos"]), null, method);
      assert.equal(argumentError(method, [["x".repeat(MAX_PATH)], "Downloads"]), null, method);
      assert.equal(argumentError(method, [Array.from({ length: MAX_FILE_BATCH }, (_, i) => "f" + i), "Downloads"]), null, method);
      assert.equal(argumentError(method, [["Downloads/report.pdf"]]), batchError(method), method);
      assert.equal(argumentError(method, [[], "Downloads"]), batchError(method), method);
      assert.equal(argumentError(method, [[""], "Downloads"]), batchError(method), method);
      assert.equal(argumentError(method, [["/etc/passwd"], "Downloads"]), batchError(method), method);
      assert.equal(argumentError(method, [["a\u0000b"], "Downloads"]), batchError(method), method);
      assert.equal(argumentError(method, [Array.from({ length: MAX_FILE_BATCH + 1 }, (_, i) => "f" + i), "Downloads"]), batchError(method), method);
      assert.equal(argumentError(method, ["Downloads/report.pdf", "Downloads"]), batchError(method), method);
      assert.equal(argumentError(method, [["Downloads/report.pdf"], "/etc"]), batchError(method), method);
      assert.equal(argumentError(method, [["Downloads/report.pdf"], "x".repeat(MAX_PATH + 1)]), batchError(method), method);
      assert.equal(argumentError(method, [["Downloads/report.pdf"], "Downloads", "again"]), batchError(method), method);
    }
  });

  it("checks the player's queue, index, seek and switches", () => {
    const idsError = "media.play takes 1 to " + String(MAX_MEDIA_TRACKS) + " track ids, each 1 to " + String(MAX_MEDIA_TRACK_ID) + " characters, and an index";
    assert.equal(argumentError("media.play", [["a", "b"], 0]), null);
    assert.equal(argumentError("media.play", [["x".repeat(MAX_MEDIA_TRACK_ID)], 0]), null);
    assert.equal(argumentError("media.play", [["a", "b"], 1]), null);
    assert.equal(argumentError("media.play", [[], 0]), idsError);
    assert.equal(argumentError("media.play", [["a"], -1]), "media.play's index is a whole number from 0 to 0");
    assert.equal(argumentError("media.play", [["a", "b"], 2]), "media.play's index is a whole number from 0 to 1");
    assert.equal(argumentError("media.play", [["a", "b"], 0.5]), "media.play's index is a whole number from 0 to 1");
    assert.equal(argumentError("media.play", [["a", "b"], "0"]), "media.play's index is a whole number from 0 to 1");
    assert.equal(argumentError("media.play", [["a", "b"]]), idsError);
    assert.equal(argumentError("media.play", [[""], 0]), idsError);
    assert.equal(argumentError("media.play", [["x".repeat(MAX_MEDIA_TRACK_ID + 1)], 0]), idsError);
    assert.equal(argumentError("media.play", [Array.from({ length: MAX_MEDIA_TRACKS + 1 }, (_, i) => String(i)), 0]), idsError);
    assert.equal(argumentError("media.play", ["a", 0]), idsError);
    assert.equal(argumentError("media.seek", [0]), null);
    assert.equal(argumentError("media.seek", [0.5]), null);
    assert.equal(argumentError("media.seek", [1]), null);
    assert.equal(argumentError("media.seek", [-0.1]), "media.seek takes a ratio from 0 to 1");
    assert.equal(argumentError("media.seek", [1.1]), "media.seek takes a ratio from 0 to 1");
    assert.equal(argumentError("media.seek", ["0.5"]), "media.seek takes a ratio from 0 to 1");
    assert.equal(argumentError("media.shuffle", [true]), null);
    assert.equal(argumentError("media.shuffle", [false]), null);
    assert.equal(argumentError("media.shuffle", [1]), "media.shuffle takes a boolean");
    assert.equal(argumentError("media.repeat", [true]), null);
    assert.equal(argumentError("media.repeat", []), "media.repeat takes a boolean");
    assert.equal(argumentError("media.toggle", []), null);
    assert.equal(argumentError("media.next", []), null);
    assert.equal(argumentError("media.previous", [1]), "media.previous takes no arguments");
    assert.equal(argumentError("music.scan", []), null);
    assert.equal(argumentError("music.covers", [["a", "b"]]), null);
    assert.equal(argumentError("music.covers", [["x".repeat(MAX_ALBUM_ID)]]), null);
    assert.equal(argumentError("music.covers", [[]]), "music.covers takes 1 to " + String(MAX_ALBUM_IDS) + " album ids, each 1 to " + String(MAX_ALBUM_ID) + " characters");
    assert.equal(argumentError("music.covers", [[""]]), "music.covers takes 1 to " + String(MAX_ALBUM_IDS) + " album ids, each 1 to " + String(MAX_ALBUM_ID) + " characters");
    assert.equal(argumentError("music.covers", [[7]]), "music.covers takes 1 to " + String(MAX_ALBUM_IDS) + " album ids, each 1 to " + String(MAX_ALBUM_ID) + " characters");
    assert.equal(argumentError("music.covers", [Array.from({ length: MAX_ALBUM_IDS + 1 }, (_, i) => String(i))]), "music.covers takes 1 to " + String(MAX_ALBUM_IDS) + " album ids, each 1 to " + String(MAX_ALBUM_ID) + " characters");
  });

  it("checks window.setTitle's one title", () => {
    assert.equal(argumentError("window.setTitle", ["A new title"]), null);
    assert.equal(argumentError("window.setTitle", ["x".repeat(MAX_WINDOW_TITLE)]), null);
    assert.equal(argumentError("window.setTitle", [""]), "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters");
    assert.equal(argumentError("window.setTitle", ["   "]), "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters");
    assert.equal(argumentError("window.setTitle", ["x".repeat(MAX_WINDOW_TITLE + 1)]), "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters");
    assert.equal(argumentError("window.setTitle", [7]), "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters");
    assert.equal(argumentError("window.setTitle", []), "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters");
    assert.equal(argumentError("window.setTitle", ["a", "b"]), "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters");
  });

  it("checks the people, calls and messages of level 4, and returns only the fields the sheet gave", () => {
    assert.equal(argumentError("people.pick", [{ fields: ["name", "tels"], multiple: true }]), null);
    assert.equal(argumentError("people.pick", [{}]), null);
    assert.equal(argumentError("people.pick", []), "people.pick takes one object");
    assert.equal(argumentError("people.pick", [{ fields: ["name", "photo"] }]), "people.pick's fields are any of name, tels, emails");
    assert.equal(argumentError("people.pick", [{ multiple: "yes" }]), "people.pick's multiple must be a boolean");
    assert.equal(argumentError("people.rows", []), null);
    assert.equal(argumentError("people.rows", [1]), "people.rows takes no arguments");
    assert.equal(argumentError("people.save", [{ name: "Ana", tels: ["+5511"], emails: ["ana@example.com"] }]), null);
    assert.equal(argumentError("people.save", []), "people.save takes one object");
    assert.equal(argumentError("people.save", [{ name: "Ana", tels: [7] }]), "people.save's tels are at most " + String(8) + " strings");
    assert.equal(argumentError("calls.dial", [{ handle: "+5511" }]), null);
    assert.equal(argumentError("calls.dial", []), "calls.dial takes one object");
    assert.equal(argumentError("calls.dial", [{ handle: "" }]), "calls.dial needs a handle of 1 to 300 characters");
    assert.equal(argumentError("calls.report", [{ id: "c1", handle: "+5511", direction: "in", state: "ringing" }]), null);
    assert.equal(argumentError("calls.report", [{ id: "c1", handle: "+5511", direction: "up", state: "ringing" }]), "calls.report's direction is in or out");
    assert.equal(argumentError("calls.report", [{ id: "c1", handle: "+5511", direction: "in", state: "sleeping" }]), "calls.report's state is one of ringing, dialing, active, held, ended");
    assert.equal(argumentError("messages.compose", [{ to: "+5511", text: "Hi" }]), null);
    assert.equal(argumentError("messages.compose", []), "messages.compose takes one object");
    assert.equal(argumentError("messages.deliver", [{ id: "m1", handle: "ana", text: "Hi", at: 1 }]), null);
    assert.equal(argumentError("messages.deliver", [{ id: "m1", handle: "ana", text: "Hi" }]), null);
    assert.equal(argumentError("messages.deliver", [{ handle: "ana", text: "Hi" }]), "messages.deliver needs an id");

    assert.equal(argumentError("people.create", [{ name: "Ana", tels: [{ value: "+5511", label: "mobile" }] }]), null);
    assert.equal(argumentError("people.create", [{ name: "Ana" }]), null);
    assert.equal(argumentError("people.create", []), "people.create takes one object");
    assert.equal(argumentError("people.create", [{ name: 7 }]), "people.create's name is text of at most " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.create", [{ name: "Ana", tels: [{ value: 7 }] }]), "people.create's tels each need a value of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.create", [{ name: "Ana", emails: [{ value: "a@example.com", label: 7 }] }]), "people.create's emails labels are text of at most " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.create", [{ name: "Ana", favorite: "yes" }]), "people.create's favorite must be a boolean");
    assert.equal(argumentError("people.update", [{ id: "p1", name: "Ana" }]), null);
    assert.equal(argumentError("people.update", [{ name: "Ana" }]), "people.update needs an id of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.update", [{ id: "p1", tels: [{ value: "+5511", label: "home" }], favorite: true }]), null);
    assert.equal(argumentError("people.remove", [{ id: "p1" }]), null);
    assert.equal(argumentError("people.remove", [{}]), "people.remove needs id of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.favorite", [{ id: "p1", on: true }]), null);
    assert.equal(argumentError("people.favorite", [{ id: "p1", on: "yes" }]), "people.favorite's on must be a boolean");
    assert.equal(argumentError("people.setMe", [{ id: "p1" }]), null);
    assert.equal(argumentError("people.setMe", [{ id: null }]), null);
    assert.equal(argumentError("people.setMe", [{}]), null);
    assert.equal(argumentError("people.link", [{ a: "p1", b: "p2" }]), null);
    assert.equal(argumentError("people.link", [{ a: "p1" }]), "people.link needs b of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.unlink", [{ person: "p1", record: "r1" }]), null);
    assert.equal(argumentError("people.unlink", [{ person: "", record: "r1" }]), null);
    assert.equal(argumentError("people.import", [{ path: "Downloads/contacts.vcf" }]), null);
    assert.equal(argumentError("people.import", [{ path: "/contacts.vcf" }]), "people.import needs a path of 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL");
    assert.equal(argumentError("people.importSim", []), null);
    assert.equal(argumentError("people.importSim", [{}]), "people.importSim takes no arguments");
    assert.equal(argumentError("people.accounts", []), null);
    assert.equal(argumentError("people.accounts", [{}]), "people.accounts takes no arguments");
    assert.equal(argumentError("people.addAccount", [{ url: "https://cloud.example.com", username: "ana", password: "s3cret" }]), null);
    assert.equal(argumentError("people.addAccount", [{}]), "people.addAccount needs a server URL of 1 to " + String(MAX_PATH) + " characters");
    assert.equal(argumentError("people.addAccount", [{ url: "https://cloud.example.com", username: "ana", password: "" }]), "people.addAccount's password is text of 1 to 512 characters");
    assert.equal(argumentError("people.removeAccount", [{ id: "carddav-1" }]), null);
    assert.equal(argumentError("people.removeAccount", [{}]), "people.removeAccount needs id of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("people.syncAccount", [{ id: "carddav-1" }]), null);
    assert.equal(argumentError("people.export", [{ id: "p1" }]), null);
    assert.equal(argumentError("calls.place", [{ handle: "+5511" }]), null);
    assert.equal(argumentError("calls.place", [{ handle: "" }]), "calls.place needs a handle of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("calls.forget", [{ id: "c1" }]), null);
    assert.equal(argumentError("calls.forget", [{}]), null);
    assert.equal(argumentError("messages.send", [{ conversation: "+5511", text: "Hi" }]), null);
    assert.equal(argumentError("messages.send", [{ handle: "+5511", text: "Hi" }]), null);
    assert.equal(argumentError("messages.send", [{ text: "Hi" }]), "messages.send needs a conversation or a handle");
    assert.equal(argumentError("messages.send", [{ conversation: "+5511" }]), "messages.send's text is text of at most " + String(MAX_MESSAGE) + " characters");
    assert.equal(argumentError("messages.markRead", [{ conversation: "+5511" }]), null);
    assert.equal(argumentError("messages.markRead", [{}]), "messages.markRead needs a conversation of 1 to " + String(MAX_HANDLE) + " characters");
    assert.equal(argumentError("messages.remove", [{ conversation: "+5511" }]), null);
    assert.equal(argumentError("messages.remove", []), "messages.remove takes one object");
    assert.equal(argumentError("messages.draft", [{ conversation: "+5511", text: "Hi" }]), null);
    assert.equal(argumentError("messages.draft", [{ conversation: "+5511", text: 7 }]), "messages.draft's text is text of at most " + String(MAX_MESSAGE) + " characters");

    const picked = [
      { name: "Ana", tels: ["+5511"], emails: ["ana@example.com"] },
      { name: "Bea", tels: ["+5522"], emails: ["bea@example.com"] },
    ];
    assert.deepEqual(pickRows(picked, ["name", "tels"]), [{ name: "Ana", tels: ["+5511"] }, { name: "Bea", tels: ["+5522"] }]);
    assert.deepEqual(pickRows(picked, ["name", "emails"]), [{ name: "Ana", emails: ["ana@example.com"] }, { name: "Bea", emails: ["bea@example.com"] }]);
    assert.deepEqual(pickRows([], ["name"]), []);
  });

  it("lets every other method take no arguments", () => {
    assert.equal(argumentError("app.info", []), null);
    assert.equal(argumentError("system.battery", [1]), "system.battery takes no arguments");
    assert.equal(argumentError("notify", [{ title: "Hello" }]), null);
    assert.equal(argumentError("notify", []), "notify takes one object");
    assert.equal(argumentError("lock.info", []), null);
    assert.equal(argumentError("lock.unlock", [1]), "lock.unlock takes no arguments");
  });
});

describe("the host API's generated code", () => {
  it("builds content scripts on the app's origin only", () => {
    const token = newToken();
    const scripts = hostScripts("http://notes.apps.localhost:8471/", token);
    assert.equal(scripts.length, 1);
    const script = /** @type {Record<string, unknown>} */ (scripts[0]);
    assert.equal(script["runAt"], "document-start");
    assert.equal(script["allFrames"], false);
    assert.deepEqual(script["urlPatterns"], ["http://notes.apps.localhost:8471/*"]);
    assert.deepEqual(hostScripts("not a url", token), []);
  });

  it("writes a frame as a JSON-string CustomEvent", () => {
    const code = messageCode({ kind: "response", id: "3", ok: true, value: { level: 40 } });
    assert.match(code, /carlos-message/);
    assert.match(code, /\\"kind\\":\\"response\\"/);
    assert.match(code, /\\"level\\":40/);
  });
});

describe("the client in the app's main world", () => {
  it("answers ready with app.info, and can() after it", async () => {
    const { window, sent, client } = runClient();
    assert.equal(client.present, true);
    assert.deepEqual(sent[0], { kind: "request", id: "1", name: "app.info", payload: [] });
    respond(window, { kind: "response", id: sent[0]["id"], ok: true, value: { id: "notes", name: "Notes", version: "1", capabilities: ["system:battery"] } });
    await client.ready;
    assert.equal(client.can("system:battery"), true);
    assert.equal(client.can("notifications"), false);
  });

  it("matches a request's id and ignores another id", async () => {
    const { window, sent, client } = runClient();
    respond(window, { kind: "response", id: sent[0]["id"], ok: true, value: { capabilities: [] } });
    await client.ready;
    const pending = client.request("system.battery");
    const request = sent[1];
    let settled = false;
    void pending.then(() => { settled = true; });
    respond(window, { kind: "response", id: "wrong", ok: true, value: "wrong" });
    await tick();
    assert.equal(settled, false);
    respond(window, { kind: "response", id: request["id"], ok: true, value: { level: 42 } });
    assert.deepEqual(await pending, { level: 42 });
  });

  it("rejects with the refusal's text", async () => {
    const { window, sent, client } = runClient();
    respond(window, { kind: "response", id: sent[0]["id"], ok: true, value: { capabilities: [] } });
    await client.ready;
    const pending = client.request("notify", [{ title: "Hi" }]);
    const request = sent[1];
    respond(window, { kind: "response", id: request["id"], ok: false, error: { name: "Error", message: "Notes may not use notifications" } });
    await assert.rejects(pending, /Notes may not use notifications/);
  });

  it("lets on() say hello for a mirrored value, hears it, and unsubscribes", async () => {
    const { window, sent, client } = runClient();
    respond(window, { kind: "response", id: sent[0]["id"], ok: true, value: { capabilities: ["system:battery"] } });
    await client.ready;
    /** @type {unknown[]} */
    const seen = [];
    const off = client.on("system.battery", (value) => seen.push(value));
    assert.deepEqual(sent[1], { kind: "hello", signal: "system.battery" });
    respond(window, { kind: "mirror", signal: "system.battery", value: { level: 50 } });
    await tick();
    assert.deepEqual(seen, [{ level: 50 }]);
    respond(window, { kind: "mirror", signal: "system.battery", value: { level: 60 } });
    assert.deepEqual(seen, [{ level: 50 }, { level: 60 }]);
    off();
    respond(window, { kind: "mirror", signal: "system.battery", value: { level: 70 } });
    assert.deepEqual(seen, [{ level: 50 }, { level: 60 }]);
  });

  it("says hello to the lock's lines once and hears them change", async () => {
    const { window, sent, client } = runClient();
    respond(window, { kind: "response", id: sent[0]["id"], ok: true, value: { capabilities: [] } });
    await client.ready;
    /** @type {unknown[]} */
    const seen = [];
    const off = client.on("lock.lines", (value) => seen.push(value));
    assert.deepEqual(sent[1], { kind: "hello", signal: "lock.lines" });
    client.on("lock.lines", () => {});
    assert.equal(sent.length, 2, "a second follower does not say hello again");
    respond(window, { kind: "mirror", signal: "lock.lines", value: [{ kind: "messages", label: "Messages", text: "2 new", detail: "" }] });
    await tick();
    assert.equal(seen.length, 1);
    respond(window, { kind: "mirror", signal: "lock.lines", value: [] });
    assert.deepEqual(seen, [[{ kind: "messages", label: "Messages", text: "2 new", detail: "" }], []]);
    off();
  });
});
