/**
 * @file The channel between an installed Light app and the shell (ARCHITECTURE.md, "The host API").
 * The app dispatches `carlos-request` CustomEvents carrying `@lightstart/rpc` frames; a
 * document-start content script in an isolated world holds a per-frame token and relays each one
 * through the console; the shell answers, mirrors a value or relays an event by running a script
 * code that dispatches `carlos-message`. This module builds the pieces of code, reads
 * token-prefixed frames, and holds the method and capability tables. The arguments themselves are
 * checked here too, so no app value reaches the backend unchecked.
 */

export const REQUEST_EVENT = "carlos-request";
export const MESSAGE_EVENT = "carlos-message";

export const MAX_TITLE = 120;
export const MAX_BODY = 300;
export const MAX_ROUTE = 300;
export const MAX_TERMINAL_DATA = 65536;
export const MAX_TERMINAL_SIZE = 1000;
export const MAX_CAMERA_ID = 100;
export const MAX_PHOTO_NAME = 255;
export const MAX_PHOTO_NAMES = 60;
export const MAX_PATH = 4096;
export const MAX_FILE_NAME = 255;
export const MAX_FILE_BATCH = 500;
/** The most bytes `files.read` answers as text. */
export const MAX_FILE_READ_TEXT = 8 * 1024 * 1024;
/** The most bytes `files.read` answers as base64 data. */
export const MAX_FILE_READ_BYTES = 16 * 1024 * 1024;
/** The most bytes one `files.write` may write. */
export const MAX_FILE_WRITE = 16 * 1024 * 1024;
/** The permission each scoped folder needs, and the folder it covers. */
export const FILE_SCOPES = Object.freeze({
  "files:pictures": "Pictures",
  "files:downloads": "Downloads",
  "files:videos": "Videos",
  "files:music": "Music",
  "files:documents": "Documents",
});
/** The level the folder-scoped files permissions were added at. */
export const FILE_SCOPES_LEVEL = 6;
export const MAX_MEDIA_TRACKS = 1000;
export const MAX_MEDIA_TRACK_ID = 200;
export const MAX_ALBUM_IDS = 60;
export const MAX_ALBUM_ID = 200;
export const MAX_WINDOW_TITLE = 200;
export const MAX_GAME_SAVE = 256 * 1024;
export const MAX_TILE_TEXT = 60;
export const MAX_HANDLE = 300;
export const MAX_FIELD = 40;
export const MAX_FIELDS = 8;
export const MAX_MESSAGE = 4096;
export const MAX_WORKOUT_TITLE = 60;
export const MAX_FIGURE = 40;
export const MAX_FIGURES = 4;
export const MAX_ANNOUNCE = 80;
export const MAX_LIVE_LABEL = 24;
export const MAX_LIVE_TEXT = 60;
export const MAX_LIVE_ACTION = 24;
export const MAX_LIVE_ACTION_LABEL = 12;
export const MAX_BLUETOOTH_SERVICES = 32;
export const MAX_BLUETOOTH_NAME = 248;
export const MAX_BLUETOOTH_VALUE = 700;
export const MAX_MEDIA_PICK = 50;
export const MAX_MEDIA_HASHES = 2000;
export const MAX_LIBRARY_QUERY = 200;
export const MAX_LIBRARY_LIMIT = 200;
export const MAX_LIBRARY_TITLE = 200;
export const MAX_LIBRARY_TAG = 40;
export const MAX_LIBRARY_TAGS = 32;
export const MAX_LIBRARY_NOTES = 10000;
export const MAX_LIBRARY_THUMBS = 60;
export const MAX_CONTRIBUTED = 200;
export const MAX_CONTRIBUTED_ID = 80;
export const MAX_CONTRIBUTED_TITLE = 120;
export const MAX_CONTRIBUTED_NOTE = 280;
/** The longest paired-computer id, session target or row cursor an app may name. */
export const MAX_COMPUTER_ID = 100;
export const MAX_SESSION_TARGET = 300;
export const MAX_SESSION_CURSOR = 300;
/** The most transcript rows one `computer.transcript` call may ask for. */
export const MAX_SESSION_LIMIT = 200;
/** The longest session request id, choice or answer label an app may name. */
export const MAX_SESSION_ID = 300;
/** The longest text a `computer.send` message or answer may carry. */
export const MAX_SESSION_TEXT = 16000;
/** The longest choice or answer text an app may send. */
export const MAX_SESSION_CHOICE = 300;
/** The longest question text in an answer entry. */
export const MAX_SESSION_QUESTION = 2000;
/** The most answers one `computer.answer` may carry, and labels per answer. */
export const MAX_SESSION_ANSWERS = 50;
export const MAX_SESSION_LABELS = 32;
/** One message to an app's companion page, as JSON. */
export const MAX_PAGE_MESSAGE = 1024 * 1024;
/** The approval modes a `computer.approval` call may set. */
export const APPROVAL_MODES = Object.freeze(["ask", "auto", "plan", "full"]);
/** Maximum length of an `owner.confirm` action in UTF-8 bytes. */
export const MAX_CONFIRM_ACTION = 160;

/** The kinds of asset the media picker and the library hold. */
export const MEDIA_KINDS = Object.freeze(["image", "video", "audio"]);

/** A library hash: SHA-256 hex cut to 24 characters, the name the library uses. */
export const MEDIA_HASH = /^[0-9a-f]{24}$/;

/** The directions and states an app's call report may name. */
export const CALL_DIRECTIONS = Object.freeze(["in", "out"]);
export const CALL_STATES = Object.freeze(["ringing", "dialing", "active", "held", "ended"]);

/** The kinds of workout an app may start. */
export const WORKOUT_KINDS = Object.freeze(["run", "walk", "ride", "strength", "other"]);

/** The controls a lock or a home may give a running workout: ending stays the app's own. */
export const WORKOUT_CONTROLS = Object.freeze(["pause", "resume", "lap"]);

/** The sound a screen recording may take. */
export const CAPTURE_AUDIO = Object.freeze(["none", "mic", "system"]);

/** The highest app API level carlOS serves. */
export const API_LEVEL = 10;
/** The lowest app API level the catalogue accepts. */
export const API_FLOOR = 1;

/**
 * The carlOS API levels: the release each came with and what it added. A level that has shipped
 * never changes; `released` is null for the level still being added to.
 * @type {Readonly<Record<number, { released: string | null, summary: string }>>}
 */
export const LEVELS = Object.freeze({
  1: Object.freeze({
    released: "0.3.5",
    summary: "The app's info, battery and network, notifications, the lock, home and keyboard contracts.",
  }),
  2: Object.freeze({
    released: "0.4.0",
    summary: "Opening apps, terminal, camera, photos and files, the person's data as rows, sleep's window and resumed, the system's player and the music library, the system's theme.",
  }),
  3: Object.freeze({
    released: "0.4.1",
    summary: "The window: its mode, size class, size and input; its title. Moving and copying files and folders. A game's save and progress, signed so an edited one is noticed, the live tile, vibration, and the app's pause and resume.",
  }),
  4: Object.freeze({
    released: "0.5.0",
    summary: "People, calls and messages: the system's picker, dialer and composer; people as rows; an app's own people, calls and messages as providers.",
  }),
  5: Object.freeze({
    released: "0.6.0",
    summary: "Fitness: a workout that keeps running with the screen off, the route, steps, a heart-rate sensor, the app's live state and the shared fitness record. Apps use a Bluetooth device with the `bluetooth` use through the carlOS `bluetooth.*` API or the `navigator.bluetooth` layer over it: carlOS shows its own picker, and a request from an app that did not declare it is refused silently.",
  }),
  6: Object.freeze({
    released: "0.6.5",
    summary: "The media library: the system's picker, and the library as rows for apps the person allows. The screen: a screenshot, and one screen recording at a time with its sound, state and event. Media: a video's sound re-encoded to AAC through the backend. Tasks: an app's tasks contributed to Tasks, and the person's ticks relayed to it.",
  }),
  7: Object.freeze({
    released: "0.6.7",
    summary: "Carlos in an app: the assistant tells an app when he acts in it for a task. And keyboard.key takes every key of a PC keyboard (Tab, Escape, Delete, Insert, Home, End, the page keys, the four arrows, F1 to F12) with an optional second argument of modifiers ({ ctrl, alt, shift, meta }); one argument works as before.",
  }),
  8: Object.freeze({
    released: "0.6.10",
    summary: "Fullscreen and keeping the screen on, for any app (a game, a presentation, a workout).",
  }),
  9: Object.freeze({
    released: "0.6.12",
    summary: "Your paired computers' agent sessions: the computers, their sessions, a live session's transcript rows, sending a message, answering an open request and changing a session's approval mode, behind the asked `computer:sessions` permission, and starting a session or the assistant behind the asked `computer:start` permission.",
  }),
  10: Object.freeze({
    released: null,
    summary: "A foreground app can ask the owner to confirm one action. A companion page: a site the app's record names, kept in a hidden frame with a script of the app's bundle in it, and the messages between the two. A home's notification line opens the newest waiting notice of its app.",
  }),
});

const NATIVE_LOCK_METHODS = Object.freeze({
  "lock.unlock": null,
  "lock.opened": null,
  "lock.shown": null,
});

/**
 * Every method an app may call, and the capability it needs from the app's `granted` list
 * (null when it needs none).
 * @type {Readonly<Record<string, string | null>>}
 */
export const CAPABILITIES = Object.freeze({
  "app.info": null,
  "apps.open": null,
  "system.battery": "system:battery",
  "system.network": "system:network",
  "notify": "notifications",
  "lock.info": null,
  "lock.lines": null,
  "lock.glance": null,
  ...NATIVE_LOCK_METHODS,
  "lock.music": null,
  "lock.music.toggle": null,
  "lock.music.next": null,
  "lock.music.previous": null,
  "lock.workout": null,
  "lock.workout.control": null,
  "lock.live": null,
  "lock.live.action": null,
  "home.info": null,
  "home.lines": null,
  "home.apps": null,
  "home.music": null,
  "home.music.toggle": null,
  "home.music.next": null,
  "home.music.previous": null,
  "home.workout": null,
  "home.workout.control": null,
  "home.live": null,
  "home.live.action": null,
  "home.live.open": null,
  "home.open": null,
  "home.search": null,
  "home.shown": null,
  "keyboard.info": null,
  "keyboard.field": null,
  "keyboard.type": null,
  "keyboard.key": null,
  "keyboard.height": null,
  "keyboard.shown": null,
  "terminal.status": "terminal",
  "terminal.open": "terminal",
  "terminal.attach": "terminal",
  "terminal.write": "terminal",
  "terminal.resize": "terminal",
  "terminal.close": "terminal",
  "camera.list": "camera",
  "camera.select": "camera",
  "camera.viewfinder": "camera",
  "camera.take": "camera",
  "capture.screenshot": "screen",
  "capture.start": "screen",
  "capture.stop": "screen",
  "capture.state": "screen",
  "photos.scan": "photos:read",
  "photos.thumbs": "photos:read",
  "photos.view": "photos:read",
  "photos.delete": "photos:write",
  "files.places": "files:all",
  "files.list": "files:all",
  "files.createFolder": "files:all",
  "files.rename": "files:all",
  "files.remove": "files:all",
  "files.move": "files:all",
  "files.copy": "files:all",
  "files.read": "files:all",
  "files.write": "files:all",
  "files.stat": "files:all",
  "files.storage": "files:all",
  "games.save": "games:saves",
  "games.load": "games:saves",
  "games.progress": null,
  "games.progressRead": null,
  "tile.set": "tile",
  "system.vibrate": "vibrate",
  "media.play": "media",
  "media.toggle": "media",
  "media.next": "media",
  "media.previous": "media",
  "media.seek": "media",
  "media.shuffle": "media",
  "media.repeat": "media",
  "music.covers": "music:read",
  "music.scan": "music:read",
  "stores.request": null,
  "window.setTitle": null,
  "window.fullscreen": null,
  "window.keepAwake": null,
  "owner.confirm": null,
  "people.pick": null,
  "people.rows": "people:read",
  "people.save": "people:write",
  "calls.dial": null,
  "calls.report": "calls:provide",
  "messages.compose": null,
  "messages.deliver": "messages:provide",
  "people.create": "people:all",
  "people.update": "people:all",
  "people.remove": "people:all",
  "people.favorite": "people:all",
  "people.setMe": "people:all",
  "people.link": "people:all",
  "people.unlink": "people:all",
  "people.import": "people:all",
  "people.export": "people:all",
  "people.importSim": "people:all",
  "people.accounts": "people:all",
  "people.addAccount": "people:all",
  "people.removeAccount": "people:all",
  "people.syncAccount": "people:all",
  "calls.place": "calls:all",
  "calls.forget": "calls:all",
  "messages.send": "messages:all",
  "messages.markRead": "messages:all",
  "messages.remove": "messages:all",
  "messages.draft": "messages:all",
  "workout.start": "workout",
  "workout.update": "workout",
  "workout.pause": "workout",
  "workout.resume": "workout",
  "workout.lap": "workout",
  "workout.end": "workout",
  "workout.samples": "location",
  "workout.announce": "workout",
  "workout.state": "workout",
  "activity.today": "activity:read",
  "activity.days": "activity:read",
  "heart.pick": null,
  "heart.connect": null,
  "heart.disconnect": null,
  "heart.devices": null,
  "bluetooth.pick": "bluetooth",
  "bluetooth.devices": "bluetooth",
  "bluetooth.connect": "bluetooth",
  "bluetooth.disconnect": "bluetooth",
  "bluetooth.forget": "bluetooth",
  "bluetooth.read": "bluetooth",
  "bluetooth.write": "bluetooth",
  "bluetooth.notify": "bluetooth",
  "live.set": "live",
  "media.pick": null,
  "media.transcode": "files:all",
  "library.list": "library:read",
  "library.search": "library:read",
  "library.get": "library:read",
  "library.thumbs": "library:read",
  "library.update": "library:write",
  "library.scan": "library:all",
  "library.transcript": "library:read",
  "library.transcribe": "library:write",
  "library.transcribeState": "library:write",
  "tasks.contribute": "tasks:contribute",
  "tasks.contributed": "tasks:contribute",
  "computer.computers": "computer:sessions",
  "computer.sessions": "computer:sessions",
  "computer.transcript": "computer:sessions",
  "computer.send": "computer:sessions",
  "computer.answer": "computer:sessions",
  "computer.approval": "computer:sessions",
  "computer.start": "computer:start",
  "page.open": "page",
  "page.send": "page",
  "page.close": "page",
});

