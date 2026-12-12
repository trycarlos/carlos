/**
 * @file The channel between an installed Light app and the shell (ARCHITECTURE.md, "The host API").
 * The app dispatches `carlos-request` CustomEvents carrying `@lightstart/rpc` frames; a
 * document-start content script in an isolated world holds a per-frame token and relays each one
 * through the console; the shell answers, mirrors a value or relays an event by `executeScript`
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

/** The directions and states an app's call report may name. */
export const CALL_DIRECTIONS = Object.freeze(["in", "out"]);
export const CALL_STATES = Object.freeze(["ringing", "dialing", "active", "held", "ended"]);

/** The highest app API level carlOS serves. */
export const API_LEVEL = 4;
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
  "lock.unlock": null,
  "lock.opened": null,
  "lock.shown": null,
  "lock.music": null,
  "lock.music.toggle": null,
  "lock.music.next": null,
  "lock.music.previous": null,
  "home.info": null,
  "home.lines": null,
  "home.apps": null,
  "home.music": null,
  "home.music.toggle": null,
  "home.music.next": null,
  "home.music.previous": null,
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
});

/**
 * The level each method belongs to: a method is added at a level and never changed in place.
 * Every method carlOS serves today is level 1, except `apps.open`, `terminal.*`, `camera.*`,
 * `photos.*`, the files' level 2 methods, `media.*`, `music.*` and `stores.request`, added at
 * level 2, and `window.setTitle`, `files.move`, `files.copy`, the games' methods, `tile.set` and
 * `system.vibrate`, added at level 3.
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
export const KEYBOARD_KEYS = Object.freeze(["Backspace", "Enter", "ArrowLeft", "ArrowRight"]);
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
  if (app.kind === "lockscreen")
    return method === "app.info" || isLockMethod(method) ? null : app.name + " may only use the lock screen's methods";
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

/** Whether a value is a photo's name: 1 to `MAX_PHOTO_NAME` characters, with no `/` and no `..`. */
/** @param {unknown} value @returns {boolean} */
const isPhotoName = (value) =>
  typeof value === "string" && value.length >= 1 && value.length <= MAX_PHOTO_NAME && !value.includes("/") && !value.includes("..");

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
  if (method === "home.open")
    return args.length === 1 && typeof args[0] === "string" && APP_ID.test(args[0]) ? null : "home.open takes an app's id";
  if (method === "apps.open") {
    if ((args.length !== 1 && args.length !== 2) || typeof args[0] !== "string" || !APP_ID.test(args[0])) return "apps.open takes an app's id and an optional route";
    if (args.length === 1) return null;
    const route = args[1];
    if (typeof route !== "string" || route.length > MAX_ROUTE || !ROUTE.test(route)) return "apps.open's route is a path of at most " + String(MAX_ROUTE) + " characters";
    return null;
  }
  if (method === "keyboard.type")
    return args.length === 1 && typeof args[0] === "string" && args[0].length > 0 && args[0].length <= MAX_TYPED ? null : "keyboard.type takes text of 1 to " + String(MAX_TYPED) + " characters";
  if (method === "keyboard.key")
    return args.length === 1 && typeof args[0] === "string" && KEYBOARD_KEYS.includes(args[0]) ? null : "keyboard.key takes one of " + KEYBOARD_KEYS.join(", ");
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
  if (method === "photos.thumbs")
    return args.length === 1 && isPhotoNames(args[0]) ? null : "photos.thumbs takes 1 to " + String(MAX_PHOTO_NAMES) + " photo names, each 1 to " + String(MAX_PHOTO_NAME) + " characters without / or ..";
  if (method === "photos.view" || method === "photos.delete")
    return args.length === 1 && isPhotoName(args[0]) ? null : method + " takes a photo's name of 1 to " + String(MAX_PHOTO_NAME) + " characters, without / or ..";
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
 * An rpc frame to the app, as `executeScript` code.
 * @param {unknown} frame
 * @returns {string}
 */
export const messageCode = (frame) => wireCode(MESSAGE_EVENT, JSON.stringify(frame));