/**
 * The level each method belongs to: a method is added at a level and never changed in place.
 * Every method carlOS serves today is level 1, except `apps.open`, `terminal.*`, `camera.*`,
 * `photos.*`, the files' level 2 methods, `media.*`, `music.*` and `stores.request`, added at
 * level 2, `window.setTitle`, `files.move`, `files.copy`, the games' methods, `tile.set` and
 * `system.vibrate`, added at level 3, the people, calls and messages methods at level 4, the
 * workout, activity, heart, bluetooth and live methods at level 5, the media and library methods
 * at level 6, `window.fullscreen` and `window.keepAwake` at level 8, the paired computers' at level
 * 9, and the companion page's methods, `home.live.open` and `owner.confirm` at level 10.
 * @type {Readonly<Record<string, number>>}
 */
export const METHOD_LEVELS = Object.freeze({
  ...Object.fromEntries(Object.keys(CAPABILITIES).map((method) => [method, 1])),
  "apps.open": 2,
  "terminal.status": 2,
  "terminal.open": 2,
  "terminal.attach": 2,
  "terminal.write": 2,
  "terminal.resize": 2,
  "terminal.close": 2,
  "camera.list": 2,
  "camera.select": 2,
  "camera.viewfinder": 2,
  "camera.take": 2,
  "capture.screenshot": 6,
  "capture.start": 6,
  "capture.stop": 6,
  "capture.state": 6,
  "photos.scan": 2,
  "photos.thumbs": 2,
  "photos.view": 2,
  "photos.delete": 2,
  "files.places": 2,
  "files.list": 2,
  "files.createFolder": 2,
  "files.rename": 2,
  "files.remove": 2,
  "files.move": 3,
  "files.copy": 3,
  "files.read": 6,
  "files.write": 6,
  "files.stat": 6,
  "files.storage": 2,
  "media.play": 2,
  "media.toggle": 2,
  "media.next": 2,
  "media.previous": 2,
  "media.seek": 2,
  "media.shuffle": 2,
  "media.repeat": 2,
  "music.covers": 2,
  "music.scan": 2,
  "stores.request": 2,
  "window.setTitle": 3,
  "window.fullscreen": 8,
  "window.keepAwake": 8,
  "owner.confirm": 10,
  "games.save": 3,
  "games.load": 3,
  "games.progress": 3,
  "games.progressRead": 3,
  "tile.set": 3,
  "system.vibrate": 3,
  "people.pick": 4,
  "people.rows": 4,
  "people.save": 4,
  "calls.dial": 4,
  "calls.report": 4,
  "messages.compose": 4,
  "messages.deliver": 4,
  "people.create": 4,
  "people.update": 4,
  "people.remove": 4,
  "people.favorite": 4,
  "people.setMe": 4,
  "people.link": 4,
  "people.unlink": 4,
  "people.import": 4,
  "people.export": 4,
  "people.importSim": 4,
  "people.accounts": 4,
  "people.addAccount": 4,
  "people.removeAccount": 4,
  "people.syncAccount": 4,
  "calls.place": 4,
  "calls.forget": 4,
  "messages.send": 4,
  "messages.markRead": 4,
  "messages.remove": 4,
  "messages.draft": 4,
  "workout.start": 5,
  "workout.update": 5,
  "workout.pause": 5,
  "workout.resume": 5,
  "workout.lap": 5,
  "workout.end": 5,
  "workout.samples": 5,
  "workout.announce": 5,
  "workout.state": 5,
  "activity.today": 5,
  "activity.days": 5,
  "heart.pick": 5,
  "heart.connect": 5,
  "heart.disconnect": 5,
  "heart.devices": 5,
  "bluetooth.pick": 5,
  "bluetooth.devices": 5,
  "bluetooth.connect": 5,
  "bluetooth.disconnect": 5,
  "bluetooth.forget": 5,
  "bluetooth.read": 5,
  "bluetooth.write": 5,
  "bluetooth.notify": 5,
  "live.set": 5,
  "lock.workout": 5,
  "lock.workout.control": 5,
  "lock.live": 5,
  "lock.live.action": 5,
  "home.workout": 5,
  "home.workout.control": 5,
  "home.live": 5,
  "home.live.action": 5,
  "media.pick": 6,
  "media.transcode": 6,
  "library.list": 6,
  "library.search": 6,
  "library.get": 6,
  "library.thumbs": 6,
  "library.update": 6,
  "library.scan": 6,
  "library.transcript": 6,
  "library.transcribe": 6,
  "library.transcribeState": 6,
  "tasks.contribute": 6,
  "tasks.contributed": 6,
  "computer.computers": 9,
  "computer.sessions": 9,
  "computer.transcript": 9,
  "computer.send": 9,
  "computer.answer": 9,
  "computer.approval": 9,
  "computer.start": 9,
  "home.live.open": 10,
  "page.open": 10,
  "page.send": 10,
  "page.close": 10,
});

/** @typedef {{ title: string, body: string }} NotifyInput */

/**
 * The level a method belongs to; 0 when the table does not name it. A test may pass another table
 * to prove a newer method's refusal.
 * @param {string} method
 * @param {Readonly<Record<string, number>>} [levels]
 * @returns {number}
 */
export const levelOf = (method, levels = METHOD_LEVELS) => levels[method] ?? 0;

/**
 * The app API level a record names; 1 when it names none.
 * @param {{ api?: number }} app
 * @returns {number}
 */
export const apiOf = (app) => (typeof app.api === "number" && Number.isInteger(app.api) && app.api >= 1 ? app.api : 1);

/**
 * A random token for one frame: 32 lowercase hex characters.
 * @returns {string}
 */
export const newToken = () => {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

/**
 * Whether carlos offers this method at all.
 * @param {string} method
 * @returns {boolean}
 */
export const isMethod = (method) => Object.prototype.hasOwnProperty.call(CAPABILITIES, method);

/**
 * The capability a method needs; null when it needs none or is unknown.
 * @param {string} method
 * @returns {string | null}
 */
export const capabilityOf = (method) => (isMethod(method) ? CAPABILITIES[method] : null);

/**
 * The folder a files permission covers, relative to the home ("" for the whole home), or null when
 * the permission names no folder.
 * @param {string} permission
 * @returns {string | null}
 */
export const scopeOf = (permission) => {
  if (permission === "files:all") return "";
  const scopes = /** @type {Record<string, string>} */ (FILE_SCOPES);
  return Object.prototype.hasOwnProperty.call(scopes, permission) ? scopes[permission] : null;
};

/**
 * The folder permission a path needs, from its first folder, or null when no scoped folder covers
 * it (only `files:all`, the home, does).
 * @param {string} path
 * @returns {string | null}
 */
export const filePermissionOf = (path) => {
  if (typeof path !== "string") return null;
  const at = path.indexOf("/");
  const folder = at < 0 ? path : path.slice(0, at);
  const scopes = /** @type {Record<string, string>} */ (FILE_SCOPES);
  for (const permission of Object.keys(scopes)) if (scopes[permission] === folder) return permission;
  return null;
};

/**
 * A `@lightstart/rpc` frame from the app, or null when it is not one: an object with a string
 * `kind`, and the id and name a request needs, the signal a hello names or the event an event
 * names.
 * @param {unknown} value
 * @returns {Record<string, unknown> | null}
 */
export const readRpcFrame = (value) => {
  if (typeof value !== "object" || value === null) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  const kind = record.kind;
  if (typeof kind !== "string") return null;
  if (kind === "request" && (typeof record.id !== "string" || typeof record.name !== "string")) return null;
  if (kind === "hello" && typeof record.signal !== "string") return null;
  if (kind === "event" && typeof record.event !== "string") return null;
  return record;
};

/**
 * The rpc frame a token-prefixed console line carries, or null when the line is not this frame's or
 * is not a frame.
 * @param {string} token
 * @param {unknown} message
 * @returns {Record<string, unknown> | null}
 */
export const readChannelFrame = (token, message) => {
  if (typeof token !== "string" || token.length === 0) return null;
  if (typeof message !== "string" || !message.startsWith(token)) return null;
  let data;
  try {
    data = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  return readRpcFrame(data);
};

/**
 * Whether the method belongs to the lock screen's API.
 * @param {string} method
 * @returns {boolean}
 */
export const isLockMethod = (method) => method.startsWith("lock.");

/**
 * Whether the method belongs to a home's API.
 * @param {string} method
 * @returns {boolean}
 */
export const isHomeMethod = (method) => method.startsWith("home.");

/**
 * Whether the method belongs to a keyboard's API.
 * @param {string} method
 * @returns {boolean}
 */
export const isKeyboardMethod = (method) => method.startsWith("keyboard.");

/** The keys a keyboard may press (version 1 of its contract): the rest is text, `keyboard.type`. */
export const KEYBOARD_KEYS = Object.freeze([
  "Backspace",
  "Enter",
  "Tab",
  "Escape",
  "Delete",
  "Insert",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  ...Array.from({ length: 12 }, (_, index) => "F" + String(index + 1)),
]);
/** The most text one `keyboard.type` carries: a key, a word, an emoji's sequence. */
export const MAX_TYPED = 64;

/**
 * Why the app may not call this method, or null when it may: carlos must offer it, the method must
 * belong to a level the app names, a lockscreen may use only the lock's methods and its info, a
 * home only the home's, a keyboard only the keyboard's, and every other app none of them. A
 * capability is not checked here: the broker decides those, and may ask the person.
 * @param {{ name: string, kind?: string, api?: number }} app
 * @param {string} method
 * @param {Readonly<Record<string, number>>} [levels]
 * @returns {string | null}
 */
export const refusal = (app, method, levels = METHOD_LEVELS) => {
  if (!isMethod(method)) return "carlos does not offer " + method;
  if (levelOf(method, levels) > apiOf(app)) return app.name + " must name api " + String(levelOf(method, levels)) + " to use " + method;
  if (app.kind === "lockscreen") {
    if (Object.prototype.hasOwnProperty.call(NATIVE_LOCK_METHODS, method)) return method + " is unavailable with the native lock";
    return method === "app.info" || isLockMethod(method) ? null : app.name + " may only use the lock screen's methods";
  }
  if (app.kind === "home")
    return method === "app.info" || isHomeMethod(method) ? null : app.name + " may only use the home's methods";
  if (app.kind === "keyboard")
    return method === "app.info" || isKeyboardMethod(method) ? null : app.name + " may only use the keyboard's methods";
  if (isLockMethod(method)) return app.name + " is not a lock screen";
  if (isHomeMethod(method)) return app.name + " is not a home";
  if (isKeyboardMethod(method)) return app.name + " is not a keyboard";
  return null;
};

/**
 * A notify call's one argument, checked: a title of 1 to 120 characters and a body of at most 300.
 * @param {unknown[]} args
 * @returns {{ value: NotifyInput } | { error: string }}
 */
export const readNotify = (args) => {
  if (args.length !== 1) return { error: "notify takes one object" };
  const input = args[0];
  if (typeof input !== "object" || input === null) return { error: "notify takes one object" };
  const record = /** @type {Record<string, unknown>} */ (input);
  if (typeof record.title !== "string") return { error: "notify needs a title" };
  if (record.title.length > MAX_TITLE) return { error: "the title is longer than " + String(MAX_TITLE) + " characters" };
  const title = record.title.trim();
  if (title.length === 0) return { error: "notify needs a title" };
  const body = record.body === undefined ? "" : record.body;
  if (typeof body !== "string") return { error: "notify's body must be text" };
  if (body.length > MAX_BODY) return { error: "the body is longer than " + String(MAX_BODY) + " characters" };
  return { value: { title, body } };
};

/**
 * A keyboard package's key and optional modifiers, checked: one of `KEYBOARD_KEYS`, and an
 * optional object of ctrl, alt, shift and meta booleans.
 * @param {unknown[]} args
 * @returns {{ value: { key: string, ctrl?: boolean, alt?: boolean, shift?: boolean, meta?: boolean } } | { error: string }}
 */
export const readKeyboardKey = (args) => {
  const key = args[0];
  if ((args.length !== 1 && args.length !== 2) || typeof key !== "string" || !KEYBOARD_KEYS.includes(key))
    return { error: "keyboard.key takes one of " + KEYBOARD_KEYS.join(", ") };
  const value = /** @type {{ key: string, ctrl?: boolean, alt?: boolean, shift?: boolean, meta?: boolean }} */ ({ key });
  if (args.length === 2) {
    const mods = args[1];
    if (typeof mods !== "object" || mods === null || Array.isArray(mods))
      return { error: "keyboard.key's modifiers are an object of ctrl, alt, shift and meta booleans" };
    const record = /** @type {Record<string, unknown>} */ (mods);
    for (const name of /** @type {Array<"ctrl" | "alt" | "shift" | "meta">} */ (["ctrl", "alt", "shift", "meta"])) {
      const on = record[name];
      if (on === undefined) continue;
      if (typeof on !== "boolean") return { error: "keyboard.key's modifiers are an object of ctrl, alt, shift and meta booleans" };
      value[name] = on;
    }
  }
  return { value };
};

/**
 * A game save's one argument, checked and serialised: any JSON value whose serialised form is at
 * most `MAX_GAME_SAVE` characters.
 * @param {unknown[]} args
 * @returns {{ value: string } | { error: string }}
 */
export const readGameSave = (args) => {
  if (args.length !== 1) return { error: "games.save takes one JSON value" };
  let value;
  try {
    value = JSON.stringify(args[0]);
  } catch {
    return { error: "games.save takes a JSON value" };
  }
  if (typeof value !== "string") return { error: "games.save takes a JSON value" };
  if (value.length > MAX_GAME_SAVE) return { error: "the save is longer than " + String(MAX_GAME_SAVE) + " characters" };
  return { value };
};

/**
 * A game's progress, checked and serialised: `{ done, total, best? }`, each count a whole number
 * from 0, and the best time text.
 * @param {unknown[]} args
 * @returns {{ value: string } | { error: string }}
 */
export const readGameProgress = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "games.progress takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const done = record.done;
  const total = record.total;
  const best = record.best;
  if (typeof done !== "number" || !Number.isInteger(done) || done < 0) return { error: "games.progress needs done as a whole number from 0" };
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) return { error: "games.progress needs total as a whole number from 0" };
  if (best !== undefined && typeof best !== "string") return { error: "games.progress's best must be text" };
  return { value: JSON.stringify(best === undefined ? { done, total } : { done, total, best }) };
};

/**
 * A live tile's one argument, checked: null to clear it, or `{ eyebrow?, text, sub? }` with each
 * string at most `MAX_TILE_TEXT` characters.
 * @param {unknown[]} args
 * @returns {{ value: { eyebrow: string, text: string, sub: string } | null } | { error: string }}
 */
export const readTile = (args) => {
  if (args.length !== 1) return { error: "tile.set takes one object or null" };
  if (args[0] === null) return { value: null };
  if (typeof args[0] !== "object" || Array.isArray(args[0])) return { error: "tile.set takes one object or null" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const eyebrow = record.eyebrow === undefined ? "" : record.eyebrow;
  const text = record.text;
  const sub = record.sub === undefined ? "" : record.sub;
  if (typeof text !== "string") return { error: "tile.set needs text" };
  if (typeof eyebrow !== "string") return { error: "tile.set's eyebrow must be text" };
  if (typeof sub !== "string") return { error: "tile.set's sub must be text" };
  if (eyebrow.length > MAX_TILE_TEXT || text.length > MAX_TILE_TEXT || sub.length > MAX_TILE_TEXT)
    return { error: "each tile string is at most " + String(MAX_TILE_TEXT) + " characters" };
  return { value: { eyebrow, text, sub } };
};

/** The fields the picker may ask a person for. */
export const PICK_FIELDS = Object.freeze(["name", "tels", "emails"]);

/**
 * A people picker's one argument, checked: an optional list of fields and whether the person may
 * pick more than one.
 * @param {unknown[]} args
 * @returns {{ value: { fields: string[], multiple: boolean } } | { error: string }}
 */
export const readPick = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.pick takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const fields = record.fields === undefined ? [...PICK_FIELDS] : record.fields;
  if (!Array.isArray(fields) || fields.length === 0 || fields.length > MAX_FIELDS)
    return { error: "people.pick's fields take 1 to " + String(MAX_FIELDS) + " names" };
  for (const field of fields) {
    if (typeof field !== "string" || field.length === 0 || field.length > MAX_FIELD || !PICK_FIELDS.includes(field))
      return { error: "people.pick's fields are any of " + PICK_FIELDS.join(", ") };
  }
  const multiple = record.multiple === undefined ? false : record.multiple;
  if (typeof multiple !== "boolean") return { error: "people.pick's multiple must be a boolean" };
  return { value: { fields: [...new Set(/** @type {string[]} */ (fields))], multiple } };
};

/**
 * The people a sheet answered, cut down to the fields the app asked for: only what the person
 * picked comes back.
 * @param {ReadonlyArray<{ name?: unknown, tels?: unknown, emails?: unknown }>} people
 * @param {ReadonlyArray<string>} fields
 * @returns {Array<{ name: string, tels?: string[], emails?: string[] }>}
 */
export const pickRows = (people, fields) =>
  people.map((person) => {
    /** @type {{ name: string, tels?: string[], emails?: string[] }} */
    const row = { name: typeof person.name === "string" ? person.name : "" };
    if (fields.includes("tels") && Array.isArray(person.tels)) row.tels = person.tels.filter((tel) => typeof tel === "string");
    if (fields.includes("emails") && Array.isArray(person.emails)) row.emails = person.emails.filter((email) => typeof email === "string");
    return row;
  });

/**
 * A dialer's one argument, checked: the handle to call.
 * @param {unknown[]} args
 * @returns {{ value: { handle: string } } | { error: string }}
 */
export const readDial = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "calls.dial takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const handle = record.handle;
  if (typeof handle !== "string" || handle.trim().length === 0 || handle.length > MAX_HANDLE)
    return { error: "calls.dial needs a handle of 1 to " + String(MAX_HANDLE) + " characters" };
  return { value: { handle: handle.trim() } };
};

/**
 * A composer's one argument, checked: an optional recipient and an optional text.
 * @param {unknown[]} args
 * @returns {{ value: { to: string, text: string } } | { error: string }}
 */
export const readCompose = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "messages.compose takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const to = record.to === undefined ? "" : record.to;
  const text = record.text === undefined ? "" : record.text;
  if (typeof to !== "string" || to.length > MAX_HANDLE) return { error: "messages.compose's to is text of at most " + String(MAX_HANDLE) + " characters" };
  if (typeof text !== "string" || text.length > MAX_MESSAGE) return { error: "messages.compose's text is text of at most " + String(MAX_MESSAGE) + " characters" };
  return { value: { to, text } };
};

/** @param {unknown} value @returns {boolean} */
const isTextList = (value) => Array.isArray(value) && value.length <= MAX_FIELDS && value.every((item) => typeof item === "string" && item.length <= MAX_HANDLE);

/**
 * A person's card as an app saves it, checked: an optional id, a name, and lists of telephone
 * numbers and mail addresses.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, name: string, tels: string[], emails: string[] } } | { error: string }}
 */
export const readPeopleSave = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.save takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const id = record.id === undefined ? "" : record.id;
  const name = record.name === undefined ? "" : record.name;
  const tels = record.tels === undefined ? [] : record.tels;
  const emails = record.emails === undefined ? [] : record.emails;
  if (typeof id !== "string" || id.length > MAX_HANDLE) return { error: "people.save's id is text of at most " + String(MAX_HANDLE) + " characters" };
  if (typeof name !== "string" || name.length > MAX_HANDLE) return { error: "people.save's name is text of at most " + String(MAX_HANDLE) + " characters" };
  if (!isTextList(tels)) return { error: "people.save's tels are at most " + String(MAX_FIELDS) + " strings" };
  if (!isTextList(emails)) return { error: "people.save's emails are at most " + String(MAX_FIELDS) + " strings" };
  return { value: { id, name: name.trim(), tels: /** @type {string[]} */ (tels), emails: /** @type {string[]} */ (emails) } };
};

/** An ISO date or date-time: a day, or a day and a time with an optional zone. */
const ISO = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

/**
 * The tasks an app contributes, checked: an object with `tasks`, each `{ id, title, due?, note?, route?, done? }`.
 * @param {unknown[]} args
 * @returns {{ value: Array<{ ref: string, title: string, due: string | null, note: string | null, route: string | null, done: boolean }> } | { error: string }}
 */
export const readContribute = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "tasks.contribute takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  if (!Array.isArray(record.tasks)) return { error: "tasks.contribute takes tasks as an array" };
  if (record.tasks.length > MAX_CONTRIBUTED) return { error: "tasks.contribute takes at most " + String(MAX_CONTRIBUTED) + " tasks" };
  /** @type {Array<{ ref: string, title: string, due: string | null, note: string | null, route: string | null, done: boolean }>} */
  const tasks = [];
  for (const item of record.tasks) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return { error: "tasks.contribute's tasks are objects" };
    const task = /** @type {Record<string, unknown>} */ (item);
    const id = task.id;
    const title = task.title;
    const due = task.due === undefined || task.due === null ? null : task.due;
    const note = task.note === undefined || task.note === null ? null : task.note;
    const route = task.route === undefined || task.route === null ? null : task.route;
    const done = task.done === undefined ? false : task.done;
    if (typeof id !== "string" || id.trim().length === 0 || id.length > MAX_CONTRIBUTED_ID)
      return { error: "tasks.contribute's id is text of 1 to " + String(MAX_CONTRIBUTED_ID) + " characters" };
    if (typeof title !== "string" || title.trim().length === 0 || title.length > MAX_CONTRIBUTED_TITLE)
      return { error: "tasks.contribute's title is text of 1 to " + String(MAX_CONTRIBUTED_TITLE) + " characters" };
    if (due !== null && !(typeof due === "string" && ISO.test(due) && !Number.isNaN(Date.parse(due))))
      return { error: "tasks.contribute's due is an ISO date or date-time" };
    if (note !== null && !(typeof note === "string" && note.length <= MAX_CONTRIBUTED_NOTE))
      return { error: "tasks.contribute's note is text of at most " + String(MAX_CONTRIBUTED_NOTE) + " characters" };
    if (route !== null && !(typeof route === "string" && route.length > 0 && route.length <= MAX_ROUTE))
      return { error: "tasks.contribute's route is text of 1 to " + String(MAX_ROUTE) + " characters" };
    if (typeof done !== "boolean") return { error: "tasks.contribute's done is true or false" };
    tasks.push({ ref: id.trim(), title: title.trim(), due: /** @type {string | null} */ (due), note: /** @type {string | null} */ (note), route: /** @type {string | null} */ (route), done });
  }
  return { value: tasks };
};

/**
 * One message to the app's companion page, checked and as JSON.
 * @param {unknown[]} args
 * @returns {{ value: string } | { error: string }}
 */
export const readPageSend = (args) => {
  if (args.length !== 1 || args[0] === undefined) return { error: "page.send takes one value" };
  const text = JSON.stringify(args[0]);
  if (typeof text !== "string") return { error: "page.send takes a value JSON can carry" };
  if (text.length > MAX_PAGE_MESSAGE) return { error: "page.send takes at most " + String(MAX_PAGE_MESSAGE) + " characters of JSON" };
  return { value: text };
};

/**
 * An app's call report, checked.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, handle: string, direction: "in" | "out", state: "ringing" | "dialing" | "active" | "held" | "ended" } } | { error: string }}
 */
export const readCallReport = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "calls.report takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  if (typeof record.id !== "string" || record.id.length === 0 || record.id.length > MAX_HANDLE) return { error: "calls.report needs an id" };
  if (typeof record.handle !== "string" || record.handle.trim().length === 0 || record.handle.length > MAX_HANDLE)
    return { error: "calls.report needs a handle of 1 to " + String(MAX_HANDLE) + " characters" };
  if (typeof record.direction !== "string" || !CALL_DIRECTIONS.includes(record.direction)) return { error: "calls.report's direction is in or out" };
  if (typeof record.state !== "string" || !CALL_STATES.includes(record.state)) return { error: "calls.report's state is one of " + CALL_STATES.join(", ") };
  return {
    value: {
      id: record.id,
      handle: record.handle.trim(),
      direction: /** @type {"in" | "out"} */ (record.direction),
      state: /** @type {"ringing" | "dialing" | "active" | "held" | "ended"} */ (record.state),
    },
  };
};

/**
 * A message an app delivers, checked.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, handle: string, text: string, at: number } } | { error: string }}
 */
export const readMessageDeliver = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "messages.deliver takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  if (typeof record.id !== "string" || record.id.length === 0 || record.id.length > MAX_HANDLE) return { error: "messages.deliver needs an id" };
  if (typeof record.handle !== "string" || record.handle.trim().length === 0 || record.handle.length > MAX_HANDLE)
    return { error: "messages.deliver needs a handle of 1 to " + String(MAX_HANDLE) + " characters" };
  if (typeof record.text !== "string" || record.text.length > MAX_MESSAGE) return { error: "messages.deliver's text is text of at most " + String(MAX_MESSAGE) + " characters" };
  const at = record.at === undefined ? 0 : record.at;
  if (typeof at !== "number" || !Number.isFinite(at) || at < 0) return { error: "messages.deliver's at is a time in milliseconds" };
  return { value: { id: record.id, handle: record.handle.trim(), text: record.text, at } };
};

/**
 * A list of a person's telephone numbers or mail addresses, checked: at most `MAX_FIELDS` entries,
 * each `{ value, label? }`.
 * @param {unknown} value
 * @param {string} method
 * @param {string} key
 * @returns {{ value: Array<{ value: string, label: string }> } | { error: string }}
 */
const readContactList = (value, method, key) => {
  const list = value === undefined ? [] : value;
  if (!Array.isArray(list) || list.length > MAX_FIELDS)
    return { error: method + "'s " + key + " take at most " + String(MAX_FIELDS) + " entries" };
  /** @type {Array<{ value: string, label: string }>} */
  const out = [];
  for (const item of list) {
    if (typeof item !== "object" || item === null || Array.isArray(item))
      return { error: method + "'s " + key + " each take a value and an optional label" };
    const record = /** @type {Record<string, unknown>} */ (item);
    const text = record.value;
    const label = record.label === undefined ? "" : record.label;
    if (typeof text !== "string" || text.trim().length === 0 || text.length > MAX_HANDLE)
      return { error: method + "'s " + key + " each need a value of 1 to " + String(MAX_HANDLE) + " characters" };
    if (typeof label !== "string" || label.length > MAX_HANDLE)
      return { error: method + "'s " + key + " labels are text of at most " + String(MAX_HANDLE) + " characters" };
    out.push({ value: text.trim(), label });
  }
  return { value: out };
};

/**
 * A person's card an app creates, checked: a name, and optional telephone numbers, mail addresses,
 * birthday, notes and favourite.
 * @param {unknown[]} args
 * @returns {{ value: { name: string, tels: Array<{ value: string, label: string }>, emails: Array<{ value: string, label: string }>, birthday: string, notes: string, favorite: boolean } } | { error: string }}
 */
export const readPeopleCreate = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.create takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const name = record.name;
  if (typeof name !== "string" || name.length > MAX_HANDLE)
    return { error: "people.create's name is text of at most " + String(MAX_HANDLE) + " characters" };
  const tels = readContactList(record.tels, "people.create", "tels");
  if ("error" in tels) return tels;
  const emails = readContactList(record.emails, "people.create", "emails");
  if ("error" in emails) return emails;
  const birthday = record.birthday === undefined ? "" : record.birthday;
  if (typeof birthday !== "string" || birthday.length > MAX_HANDLE)
    return { error: "people.create's birthday is text of at most " + String(MAX_HANDLE) + " characters" };
  const notes = record.notes === undefined ? "" : record.notes;
  if (typeof notes !== "string" || notes.length > MAX_MESSAGE)
    return { error: "people.create's notes are text of at most " + String(MAX_MESSAGE) + " characters" };
  const favorite = record.favorite === undefined ? false : record.favorite;
  if (typeof favorite !== "boolean") return { error: "people.create's favorite must be a boolean" };
  return { value: { name: name.trim(), tels: tels.value, emails: emails.value, birthday, notes, favorite } };
};

/**
 * A person's card an app updates, checked: its id, and whichever fields it changes.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, name?: string, tels?: Array<{ value: string, label: string }>, emails?: Array<{ value: string, label: string }>, birthday?: string, notes?: string, favorite?: boolean } } | { error: string }}
 */
export const readPeopleUpdate = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.update takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const id = record.id;
  if (typeof id !== "string" || id.length === 0 || id.length > MAX_HANDLE)
    return { error: "people.update needs an id of 1 to " + String(MAX_HANDLE) + " characters" };
  /** @type {{ id: string, name?: string, tels?: Array<{ value: string, label: string }>, emails?: Array<{ value: string, label: string }>, birthday?: string, notes?: string, favorite?: boolean }} */
  const value = { id };
  if (record.name !== undefined) {
    if (typeof record.name !== "string" || record.name.length > MAX_HANDLE)
      return { error: "people.update's name is text of at most " + String(MAX_HANDLE) + " characters" };
    value.name = record.name.trim();
  }
  if (record.tels !== undefined) {
    const tels = readContactList(record.tels, "people.update", "tels");
    if ("error" in tels) return tels;
    value.tels = tels.value;
  }
  if (record.emails !== undefined) {
    const emails = readContactList(record.emails, "people.update", "emails");
    if ("error" in emails) return emails;
    value.emails = emails.value;
  }
  if (record.birthday !== undefined) {
    if (typeof record.birthday !== "string" || record.birthday.length > MAX_HANDLE)
      return { error: "people.update's birthday is text of at most " + String(MAX_HANDLE) + " characters" };
    value.birthday = record.birthday;
  }
  if (record.notes !== undefined) {
    if (typeof record.notes !== "string" || record.notes.length > MAX_MESSAGE)
      return { error: "people.update's notes are text of at most " + String(MAX_MESSAGE) + " characters" };
    value.notes = record.notes;
  }
  if (record.favorite !== undefined) {
    if (typeof record.favorite !== "boolean") return { error: "people.update's favorite must be a boolean" };
    value.favorite = record.favorite;
  }
  return { value };
};

/** @param {unknown} value @param {string} method @param {string} key @param {boolean} [allowEmpty] @returns {{ value: string } | { error: string }} */
const readIdField = (value, method, key, allowEmpty = false) => {
  if (typeof value !== "string" || (!allowEmpty && value.length === 0) || value.length > MAX_HANDLE)
    return { error: method + " needs " + key + " of " + (allowEmpty ? "0 to " : "1 to ") + String(MAX_HANDLE) + " characters" };
  return { value };
};

/** @param {unknown[]} args @param {string} method @param {string} key @returns {{ value: string } | { error: string }} */
const readOneId = (args, method, key) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: method + " takes one object" };
  return readIdField(/** @type {Record<string, unknown>} */ (args[0])[key], method, key);
};

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readPeopleRemove = (args) => {
  const read = readOneId(args, "people.remove", "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/** @param {unknown[]} args @returns {{ value: { id: string, on: boolean } } | { error: string }} */
export const readPeopleFavorite = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.favorite takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const id = readIdField(record.id, "people.favorite", "id");
  if ("error" in id) return id;
  if (typeof record.on !== "boolean") return { error: "people.favorite's on must be a boolean" };
  return { value: { id: id.value, on: record.on } };
};

/** @param {unknown[]} args @returns {{ value: { id: string | null } } | { error: string }} */
export const readPeopleSetMe = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.setMe takes one object" };
  const id = /** @type {Record<string, unknown>} */ (args[0]).id;
  if (id === null || id === undefined) return { value: { id: null } };
  const read = readIdField(id, "people.setMe", "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/** @param {unknown[]} args @returns {{ value: { a: string, b: string } } | { error: string }} */
export const readPeopleLink = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.link takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const a = readIdField(record.a, "people.link", "a");
  if ("error" in a) return a;
  const b = readIdField(record.b, "people.link", "b");
  if ("error" in b) return b;
  return { value: { a: a.value, b: b.value } };
};

/** @param {unknown[]} args @returns {{ value: { person: string, record: string } } | { error: string }} */
export const readPeopleUnlink = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.unlink takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const person = readIdField(record.person, "people.unlink", "person", true);
  if ("error" in person) return person;
  const target = readIdField(record.record, "people.unlink", "record");
  if ("error" in target) return target;
  return { value: { person: person.value, record: target.value } };
};

/** @param {unknown[]} args @returns {{ value: { path: string } } | { error: string }} */
export const readPeopleImport = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.import takes one object" };
  const path = /** @type {Record<string, unknown>} */ (args[0]).path;
  if (!isFilePath(path)) return { error: "people.import needs a path of 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL" };
  return { value: { path: /** @type {string} */ (path) } };
};

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readPeopleExport = (args) => {
  const read = readOneId(args, "people.export", "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/**
 * A CardDAV account added in People's settings, checked: a name, server URL, username and password.
 * The password is only checked for its size here; it never reaches a log, a model row or a file
 * other than the password store.
 * @param {unknown[]} args
 * @returns {{ value: { name: string, url: string, username: string, password: string } } | { error: string }}
 */
export const readPeopleAddAccount = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "people.addAccount takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const name = record.name === undefined ? "" : record.name;
  const url = record.url;
  const username = record.username === undefined ? "" : record.username;
  const password = record.password === undefined ? "" : record.password;
  if (typeof name !== "string" || name.length > MAX_HANDLE)
    return { error: "people.addAccount's name is text of at most " + String(MAX_HANDLE) + " characters" };
  if (typeof url !== "string" || url.trim().length === 0 || url.length > MAX_PATH)
    return { error: "people.addAccount needs a server URL of 1 to " + String(MAX_PATH) + " characters" };
  if (typeof username !== "string" || username.length > MAX_HANDLE)
    return { error: "people.addAccount's username is text of at most " + String(MAX_HANDLE) + " characters" };
  if (typeof password !== "string" || password.length < 1 || password.length > 512)
    return { error: "people.addAccount's password is text of 1 to 512 characters" };
  return { value: { name: name.trim(), url: url.trim(), username, password } };
};

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readPeopleRemoveAccount = (args) => {
  const read = readOneId(args, "people.removeAccount", "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readPeopleSyncAccount = (args) => {
  const read = readOneId(args, "people.syncAccount", "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/** @param {unknown[]} args @param {string} method @returns {{ value: { handle: string } } | { error: string }} */
const readHandle = (args, method) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: method + " takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const handle = record.handle;
  if (typeof handle !== "string" || handle.trim().length === 0 || handle.length > MAX_HANDLE)
    return { error: method + " needs a handle of 1 to " + String(MAX_HANDLE) + " characters" };
  return { value: { handle: handle.trim() } };
};

/** @param {unknown[]} args @returns {{ value: { handle: string } } | { error: string }} */
export const readCallPlace = (args) => readHandle(args, "calls.place");

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readCallsForget = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "calls.forget takes one object" };
  const id = /** @type {Record<string, unknown>} */ (args[0]).id;
  if (id === undefined || id === null) return { value: { id: "" } };
  const read = readIdField(id, "calls.forget", "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/** @param {unknown[]} args @returns {{ value: { conversation: string, handle: string, text: string } } | { error: string }} */
export const readMessagesSend = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "messages.send takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const conversation = record.conversation === undefined ? "" : record.conversation;
  const handle = record.handle === undefined ? "" : record.handle;
  const text = record.text;
  if (typeof conversation !== "string" || conversation.length > MAX_HANDLE)
    return { error: "messages.send's conversation is text of at most " + String(MAX_HANDLE) + " characters" };
  if (typeof handle !== "string" || handle.length > MAX_HANDLE)
    return { error: "messages.send's handle is text of at most " + String(MAX_HANDLE) + " characters" };
  if (conversation.length === 0 && handle.length === 0) return { error: "messages.send needs a conversation or a handle" };
  if (typeof text !== "string" || text.length > MAX_MESSAGE)
    return { error: "messages.send's text is text of at most " + String(MAX_MESSAGE) + " characters" };
  return { value: { conversation, handle, text } };
};

/** @param {unknown[]} args @param {string} method @returns {{ value: { conversation: string } } | { error: string }} */
const readConversation = (args, method) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: method + " takes one object" };
  const conversation = /** @type {Record<string, unknown>} */ (args[0]).conversation;
  if (typeof conversation !== "string" || conversation.length === 0 || conversation.length > MAX_HANDLE)
    return { error: method + " needs a conversation of 1 to " + String(MAX_HANDLE) + " characters" };
  return { value: { conversation } };
};

/** @param {unknown[]} args @returns {{ value: { conversation: string } } | { error: string }} */
export const readMessagesMarkRead = (args) => readConversation(args, "messages.markRead");

/** @param {unknown[]} args @returns {{ value: { conversation: string } } | { error: string }} */
export const readMessagesRemove = (args) => readConversation(args, "messages.remove");

/** @param {unknown[]} args @returns {{ value: { conversation: string, text: string } } | { error: string }} */
export const readMessagesDraft = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "messages.draft takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const conversation = record.conversation;
  if (typeof conversation !== "string" || conversation.length === 0 || conversation.length > MAX_HANDLE)
    return { error: "messages.draft needs a conversation of 1 to " + String(MAX_HANDLE) + " characters" };
  const text = record.text;
  if (typeof text !== "string" || text.length > MAX_MESSAGE)
    return { error: "messages.draft's text is text of at most " + String(MAX_MESSAGE) + " characters" };
  return { value: { conversation, text } };
};

/**
 * A capture method's optional object, checked: the file it names, when it names one.
 * @param {unknown[]} args
 * @param {string} method
 * @returns {{ value: Record<string, unknown> } | { error: string }}
 */
const readCaptureInput = (args, method) => {
  if (args.length === 0) return { value: {} };
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: method + " takes an optional object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  /** @type {Record<string, unknown>} */
  const value = {};
  if (record.output !== undefined) {
    if (!isFilePath(record.output))
      return { error: method + "'s output is a path of 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL" };
    value.output = record.output;
  }
  return { value };
};

/** @param {unknown[]} args @returns {{ value: Record<string, unknown> } | { error: string }} */
export const readCaptureScreenshot = (args) => readCaptureInput(args, "capture.screenshot");

/**
 * A recording's start, checked: the sound it takes and the file it writes.
 * @param {unknown[]} args
 * @returns {{ value: Record<string, unknown> } | { error: string }}
 */
export const readCaptureStart = (args) => {
  const read = readCaptureInput(args, "capture.start");
  if ("error" in read) return read;
  const record = args.length === 1 ? /** @type {Record<string, unknown>} */ (args[0]) : {};
  const value = read.value;
  if (record.audio !== undefined) {
    if (typeof record.audio !== "string" || !CAPTURE_AUDIO.includes(record.audio))
      return { error: "capture.start's audio is one of " + CAPTURE_AUDIO.join(", ") };
    value.audio = record.audio;
  }
  return { value };
};

/**
 * A workout's start, checked: a kind and whether it records the route or listens to a sensor.
 * @param {unknown[]} args
 * @returns {{ value: { kind: string, gps: boolean, heart: string } } | { error: string }}
 */
export const readWorkoutStart = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "workout.start takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const kind = record.kind;
  if (typeof kind !== "string" || !WORKOUT_KINDS.includes(kind))
    return { error: "workout.start's kind is one of " + WORKOUT_KINDS.join(", ") };
  const gps = record.gps === undefined ? false : record.gps;
  if (typeof gps !== "boolean") return { error: "workout.start's gps must be a boolean" };
  const heart = record.heart === undefined ? "" : record.heart;
  if (typeof heart !== "string" || heart.length > MAX_HANDLE)
    return { error: "workout.start's heart is a device id of at most " + String(MAX_HANDLE) + " characters" };
  return { value: { kind, gps, heart } };
};

/**
 * A workout's update, checked: its id, a title and up to four `{ label, value }` figures.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, title: string, figures: Array<{ label: string, value: string }> } } | { error: string }}
 */
export const readWorkoutUpdate = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "workout.update takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const id = readIdField(record.id, "workout.update", "id");
  if ("error" in id) return id;
  const title = record.title;
  if (typeof title !== "string" || title.length > MAX_WORKOUT_TITLE)
    return { error: "workout.update's title is text of at most " + String(MAX_WORKOUT_TITLE) + " characters" };
  const given = record.figures === undefined ? [] : record.figures;
  if (!Array.isArray(given) || given.length > MAX_FIGURES)
    return { error: "workout.update's figures are at most " + String(MAX_FIGURES) + " entries" };
  /** @type {Array<{ label: string, value: string }>} */
  const figures = [];
  for (const item of given) {
    if (typeof item !== "object" || item === null || Array.isArray(item))
      return { error: "workout.update's figures each take a label and a value" };
    const figure = /** @type {Record<string, unknown>} */ (item);
    if (typeof figure.label !== "string" || figure.label.length > MAX_FIGURE)
      return { error: "workout.update's figure labels are text of at most " + String(MAX_FIGURE) + " characters" };
    if (typeof figure.value !== "string" || figure.value.length > MAX_FIGURE)
      return { error: "workout.update's figure values are text of at most " + String(MAX_FIGURE) + " characters" };
    figures.push({ label: figure.label, value: figure.value });
  }
  return { value: { id: id.value, title, figures } };
};

/** @param {unknown[]} args @param {string} method @returns {{ value: { id: string } } | { error: string }} */
const readWorkoutId = (args, method) => {
  const read = readOneId(args, method, "id");
  return "error" in read ? read : { value: { id: read.value } };
};

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readWorkoutPause = (args) => readWorkoutId(args, "workout.pause");

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readWorkoutResume = (args) => readWorkoutId(args, "workout.resume");

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readWorkoutLap = (args) => readWorkoutId(args, "workout.lap");

/** @param {unknown[]} args @returns {{ value: { id: string } } | { error: string }} */
export const readWorkoutEnd = (args) => readWorkoutId(args, "workout.end");

/**
 * A workout's samples read, checked: its id and the instant to read after.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, since: number } } | { error: string }}
 */
export const readWorkoutSamples = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "workout.samples takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const id = readIdField(record.id, "workout.samples", "id");
  if ("error" in id) return id;
  const since = record.since === undefined ? 0 : record.since;
  if (typeof since !== "number" || !Number.isFinite(since) || since < 0)
    return { error: "workout.samples's since is a time in milliseconds" };
  return { value: { id: id.value, since } };
};

/**
 * A line a workout asks the lock to show, checked.
 * @param {unknown[]} args
 * @returns {{ value: { id: string, text: string } } | { error: string }}
 */
export const readWorkoutAnnounce = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "workout.announce takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const id = readIdField(record.id, "workout.announce", "id");
  if ("error" in id) return id;
  const text = record.text;
  if (typeof text !== "string" || text.trim().length === 0 || text.length > MAX_ANNOUNCE)
    return { error: "workout.announce's text is 1 to " + String(MAX_ANNOUNCE) + " characters" };
  return { value: { id: id.value, text: text.trim() } };
};

/** Whether a value is a calendar day, YYYY-MM-DD. @param {unknown} value @returns {value is string} */
const isDay = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * A span of days to read, checked: both ends YYYY-MM-DD, the first not after the second, at most
 * 366 days.
 * @param {unknown[]} args
 * @returns {{ value: { from: string, to: string } } | { error: string }}
 */
export const readActivityDays = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "activity.days takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const from = record.from;
  const to = record.to;
  if (!isDay(from) || !isDay(to)) return { error: "activity.days's from and to are YYYY-MM-DD" };
  const start = Date.parse(from + "T00:00:00Z");
  const end = Date.parse(to + "T00:00:00Z");
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return { error: "activity.days's from must be before to" };
  if (Math.round((end - start) / 86400000) + 1 > 366) return { error: "activity.days takes at most 366 days" };
  return { value: { from, to } };
};

/**
 * A heart-rate sensor's id, checked.
 * @param {unknown[]} args
 * @param {string} method
 * @returns {{ value: { device: string } } | { error: string }}
 */
const readHeartDevice = (args, method) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: method + " takes one object" };
  const device = /** @type {Record<string, unknown>} */ (args[0]).device;
  if (typeof device !== "string" || device.trim().length === 0 || device.length > MAX_HANDLE)
    return { error: method + " needs a device of 1 to " + String(MAX_HANDLE) + " characters" };
  return { value: { device: device.trim() } };
};

/** @param {unknown[]} args @returns {{ value: { device: string } } | { error: string }} */
export const readHeartConnect = (args) => readHeartDevice(args, "heart.connect");

/** @param {unknown[]} args @returns {{ value: { device: string } } | { error: string }} */
export const readHeartDisconnect = (args) => readHeartDevice(args, "heart.disconnect");

/** The suffix the Bluetooth base UUID adds after a shortened service or characteristic UUID. */
const BLUETOOTH_SUFFIX = "-0000-1000-8000-00805f9b34fb";
/** A BlueZ device address: six hex pairs, upper or lower case, separated by colons. */
const BLUETOOTH_ADDRESS = /^[0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5}$/;

/**
 * A Bluetooth UUID as its full 128-bit lower-case form, or null: a full UUID, or 4 or 8 hex digits
 * expanded with the Bluetooth base UUID.
 * @param {unknown} value
 * @returns {string | null}
 */
const bluetoothUuid = (value) => {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  if (/^[0-9a-f]{4}$/.test(lower)) return "0000" + lower + BLUETOOTH_SUFFIX;
  if (/^[0-9a-f]{8}$/.test(lower)) return lower + BLUETOOTH_SUFFIX;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(lower)) return lower;
  return null;
};

/**
 * One list of service UUIDs in a picker request, checked and deduplicated.
 * @param {unknown} given
 * @param {string} field
 * @returns {{ value: string[] } | { error: string }}
 */
const readBluetoothServices = (given, field) => {
  if (!Array.isArray(given) || given.length > MAX_BLUETOOTH_SERVICES)
    return { error: "bluetooth.pick's " + field + " are at most " + String(MAX_BLUETOOTH_SERVICES) + " UUIDs" };
  /** @type {string[]} */
  const services = [];
  for (const service of given) {
    const uuid = bluetoothUuid(service);
    if (uuid === null) return { error: "bluetooth.pick's " + field + " are full UUIDs or 4 or 8 hex digits" };
    if (!services.includes(uuid)) services.push(uuid);
  }
  return { value: services };
};

/**
 * An app's picker request, checked: the filter services, the optional services that may also be
 * granted, a name or name prefix, and whether every device may be picked.
 * @param {unknown[]} args
 * @returns {{ value: { services: string[], optionalServices: string[], name?: string, namePrefix?: string, all: boolean } } | { error: string }}
 */
export const readBluetoothPick = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "bluetooth.pick takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const readServices = readBluetoothServices(record.services === undefined ? [] : record.services, "services");
  if ("error" in readServices) return readServices;
  const services = readServices.value;
  const readOptional = readBluetoothServices(record.optionalServices === undefined ? [] : record.optionalServices, "optionalServices");
  if ("error" in readOptional) return readOptional;
  const optionalServices = readOptional.value;
  const name = record.name;
  if (name !== undefined && (typeof name !== "string" || name.length > MAX_BLUETOOTH_NAME))
    return { error: "bluetooth.pick's name is text of at most " + String(MAX_BLUETOOTH_NAME) + " characters" };
  const namePrefix = record.namePrefix;
  if (namePrefix !== undefined && (typeof namePrefix !== "string" || namePrefix.length > MAX_BLUETOOTH_NAME))
    return { error: "bluetooth.pick's namePrefix is text of at most " + String(MAX_BLUETOOTH_NAME) + " characters" };
  const all = record.all === undefined ? false : record.all;
  if (typeof all !== "boolean") return { error: "bluetooth.pick's all must be a boolean" };
  /** @type {{ services: string[], optionalServices: string[], name?: string, namePrefix?: string, all: boolean }} */
  const value = { services, optionalServices, all };
  if (typeof name === "string") value.name = name;
  if (typeof namePrefix === "string") value.namePrefix = namePrefix;
  return { value };
};

/**
 * A granted device's address, checked.
 * @param {unknown[]} args
 * @param {string} method
 * @returns {{ value: { device: string } } | { error: string }}
 */
const readBluetoothDevice = (args, method) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: method + " takes one object" };
  const device = /** @type {Record<string, unknown>} */ (args[0]).device;
  if (typeof device !== "string" || !BLUETOOTH_ADDRESS.test(device.trim()))
    return { error: method + " needs a device as an XX:XX:XX:XX:XX:XX address" };
  return { value: { device: device.trim() } };
};

/** @param {unknown[]} args @returns {{ value: { device: string } } | { error: string }} */
export const readBluetoothConnect = (args) => readBluetoothDevice(args, "bluetooth.connect");

/** @param {unknown[]} args @returns {{ value: { device: string } } | { error: string }} */
export const readBluetoothDisconnect = (args) => readBluetoothDevice(args, "bluetooth.disconnect");

/** @param {unknown[]} args @returns {{ value: { device: string } } | { error: string }} */
export const readBluetoothForget = (args) => readBluetoothDevice(args, "bluetooth.forget");

/**
 * The app's granted devices; the call takes no arguments, and an empty object for the layer.
 * @param {unknown[]} args
 * @returns {{ value: Record<string, never> } | { error: string }}
 */
export const readBluetoothDevices = (args) => {
  if (args.length === 0) return { value: {} };
  if (args.length === 1 && typeof args[0] === "object" && args[0] !== null && !Array.isArray(args[0])) return { value: {} };
  return { error: "bluetooth.devices takes no arguments" };
};

/**
 * A device, its service and its characteristic, checked.
 * @param {unknown[]} args
 * @param {string} method
 * @returns {{ value: { device: string, service: string, characteristic: string } } | { error: string }}
 */
const readBluetoothCharacteristic = (args, method) => {
  const read = readBluetoothDevice(args, method);
  if ("error" in read) return read;
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const service = bluetoothUuid(record.service);
  if (service === null) return { error: method + "'s service is a full UUID or 4 or 8 hex digits" };
  const characteristic = bluetoothUuid(record.characteristic);
  if (characteristic === null) return { error: method + "'s characteristic is a full UUID or 4 or 8 hex digits" };
  return { value: { device: read.value.device, service, characteristic } };
};

/** @param {unknown[]} args @returns {{ value: { device: string, service: string, characteristic: string } } | { error: string }} */
export const readBluetoothRead = (args) => readBluetoothCharacteristic(args, "bluetooth.read");

/**
 * A write, checked: the characteristic, base64 bytes of at most 700 characters, and whether BlueZ
 * waits for a response.
 * @param {unknown[]} args
 * @returns {{ value: { device: string, service: string, characteristic: string, value: string, response: boolean } } | { error: string }}
 */
export const readBluetoothWrite = (args) => {
  const read = readBluetoothCharacteristic(args, "bluetooth.write");
  if ("error" in read) return read;
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const value = record.value;
  if (typeof value !== "string" || value.length > MAX_BLUETOOTH_VALUE)
    return { error: "bluetooth.write's value is base64 text of at most " + String(MAX_BLUETOOTH_VALUE) + " characters" };
  const response = record.response === undefined ? true : record.response;
  if (typeof response !== "boolean") return { error: "bluetooth.write's response must be a boolean" };
  return { value: { ...read.value, value, response } };
};

/**
 * A notification request, checked: the characteristic and whether to start or stop it.
 * @param {unknown[]} args
 * @returns {{ value: { device: string, service: string, characteristic: string, on: boolean } } | { error: string }}
 */
export const readBluetoothNotify = (args) => {
  const read = readBluetoothCharacteristic(args, "bluetooth.notify");
  if ("error" in read) return read;
  const on = /** @type {Record<string, unknown>} */ (args[0]).on;
  if (typeof on !== "boolean") return { error: "bluetooth.notify's on must be a boolean" };
  return { value: { ...read.value, on } };
};

/**
 * An app's live state, checked: null to clear it, or `{ label, text, action? }`.
 * @param {unknown[]} args
 * @returns {{ value: { label: string, text: string, action: { id: string, label: string } | null } | null } | { error: string }}
 */
export const readLive = (args) => {
  if (args.length !== 1) return { error: "live.set takes one object or null" };
  if (args[0] === null) return { value: null };
  if (typeof args[0] !== "object" || Array.isArray(args[0])) return { error: "live.set takes one object or null" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const label = record.label;
  const text = record.text;
  if (typeof label !== "string") return { error: "live.set needs a label" };
  if (typeof text !== "string") return { error: "live.set needs a text" };
  if (label.length > MAX_LIVE_LABEL) return { error: "live.set's label is at most " + String(MAX_LIVE_LABEL) + " characters" };
  if (text.length > MAX_LIVE_TEXT) return { error: "live.set's text is at most " + String(MAX_LIVE_TEXT) + " characters" };
  /** @type {{ id: string, label: string } | null} */
  let action = null;
  if (record.action !== undefined && record.action !== null) {
    const given = record.action;
    if (typeof given !== "object" || Array.isArray(given)) return { error: "live.set's action takes an id and a label" };
    const entry = /** @type {Record<string, unknown>} */ (given);
    if (typeof entry.id !== "string" || entry.id.length === 0 || entry.id.length > MAX_LIVE_ACTION)
      return { error: "live.set's action id is 1 to " + String(MAX_LIVE_ACTION) + " characters" };
    if (typeof entry.label !== "string" || entry.label.length > MAX_LIVE_ACTION_LABEL)
      return { error: "live.set's action label is at most " + String(MAX_LIVE_ACTION_LABEL) + " characters" };
    action = { id: entry.id, label: entry.label };
  }
  return { value: { label, text, action } };
};

/**
 * A media picker's one optional argument, checked: the kinds to show, whether more than one may
 * be picked, and how many at most.
 * @param {unknown[]} args
 * @returns {{ value: { kinds: string[], multiple: boolean, max: number } } | { error: string }}
 */
export const readMediaPick = (args) => {
  if (args.length === 0) return { value: { kinds: [...MEDIA_KINDS], multiple: false, max: 1 } };
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "media.pick takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const given = record.kinds === undefined ? [...MEDIA_KINDS] : record.kinds;
  if (!Array.isArray(given) || given.length === 0)
    return { error: "media.pick's kinds take at least one of " + MEDIA_KINDS.join(", ") };
  /** @type {string[]} */
  const kinds = [];
  for (const kind of given) {
    if (typeof kind !== "string" || !MEDIA_KINDS.includes(kind))
      return { error: "media.pick's kinds are any of " + MEDIA_KINDS.join(", ") };
    if (!kinds.includes(kind)) kinds.push(kind);
  }
  const multiple = record.multiple === undefined ? false : record.multiple;
  if (typeof multiple !== "boolean") return { error: "media.pick's multiple must be a boolean" };
  const max = record.max === undefined ? (multiple ? MAX_MEDIA_PICK : 1) : record.max;
  if (typeof max !== "number" || !Number.isInteger(max) || max < 1 || max > MAX_MEDIA_PICK)
    return { error: "media.pick's max is a whole number from 1 to " + String(MAX_MEDIA_PICK) };
  return { value: { kinds, multiple, max } };
};

/**
 * The file a transcode writes when the caller names none: the input's name with `-aac.mp4`.
 * @param {string} input
 * @returns {string}
 */
export const defaultTranscodeOutput = (input) => {
  const at = input.lastIndexOf("/");
  const dir = at < 0 ? "" : input.slice(0, at + 1);
  const name = at < 0 ? input : input.slice(at + 1);
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return dir + base + "-aac.mp4";
};

/**
 * A video to re-encode the sound of, checked: its path and the file to write.
 * @param {unknown[]} args
 * @returns {{ value: { path: string, to?: string } } | { error: string }}
 */
export const readMediaTranscode = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "media.transcode takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  if (!isFilePath(record.path))
    return { error: "media.transcode's path is a path of 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL" };
  /** @type {{ path: string, to?: string }} */
  const value = { path: /** @type {string} */ (record.path) };
  if (record.to !== undefined) {
    if (!isFilePath(record.to))
      return { error: "media.transcode's to is a path of 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL" };
    if (record.to === record.path) return { error: "media.transcode's to must be another file" };
    value.to = /** @type {string} */ (record.to);
  }
  return { value };
};

/**
 * A library hash, checked.
 * @param {unknown} value
 * @param {string} method
 * @returns {{ value: string } | { error: string }}
 */
const readLibraryHash = (value, method) => {
  if (typeof value !== "string" || !MEDIA_HASH.test(value))
    return { error: method + " needs a hash of 24 lowercase hex characters" };
  return { value };
};

/**
 * How a library list is filtered, sorted and paged, checked.
 * @param {unknown[]} args
 * @returns {{ value: Record<string, unknown> } | { error: string }}
 */
export const readLibraryList = (args) => {
  if (args.length === 0) return { value: {} };
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.list takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  /** @type {Record<string, unknown>} */
  const value = {};
  if (record.kind !== undefined) {
    if (typeof record.kind !== "string" || !MEDIA_KINDS.includes(record.kind))
      return { error: "library.list's kind is any of " + MEDIA_KINDS.join(", ") };
    value.kind = record.kind;
  }
  for (const field of ["query", "tag"]) {
    const item = record[field];
    if (item === undefined) continue;
    if (typeof item !== "string" || item.length > MAX_LIBRARY_QUERY)
      return { error: "library.list's " + field + " is text of at most " + String(MAX_LIBRARY_QUERY) + " characters" };
    value[field] = item;
  }
  if (record.sort !== undefined) {
    if (record.sort !== "recent" && record.sort !== "name") return { error: "library.list's sort is recent or name" };
    value.sort = record.sort;
  }
  if (record.offset !== undefined) {
    if (typeof record.offset !== "number" || !Number.isInteger(record.offset) || record.offset < 0)
      return { error: "library.list's offset is a whole number from 0" };
    value.offset = record.offset;
  }
  if (record.limit !== undefined) {
    if (typeof record.limit !== "number" || !Number.isInteger(record.limit) || record.limit < 1 || record.limit > MAX_LIBRARY_LIMIT)
      return { error: "library.list's limit is a whole number from 1 to " + String(MAX_LIBRARY_LIMIT) };
    value.limit = record.limit;
  }
  return { value };
};

/**
 * A library search, checked: the words and how many items to answer.
 * @param {unknown[]} args
 * @returns {{ value: { query: string, limit: number } } | { error: string }}
 */
export const readLibrarySearch = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.search takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const query = record.query;
  if (typeof query !== "string" || query.length === 0 || query.length > MAX_LIBRARY_QUERY)
    return { error: "library.search's query is 1 to " + String(MAX_LIBRARY_QUERY) + " characters" };
  const limit = record.limit === undefined ? 50 : record.limit;
  if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > MAX_LIBRARY_LIMIT)
    return { error: "library.search's limit is a whole number from 1 to " + String(MAX_LIBRARY_LIMIT) };
  return { value: { query, limit } };
};

/**
 * One library item to read, checked.
 * @param {unknown[]} args
 * @returns {{ value: { hash: string } | { path: string } } | { error: string }}
 */
export const readLibraryGet = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.get takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  // An item by its hash, or by the path of a file under the home (what an app that lists files has).
  if (record.hash === undefined && record.path !== undefined) {
    if (!isFilePath(record.path)) return { error: "library.get's path is 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL" };
    return { value: { path: /** @type {string} */ (record.path) } };
  }
  const hash = readLibraryHash(record.hash, "library.get");
  return "error" in hash ? hash : { value: { hash: hash.value } };
};

/**
 * The items whose thumbnails an app asks for, checked: 1 to 60 hashes.
 * @param {unknown[]} args
 * @returns {{ value: { hashes: string[] } } | { error: string }}
 */
export const readLibraryThumbs = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.thumbs takes one object" };
  const hashes = /** @type {Record<string, unknown>} */ (args[0]).hashes;
  if (!Array.isArray(hashes) || hashes.length === 0 || hashes.length > MAX_LIBRARY_THUMBS)
    return { error: "library.thumbs needs 1 to " + String(MAX_LIBRARY_THUMBS) + " hashes" };
  /** @type {string[]} */
  const checked = [];
  for (const value of hashes) {
    const hash = readLibraryHash(value, "library.thumbs");
    if ("error" in hash) return hash;
    checked.push(hash.value);
  }
  return { value: { hashes: checked } };
};

/**
 * A library item's edits, checked: its hash and at least one of title, tags or notes.
 * @param {unknown[]} args
 * @returns {{ value: { hash: string, fields: { title?: string, tags?: string[], notes?: string } } } | { error: string }}
 */
export const readLibraryUpdate = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.update takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const hash = readLibraryHash(record.hash, "library.update");
  if ("error" in hash) return hash;
  /** @type {{ title?: string, tags?: string[], notes?: string }} */
  const fields = {};
  if (record.title !== undefined) {
    if (typeof record.title !== "string" || record.title.length > MAX_LIBRARY_TITLE)
      return { error: "library.update's title is text of at most " + String(MAX_LIBRARY_TITLE) + " characters" };
    fields.title = record.title;
  }
  if (record.tags !== undefined) {
    if (!Array.isArray(record.tags) || record.tags.length > MAX_LIBRARY_TAGS)
      return { error: "library.update's tags are at most " + String(MAX_LIBRARY_TAGS) + " strings" };
    /** @type {string[]} */
    const tags = [];
    for (const tag of record.tags) {
      if (typeof tag !== "string" || tag.length === 0 || tag.length > MAX_LIBRARY_TAG)
        return { error: "library.update's tags are 1 to " + String(MAX_LIBRARY_TAG) + " characters each" };
      tags.push(tag);
    }
    fields.tags = tags;
  }
  if (record.notes !== undefined) {
    if (typeof record.notes !== "string" || record.notes.length > MAX_LIBRARY_NOTES)
      return { error: "library.update's notes are text of at most " + String(MAX_LIBRARY_NOTES) + " characters" };
    fields.notes = record.notes;
  }
  if (fields.title === undefined && fields.tags === undefined && fields.notes === undefined)
    return { error: "library.update needs a title, tags or notes" };
  return { value: { hash: hash.value, fields } };
};

/**
 * One library item to read a transcript of, checked.
 * @param {unknown[]} args
 * @returns {{ value: { hash: string } } | { error: string }}
 */
export const readLibraryTranscript = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.transcript takes one object" };
  const hash = readLibraryHash(/** @type {Record<string, unknown>} */ (args[0]).hash, "library.transcript");
  return "error" in hash ? hash : { value: { hash: hash.value } };
};

/**
 * One library item to transcribe, checked.
 * @param {unknown[]} args
 * @returns {{ value: { hash: string } } | { error: string }}
 */
export const readLibraryTranscribe = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "library.transcribe takes one object" };
  const hash = readLibraryHash(/** @type {Record<string, unknown>} */ (args[0]).hash, "library.transcribe");
  return "error" in hash ? hash : { value: { hash: hash.value } };
};

/** The effects `system.vibrate` plays. */
export const VIBRATE_EFFECTS = Object.freeze(["tap", "drop", "win"]);

/** The app id pattern `apps.open` and `home.open` take. */
const APP_ID = /^[a-z0-9-]{1,40}$/;
/** A route inside an opened app's origin: a path, with an optional query and hash, never an address. */
const ROUTE = /^\/(?!\/)/;
/** A terminal session id, as the backend makes it (`t` and a number). */
const SESSION_ID = /^t[0-9]{1,10}$/;

/** Whether a value is a terminal dimension: a whole number from 1 to `MAX_TERMINAL_SIZE`. */
/** @param {unknown} value @returns {boolean} */
const isSize = (value) =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_TERMINAL_SIZE;

/** Whether a value is one of the backend's terminal session ids. */
/** @param {unknown} value @returns {boolean} */
const isSessionId = (value) => typeof value === "string" && SESSION_ID.test(value);

/** Whether a value is a photo's name: a path relative to Pictures of 1 to `MAX_PHOTO_NAME` characters, with no leading `/`, no `\` and no empty, `.` or `..` segment. */
/** @param {unknown} value @returns {boolean} */
const isPhotoName = (value) =>
  typeof value === "string" &&
  value.length >= 1 &&
  value.length <= MAX_PHOTO_NAME &&
  !value.startsWith("/") &&
  !value.includes("\\") &&
  !value.includes("\u0000") &&
  value.split("/").every((part) => part.length > 0 && part !== "." && part !== "..");

/** Whether a value is a list of 1 to `MAX_PHOTO_NAMES` photo names. */
/** @param {unknown} value @returns {boolean} */
const isPhotoNames = (value) => Array.isArray(value) && value.length >= 1 && value.length <= MAX_PHOTO_NAMES && value.every(isPhotoName);

/** Whether a value is a track's id: 1 to `MAX_MEDIA_TRACK_ID` characters. */
/** @param {unknown} value @returns {boolean} */
const isTrackId = (value) => typeof value === "string" && value.length >= 1 && value.length <= MAX_MEDIA_TRACK_ID;

/** Whether a value is a list of 1 to `MAX_MEDIA_TRACKS` track ids. */
/** @param {unknown} value @returns {boolean} */
const isTrackIds = (value) => Array.isArray(value) && value.length >= 1 && value.length <= MAX_MEDIA_TRACKS && value.every(isTrackId);

/** Whether a value is an album's id: 1 to `MAX_ALBUM_ID` characters. */
/** @param {unknown} value @returns {boolean} */
const isAlbumId = (value) => typeof value === "string" && value.length >= 1 && value.length <= MAX_ALBUM_ID;

/** Whether a value is a list of 1 to `MAX_ALBUM_IDS` album ids. */
/** @param {unknown} value @returns {boolean} */
const isAlbumIds = (value) => Array.isArray(value) && value.length >= 1 && value.length <= MAX_ALBUM_IDS && value.every(isAlbumId);

/** Whether a value is a path relative to the home: 0 to `MAX_PATH` characters, with no NUL and no leading `/`. */
/** @param {unknown} value @returns {boolean} */
const isPath = (value) =>
  typeof value === "string" && value.length <= MAX_PATH && !value.includes("\u0000") && !value.startsWith("/");

/** Whether a value is a file's name: 1 to `MAX_FILE_NAME` characters, with no `/` or NUL, not `.` or `..`. */
/** @param {unknown} value @returns {boolean} */
const isFileName = (value) =>
  typeof value === "string" &&
  value.length >= 1 &&
  value.length <= MAX_FILE_NAME &&
  value !== "." &&
  value !== ".." &&
  !value.includes("/") &&
  !value.includes("\u0000");

/** Whether a value is a path relative to the home that is not the home itself. */
/** @param {unknown} value @returns {boolean} */
const isFilePath = (value) => typeof value === "string" && value.length >= 1 && isPath(value);

/** Whether a value is a list of 1 to `MAX_FILE_BATCH` paths, none the home itself. */
/** @param {unknown} value @returns {boolean} */
const isFilePaths = (value) => Array.isArray(value) && value.length >= 1 && value.length <= MAX_FILE_BATCH && value.every(isFilePath);

/**
 * A `computer.sessions` call's optional argument: either none, or one object with an optional
 * paired computer id. Unknown fields are dropped.
 * @param {unknown[]} args
 * @returns {{ value: { computer?: string } } | { error: string }}
 */
export const readComputerSessions = (args) => {
  if (args.length === 0) return { value: {} };
  if (args.length !== 1) return { error: "computer.sessions takes no arguments or one object" };
  const input = args[0];
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return { error: "computer.sessions takes one object" };
  const record = /** @type {Record<string, unknown>} */ (input);
  /** @type {{ computer?: string }} */
  const value = {};
  if (record.computer !== undefined) {
    if (typeof record.computer !== "string" || record.computer.length < 1 || record.computer.length > MAX_COMPUTER_ID)
      return { error: "computer.sessions's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
    value.computer = record.computer;
  }
  return { value };
};

/**
 * A `computer.transcript` call's one argument, checked: the paired computer id, the session
 * target, an optional older-row cursor and an optional limit up to `MAX_SESSION_LIMIT`.
 * @param {unknown[]} args
 * @returns {{ value: { computer: string, target: string, before?: string, limit?: number } } | { error: string }}
 */
export const readComputerTranscript = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "computer.transcript takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const computer = record.computer;
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.transcript's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record.target;
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.transcript's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  /** @type {{ computer: string, target: string, before?: string, limit?: number }} */
  const value = { computer, target };
  if (record.before !== undefined) {
    const before = record.before;
    if (typeof before !== "string" || before.length < 1 || before.length > MAX_SESSION_CURSOR)
      return { error: "computer.transcript's before is 1 to " + String(MAX_SESSION_CURSOR) + " characters" };
    value.before = before;
  }
  if (record.limit !== undefined) {
    const limit = record.limit;
    if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > MAX_SESSION_LIMIT)
      return { error: "computer.transcript's limit is a whole number from 1 to " + String(MAX_SESSION_LIMIT) };
    value.limit = limit;
  }
  return { value };
};

/**
 * A `computer.send` call's one argument: the paired computer, the session target and the message.
 * @param {unknown[]} args
 * @returns {{ value: { computer: string, target: string, text: string } } | { error: string }}
 */
export const readComputerSend = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "computer.send takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const computer = record.computer;
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.send's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record.target;
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.send's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  const text = record.text;
  if (typeof text !== "string" || text.trim().length < 1 || text.length > MAX_SESSION_TEXT)
    return { error: "computer.send's text is 1 to " + String(MAX_SESSION_TEXT) + " characters" };
  return { value: { computer, target, text } };
};

/** The agents a `computer.start` call may name (empty for the folder's default). */
export const COMPUTER_START_AGENTS = Object.freeze(["claude", "codex", "opencode", "light-agent"]);


/**
 * A `computer.approval` call's one argument: the paired computer, the session target and the
 * approval mode (`ask`, `auto`, `plan` or `full`).
 * @param {unknown[]} args
 * @returns {{ value: { computer: string, target: string, mode: string } } | { error: string }}
 */
export const readComputerApproval = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "computer.approval takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const computer = record.computer;
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.approval's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record.target;
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.approval's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  const mode = record.mode;
  if (typeof mode !== "string" || !APPROVAL_MODES.includes(mode))
    return { error: "computer.approval's mode is ask, auto, plan or full" };
  return { value: { computer, target, mode } };
};

/**
 * A `computer.start` call's one argument: the paired computer, and the folder, prompt, agent,
 * resume and assistant fields that start a session or the assistant.
 * @param {unknown[]} args
 * @returns {{ value: { computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean } } | { error: string }}
 */
export const readComputerStart = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "computer.start takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const computer = record.computer;
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.start's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  let assistant = false;
  if (record.assistant !== undefined) {
    if (typeof record.assistant !== "boolean") return { error: "computer.start's assistant is true or false" };
    assistant = record.assistant;
  }
  /** @type {{ computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean }} */
  const value = { computer };
  if (record.folder !== undefined) {
    const folder = record.folder;
    if (typeof folder !== "string" || folder.length < 1 || folder.length > MAX_PATH || folder.includes("\u0000"))
      return { error: "computer.start's folder is 1 to " + String(MAX_PATH) + " characters, with no NUL" };
    if (!folder.startsWith("/")) return { error: "computer.start's folder must be an absolute path" };
    if (assistant) return { error: "computer.start takes no folder for the assistant" };
    value.folder = folder;
  } else if (!assistant) {
    return { error: "computer.start's folder is 1 to " + String(MAX_PATH) + " characters, with no NUL" };
  }
  if (assistant) value.assistant = true;
  if (record.prompt !== undefined) {
    const prompt = record.prompt;
    if (typeof prompt !== "string" || prompt.length > MAX_SESSION_TEXT)
      return { error: "computer.start's prompt is text of at most " + String(MAX_SESSION_TEXT) + " characters" };
    value.prompt = prompt;
  }
  if (record.agent !== undefined) {
    const agent = record.agent;
    if (typeof agent !== "string") return { error: "computer.start's agent must be a string" };
    if (agent.length > 0 && !COMPUTER_START_AGENTS.includes(agent))
      return { error: "computer.start's agent is claude, codex, opencode, light-agent or empty" };
    value.agent = agent;
  }
  if (record.resume !== undefined) {
    const resume = record.resume;
    if (typeof resume !== "string" || resume.length > MAX_SESSION_TARGET)
      return { error: "computer.start's resume is at most " + String(MAX_SESSION_TARGET) + " characters" };
    value.resume = resume;
  }
  return { value };
};

/**
 * A `computer.answer` call's one argument: the paired computer, session target, request id, and
 * the optional state, choice, question answers and message.
 * @param {unknown[]} args
 * @returns {{ value: { computer: string, target: string, id: string, state?: "answered" | "cancelled", choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string } } | { error: string }}
 */
export const readComputerAnswer = (args) => {
  if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0]))
    return { error: "computer.answer takes one object" };
  const record = /** @type {Record<string, unknown>} */ (args[0]);
  const computer = record.computer;
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.answer's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record.target;
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.answer's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  const id = record.id;
  if (typeof id !== "string" || id.length < 1 || id.length > MAX_SESSION_ID)
    return { error: "computer.answer's id is 1 to " + String(MAX_SESSION_ID) + " characters" };
  /** @type {{ computer: string, target: string, id: string, state?: "answered" | "cancelled", choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }} */
  const value = { computer, target, id };
  if (record.state !== undefined) {
    const state = record.state;
    if (state !== "answered" && state !== "cancelled")
      return { error: "computer.answer's state is answered or cancelled" };
    value.state = state;
  }
  if (record.choice !== undefined) {
    const choice = record.choice;
    if (typeof choice !== "string" || choice.length > MAX_SESSION_CHOICE)
      return { error: "computer.answer's choice is text of at most " + String(MAX_SESSION_CHOICE) + " characters" };
    value.choice = choice;
  }
  if (record.message !== undefined) {
    const message = record.message;
    if (typeof message !== "string" || message.length > MAX_SESSION_TEXT)
      return { error: "computer.answer's message is text of at most " + String(MAX_SESSION_TEXT) + " characters" };
    value.message = message;
  }
  if (record.answers !== undefined) {
    const raw = record.answers;
    if (!Array.isArray(raw) || raw.length > MAX_SESSION_ANSWERS)
      return { error: "computer.answer's answers is an array of at most " + String(MAX_SESSION_ANSWERS) + " answers" };
    /** @type {Array<{ question: string, labels: string[], text: string }>} */
    const answers = [];
    for (const entry of raw) {
      if (typeof entry !== "object" || entry === null || Array.isArray(entry))
        return { error: "computer.answer's answers are objects with question, labels and text" };
      const item = /** @type {Record<string, unknown>} */ (entry);
      const question = item.question;
      if (typeof question !== "string" || question.length > MAX_SESSION_QUESTION)
        return { error: "computer.answer's answer question is text of at most " + String(MAX_SESSION_QUESTION) + " characters" };
      const labels = [];
      if (item.labels !== undefined) {
        if (!Array.isArray(item.labels) || item.labels.length > MAX_SESSION_LABELS)
          return { error: "computer.answer's answer labels are at most " + String(MAX_SESSION_LABELS) + " strings" };
        for (const label of item.labels) {
          if (typeof label !== "string" || label.length > MAX_SESSION_ID)
            return { error: "computer.answer's answer labels are strings of at most " + String(MAX_SESSION_ID) + " characters" };
          labels.push(label);
        }
      }
      const text = item.text === undefined ? "" : item.text;
      if (typeof text !== "string" || text.length > MAX_SESSION_TEXT)
        return { error: "computer.answer's answer text is text of at most " + String(MAX_SESSION_TEXT) + " characters" };
      answers.push({ question, labels, text });
    }
    value.answers = answers;
  }
  return { value };
};

/**
 * Why the method's arguments are wrong, or null when they are right. Methods other than notify,
 * home.open, apps.open, the keyboard's, the terminal's, the camera's, the photos', the files', the
 * media's and the music's take none.
 * @param {string} method
 * @param {unknown[]} args
 * @returns {string | null}
 */
export const argumentError = (method, args) => {
  if (method === "stores.request")
    return args.length === 1 && typeof args[0] === "object" && args[0] !== null ? null : "stores.request takes one rpc frame";
  if (method === "people.pick") {
    const read = readPick(args);
    return "error" in read ? read.error : null;
  }
  if (method === "calls.dial") {
    const read = readDial(args);
    return "error" in read ? read.error : null;
  }
  if (method === "messages.compose") {
    const read = readCompose(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.save") {
    const read = readPeopleSave(args);
    return "error" in read ? read.error : null;
  }
  if (method === "tasks.contribute") {
    const read = readContribute(args);
    return "error" in read ? read.error : null;
  }
  if (method === "page.send") {
    const read = readPageSend(args);
    return "error" in read ? read.error : null;
  }
  if (method === "calls.report") {
    const read = readCallReport(args);
    return "error" in read ? read.error : null;
  }
  if (method === "messages.deliver") {
    const read = readMessageDeliver(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.create") {
    const read = readPeopleCreate(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.update") {
    const read = readPeopleUpdate(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.remove") {
    const read = readPeopleRemove(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.favorite") {
    const read = readPeopleFavorite(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.setMe") {
    const read = readPeopleSetMe(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.link") {
    const read = readPeopleLink(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.unlink") {
    const read = readPeopleUnlink(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.import") {
    const read = readPeopleImport(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.export") {
    const read = readPeopleExport(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.addAccount") {
    const read = readPeopleAddAccount(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.removeAccount") {
    const read = readPeopleRemoveAccount(args);
    return "error" in read ? read.error : null;
  }
  if (method === "people.syncAccount") {
    const read = readPeopleSyncAccount(args);
    return "error" in read ? read.error : null;
  }
  if (method === "calls.place") {
    const read = readCallPlace(args);
    return "error" in read ? read.error : null;
  }
  if (method === "calls.forget") {
    const read = readCallsForget(args);
    return "error" in read ? read.error : null;
  }
  if (method === "messages.send") {
    const read = readMessagesSend(args);
    return "error" in read ? read.error : null;
  }
  if (method === "messages.markRead") {
    const read = readMessagesMarkRead(args);
    return "error" in read ? read.error : null;
  }
  if (method === "messages.remove") {
    const read = readMessagesRemove(args);
    return "error" in read ? read.error : null;
  }
  if (method === "messages.draft") {
    const read = readMessagesDraft(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.start") {
    const read = readWorkoutStart(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.update") {
    const read = readWorkoutUpdate(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.pause") {
    const read = readWorkoutPause(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.resume") {
    const read = readWorkoutResume(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.lap") {
    const read = readWorkoutLap(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.end") {
    const read = readWorkoutEnd(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.samples") {
    const read = readWorkoutSamples(args);
    return "error" in read ? read.error : null;
  }
  if (method === "workout.announce") {
    const read = readWorkoutAnnounce(args);
    return "error" in read ? read.error : null;
  }
  if (method === "lock.workout.control" || method === "home.workout.control")
    return args.length === 1 && typeof args[0] === "string" && WORKOUT_CONTROLS.includes(args[0]) ? null : method + " takes one of " + WORKOUT_CONTROLS.join(", ");
  if (method === "lock.live.action" || method === "home.live.action")
    return args.length === 2 && typeof args[0] === "string" && APP_ID.test(args[0]) && typeof args[1] === "string" && args[1].length >= 1 && args[1].length <= MAX_LIVE_ACTION
      ? null
      : method + " takes an app's id and an action id of 1 to " + String(MAX_LIVE_ACTION) + " characters";
  if (method === "activity.days") {
    const read = readActivityDays(args);
    return "error" in read ? read.error : null;
  }
  if (method === "heart.connect") {
    const read = readHeartConnect(args);
    return "error" in read ? read.error : null;
  }
  if (method === "heart.disconnect") {
    const read = readHeartDisconnect(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.pick") {
    const read = readBluetoothPick(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.devices") {
    const read = readBluetoothDevices(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.connect") {
    const read = readBluetoothConnect(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.disconnect") {
    const read = readBluetoothDisconnect(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.forget") {
    const read = readBluetoothForget(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.read") {
    const read = readBluetoothRead(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.write") {
    const read = readBluetoothWrite(args);
    return "error" in read ? read.error : null;
  }
  if (method === "bluetooth.notify") {
    const read = readBluetoothNotify(args);
    return "error" in read ? read.error : null;
  }
  if (method === "live.set") {
    const read = readLive(args);
    return "error" in read ? read.error : null;
  }
  if (method === "media.pick") {
    const read = readMediaPick(args);
    return "error" in read ? read.error : null;
  }
  if (method === "media.transcode") {
    const read = readMediaTranscode(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.list") {
    const read = readLibraryList(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.search") {
    const read = readLibrarySearch(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.get") {
    const read = readLibraryGet(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.thumbs") {
    const read = readLibraryThumbs(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.update") {
    const read = readLibraryUpdate(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.transcript") {
    const read = readLibraryTranscript(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.transcribe") {
    const read = readLibraryTranscribe(args);
    return "error" in read ? read.error : null;
  }
  if (method === "library.transcribeState") return args.length === 0 ? null : "library.transcribeState takes no arguments";
  if (method === "computer.sessions") {
    const read = readComputerSessions(args);
    return "error" in read ? read.error : null;
  }
  if (method === "computer.transcript") {
    const read = readComputerTranscript(args);
    return "error" in read ? read.error : null;
  }
  if (method === "computer.send") {
    const read = readComputerSend(args);
    return "error" in read ? read.error : null;
  }
  if (method === "computer.answer") {
    const read = readComputerAnswer(args);
    return "error" in read ? read.error : null;
  }
  if (method === "computer.approval") {
    const read = readComputerApproval(args);
    return "error" in read ? read.error : null;
  }
  if (method === "computer.start") {
    const read = readComputerStart(args);
    return "error" in read ? read.error : null;
  }
  if (method === "notify") {
    const read = readNotify(args);
    return "error" in read ? read.error : null;
  }
  if (method === "games.save") {
    const read = readGameSave(args);
    return "error" in read ? read.error : null;
  }
  if (method === "games.progress") {
    const read = readGameProgress(args);
    return "error" in read ? read.error : null;
  }
  if (method === "tile.set") {
    const read = readTile(args);
    return "error" in read ? read.error : null;
  }
  if (method === "system.vibrate")
    return args.length === 1 && typeof args[0] === "string" && VIBRATE_EFFECTS.includes(args[0]) ? null : "system.vibrate takes one of " + VIBRATE_EFFECTS.join(", ");
  if (method === "home.open" || method === "home.live.open")
    return args.length === 1 && typeof args[0] === "string" && APP_ID.test(args[0]) ? null : method + " takes an app's id";
  if (method === "apps.open") {
    if ((args.length !== 1 && args.length !== 2) || typeof args[0] !== "string" || !APP_ID.test(args[0])) return "apps.open takes an app's id and an optional route";
    if (args.length === 1) return null;
    const route = args[1];
    if (typeof route !== "string" || route.length > MAX_ROUTE || !ROUTE.test(route)) return "apps.open's route is a path of at most " + String(MAX_ROUTE) + " characters";
    return null;
  }
  if (method === "keyboard.type")
    return args.length === 1 && typeof args[0] === "string" && args[0].length > 0 && args[0].length <= MAX_TYPED ? null : "keyboard.type takes text of 1 to " + String(MAX_TYPED) + " characters";
  if (method === "keyboard.key") {
    const read = readKeyboardKey(args);
    return "error" in read ? read.error : null;
  }
  if (method === "keyboard.height")
    return args.length === 1 && typeof args[0] === "number" && Number.isFinite(args[0]) && args[0] >= 0 && args[0] <= 1000 ? null : "keyboard.height takes its height in pixels, 0 to 1000";
  if (method === "terminal.open")
    return args.length === 2 && isSize(args[0]) && isSize(args[1]) ? null : "terminal.open takes a column count and a row count, 1 to " + String(MAX_TERMINAL_SIZE);
  if (method === "terminal.attach" || method === "terminal.close")
    return args.length === 1 && isSessionId(args[0]) ? null : method + " takes a session id";
  if (method === "terminal.write")
    return args.length === 2 && isSessionId(args[0]) && typeof args[1] === "string" && args[1].length <= MAX_TERMINAL_DATA ? null : "terminal.write takes a session id and text of at most " + String(MAX_TERMINAL_DATA) + " characters";
  if (method === "terminal.resize")
    return args.length === 3 && isSessionId(args[0]) && isSize(args[1]) && isSize(args[2]) ? null : "terminal.resize takes a session id, a column count and a row count, 1 to " + String(MAX_TERMINAL_SIZE);
  if (method === "camera.select")
    return args.length === 1 && typeof args[0] === "string" && args[0].length >= 1 && args[0].length <= MAX_CAMERA_ID ? null : "camera.select takes a camera id of 1 to " + String(MAX_CAMERA_ID) + " characters";
  if (method === "capture.screenshot" || method === "capture.start") {
    const read = method === "capture.start" ? readCaptureStart(args) : readCaptureScreenshot(args);
    return "error" in read ? read.error : null;
  }
  if (method === "photos.thumbs")
    return args.length === 1 && isPhotoNames(args[0]) ? null : "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters relative to Pictures, with no leading / and no empty or .. segment";
  if (method === "photos.view" || method === "photos.delete")
    return args.length === 1 && isPhotoName(args[0]) ? null : method + " takes a photo's name of 1 to " + String(MAX_PHOTO_NAME) + " characters relative to Pictures, with no leading / and no empty or .. segment";
  if (method === "files.read") {
    if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0])) return "files.read takes one object";
    const record = /** @type {Record<string, unknown>} */ (args[0]);
    if (!isPath(record.path)) return "files.read's path is a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
    if (record.as !== undefined && record.as !== "text" && record.as !== "bytes") return "files.read's as is text or bytes";
    return null;
  }
  if (method === "files.write") {
    if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0])) return "files.write takes one object";
    const record = /** @type {Record<string, unknown>} */ (args[0]);
    if (!isPath(record.path)) return "files.write's path is a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
    if ((record.text === undefined) === (record.data === undefined)) return "files.write needs text or data, not both";
    if (record.text !== undefined && typeof record.text !== "string") return "files.write's text is a string";
    if (record.data !== undefined && typeof record.data !== "string") return "files.write's data is base64 text";
    return null;
  }
  if (method === "files.stat") {
    if (args.length !== 1 || typeof args[0] !== "object" || args[0] === null || Array.isArray(args[0])) return "files.stat takes one object";
    const record = /** @type {Record<string, unknown>} */ (args[0]);
    if (!isPath(record.path)) return "files.stat's path is a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
    return null;
  }
  if (method === "files.list" || method === "files.createFolder" || method === "files.remove")
    return args.length === 1 && isPath(args[0]) ? null : method + " takes a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
  if (method === "files.rename")
    return args.length === 2 && isPath(args[0]) && isFileName(args[1])
      ? null
      : "files.rename takes a path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL, and a name of 1 to " + String(MAX_FILE_NAME) + " characters, without / or NUL, not . or ..";
  if (method === "files.move" || method === "files.copy")
    return args.length === 2 && isFilePaths(args[0]) && isPath(args[1])
      ? null
      : method + " takes 1 to " + String(MAX_FILE_BATCH) + " paths, each 1 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL, and a folder path of 0 to " + String(MAX_PATH) + " characters, relative to the home, with no NUL";
  if (method === "media.play") {
    if (args.length !== 2 || !isTrackIds(args[0]))
      return "media.play takes 1 to " + String(MAX_MEDIA_TRACKS) + " track ids, each 1 to " + String(MAX_MEDIA_TRACK_ID) + " characters, and an index";
    const length = /** @type {unknown[]} */ (args[0]).length;
    const index = args[1];
    return typeof index === "number" && Number.isInteger(index) && index >= 0 && index < length
      ? null
      : "media.play's index is a whole number from 0 to " + String(length - 1);
  }
  if (method === "media.seek")
    return args.length === 1 && typeof args[0] === "number" && Number.isFinite(args[0]) && args[0] >= 0 && args[0] <= 1 ? null : "media.seek takes a ratio from 0 to 1";
  if (method === "media.shuffle" || method === "media.repeat") return args.length === 1 && typeof args[0] === "boolean" ? null : method + " takes a boolean";
  if (method === "music.covers")
    return args.length === 1 && isAlbumIds(args[0]) ? null : "music.covers takes 1 to " + String(MAX_ALBUM_IDS) + " album ids, each 1 to " + String(MAX_ALBUM_ID) + " characters";
  if (method === "window.setTitle")
    return args.length === 1 && typeof args[0] === "string" && args[0].trim().length >= 1 && args[0].trim().length <= MAX_WINDOW_TITLE
      ? null
      : "window.setTitle takes a title of 1 to " + String(MAX_WINDOW_TITLE) + " characters";
  if (method === "window.fullscreen" || method === "window.keepAwake")
    return args.length === 1 && typeof args[0] === "boolean" ? null : method + " takes a boolean";
  if (method === "owner.confirm") {
    const bytes = args.length === 1 && typeof args[0] === "string" ? new TextEncoder().encode(args[0]).length : 0;
    return bytes >= 1 && bytes <= MAX_CONFIRM_ACTION ? null : "owner.confirm takes one string of 1 to " + String(MAX_CONFIRM_ACTION) + " bytes of UTF-8";
  }
  return args.length === 0 ? null : method + " takes no arguments";
};

/**
 * Code that dispatches one JSON-string CustomEvent in the frame's isolated world.
 * @param {string} name
 * @param {string} detail
 * @returns {string}
 */
export const wireCode = (name, detail) =>
  "window.dispatchEvent(new CustomEvent(" + JSON.stringify(name) + ",{detail:" + JSON.stringify(detail) + "}))";

/**
 * An rpc frame to the app, as code the frame runs.
 * @param {unknown} frame
 * @returns {string}
 */
export const messageCode = (frame) => wireCode(MESSAGE_EVENT, JSON.stringify(frame));
