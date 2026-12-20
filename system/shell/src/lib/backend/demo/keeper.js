/**
 * @file What keeps carlOS's models and owns the device where no backend does: the demo's worker in
 * a tab (src/worker.js) and the native tools (system/backend/tools/demo/). Given a way to load the demo, it
 * seeds the stores with the demo's rows when they are first opened empty, answers the contract's
 * calls with the demo's handlers and relays the events they send (lib/backend/events.js), answers
 * carlOS's actions (`@carlos/models/actions.ts`) over its own rows with the rules the backend uses
 * (`@carlos/models/tasks-rules.ts`), and owns the device's readings, the demo's made-up ones
 * (device.ts), mirrored to the page with the device's actions on them, as the backend does on the
 * phone. The demo draws no lock, so its `lock` leaves the session reading unlocked and nobody is
 * shut out; `demo.setLocked` gives the lock client's word in its place (a test puts the lock up
 * with it), and an `unlock` the demo answered ok takes the lock down.
 */
import { event, signal } from "@lightstart/light/signals";
import { BACKEND_EVENTS, PAGE_NOW } from "../events.js";
import { DEVICE_ACTION_NAMES, READING_NAMES, readingSignal } from "@carlos/models/device.ts";
import { numberField, recordField, textField } from "@carlos/models/actions.ts";
import { dateOf, parseTask, toggledDuty } from "@carlos/models/tasks-rules.ts";
import { createDemoDevice } from "./device.ts";
import call from "../../../models/call.js";
import contact from "../../../models/contact.js";
import conversation from "../../../models/conversation.js";
import duty from "../../../models/duty.js";
import installed from "../../../models/installed.js";
import message from "../../../models/message.js";
import person from "../../../models/person.js";
import photo from "../../../models/photo.js";
import project from "../../../models/project.js";
import record from "../../../models/record.js";
import task from "../../../models/task.js";
import album from "../../../models/album.js";
import track from "../../../models/track.js";

/** @import { Store } from "@lightstart/light/model/types.ts" */
/** @import { MirrorSignal } from "@lightstart/rpc" */
/** @import { WorkerDefinition } from "@lightstart/app/serve" */
/** @import { Reading } from "@carlos/models/device.ts" */
/** @import { DemoRows } from "./handlers.ts" */
/** @import { Emitter } from "@lightstart/light/signals" */
/** @typedef {(args: unknown[]) => Promise<unknown>} Handler */
/** @typedef {(emit: (name: string, value: unknown) => void, now: () => number) => Promise<{ handlers: Map<string, Handler>, rows: DemoRows }>} Load */

/**
 * Seed the stores from the demo's data, once: nothing when they already hold the demo's apps.
 * @param {Store} store
 * @param {DemoRows} demo
 */
const seed = async (store, demo) => {
  if ((await store.count("installed")) > 0 || (await store.count("task")) > 0) return;
  for (const row of demo.projects) await project.add(row);
  for (const row of demo.tasks) await task.add(row);
  for (const row of demo.duties) await duty.add(row);
  for (const row of demo.contacts) await contact.add(row);
  for (const row of demo.persons) await person.add(row);
  for (const row of demo.records) await record.add(row);
  for (const row of demo.calls) await call.add(row);
  for (const row of demo.conversations) await conversation.add(row);
  for (const row of demo.messages) await message.add(row);
  for (const row of demo.photos) await photo.add(row);
  for (const row of demo.albums) await album.add(row);
  for (const row of demo.tracks) await track.add(row);
  for (const row of demo.installed) await installed.add(row);
};

const demoDeviceParts = () => {
  const demoDevice = createDemoDevice();
  const readings = new Map(READING_NAMES.map((name) => [name, signal(/** @type {Reading<unknown>} */ ({ value: null, error: "" }))]));
  const showDevice = () => {
    const now = demoDevice.readings();
    for (const name of READING_NAMES) {
      const reading = readings.get(name);
      const next = { value: now[name] ?? null, error: "" };
      if (reading !== undefined && JSON.stringify(reading.peek()) !== JSON.stringify(next)) reading.value = next;
    }
  };
  showDevice();
  /** @type {Record<string, { signal: MirrorSignal<unknown>, owner: boolean }>} */
  const mirror = {};
  for (const [name, reading] of readings) mirror[readingSignal(name)] = { signal: /** @type {MirrorSignal<unknown>} */ (reading), owner: true };
  /** @type {Record<string, (payload: unknown) => null>} */
  const actions = {};
  for (const name of DEVICE_ACTION_NAMES)
    actions[name] = (payload) => {
      if (name !== "device.refresh") demoDevice.act(name, payload);
      showDevice();
      return null;
    };
  /** @param {boolean} locked */
  const setLocked = (locked) => {
    demoDevice.setLocked(locked);
    showDevice();
  };
  return { mirror, actions, setLocked };
};

/** A number's conversation row brought up to date from its messages. @param {string} number */
const summarize = async (number) => {
  const thread = await message.getAll({ where: { number }, order: [{ field: "at", direction: "asc" }] });
  const last = thread[thread.length - 1];
  const exists = await conversation.exists({ id: number });
  if (last === undefined) {
    if (exists) await conversation.remove(number);
    return;
  }
  const row = { number, last: String(last.text).split("\n")[0] ?? "", at: last.at, unread: thread.filter((entry) => !entry.read).length, provider: "sms", handle: "tel:" + number.replace(/[^0-9+]/g, "") };
  if (exists) await conversation.edit(number, row);
  else await conversation.add({ id: number, ...row });
};

/** @param {unknown} payload @param {string} key @returns {boolean} */
const boolField = (payload, key) => typeof payload === "object" && payload !== null && /** @type {Record<string, unknown>} */ (payload)[key] === true;

/** @param {unknown} payload @param {string} key @returns {boolean} */
const hasField = (payload, key) => typeof payload === "object" && payload !== null && Object.prototype.hasOwnProperty.call(payload, key);

/** @param {unknown} payload @param {string} key @returns {unknown} */
const listField = (payload, key) => (typeof payload === "object" && payload !== null ? /** @type {Record<string, unknown>} */ (payload)[key] : undefined);

/** @param {unknown} value @returns {{ value: string, label: string }[]} */
const contactEntries = (value) => {
  if (!Array.isArray(value)) return [];
  /** @type {{ value: string, label: string }[]} */
  const entries = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const record = /** @type {Record<string, unknown>} */ (item);
    const text = typeof record["value"] === "string" ? record["value"] : "";
    if (text.length === 0) continue;
    entries.push({ value: text, label: typeof record["label"] === "string" ? record["label"] : "" });
  }
  return entries;
};

/** A new row's id: its prefix and enough of the clock and a random tail to tell it apart. @param {string} prefix @returns {string} */
const rowId = (prefix) => prefix + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

/**
 * The keeper's part of a worker, as `defineWorker` takes it.
 * @param {Load} load the demo, loaded when the stores are first opened, its events sent through the emit it is given and its times reckoned by the page's clock
 * @returns {WorkerDefinition}
 */
export const demoKeeper = (load) => {
  const device = demoDeviceParts();
  /** @type {Map<string, Record<string, unknown>>} */
  const catalogueApps = new Map();
  /** @type {Array<Record<string, unknown>>} */
  const carddavAccounts = [];
  /** @type {Record<string, Emitter<unknown>>} */
  const relay = {};
  for (const name of BACKEND_EVENTS) relay[name] = event();
  return {
    opened: async ({ store, serve, request }) => {
      const pageNow = await request(PAGE_NOW).catch(() => null);
      const offset = typeof pageNow === "number" ? pageNow - Date.now() : 0;
      const demo = await load((name, value) => relay[name]?.emit(value), () => Date.now() + offset);
      await seed(store, demo.rows);
      const readCatalogue = demo.handlers.get("storeCatalogue");
      if (readCatalogue !== undefined) {
        const value = await readCatalogue([false]);
        const apps = value !== null && typeof value === "object" ? /** @type {{ apps?: unknown }} */ (value).apps : undefined;
        for (const app of Array.isArray(apps) ? apps : []) {
          const record = app !== null && typeof app === "object" ? /** @type {Record<string, unknown>} */ (app) : null;
          if (record !== null && typeof record["id"] === "string") catalogueApps.set(record["id"], record);
        }
      }
      /** @type {Record<string, (payload: unknown) => unknown>} */
      const calls = {};
      for (const [name, handler] of demo.handlers) calls[name] = (payload) => handler(Array.isArray(payload) ? payload : []);
      const unlock = calls["unlock"];
      if (unlock !== undefined)
        calls["unlock"] = async (payload) => {
          const answer = await unlock(payload);
          if (boolField(answer, "ok")) device.setLocked(false);
          return answer;
        };
      serve(calls);
    },
    mirror: device.mirror,
    relay,
    serve: {
      "$log": () => null,
      ...device.actions,
      "demo.setLocked": (payload) => {
        device.setLocked(boolField(payload, "locked"));
        return null;
      },
      "tasks.toggle": async (payload) => {
        const row = await task.get(textField(payload, "id"));
        if (row !== null) await task.edit(row.id, { done: !row.done });
        return null;
      },
      "tasks.toggleDuty": async (payload) => {
        const row = await duty.get(textField(payload, "id"));
        if (row !== null) await duty.edit(row.id, toggledDuty({ days: /** @type {number[]} */ (row.days), doneOn: row.doneOn, streak: row.streak }, dateOf(Date.now())));
        return null;
      },
      "tasks.fromText": async (payload) => {
        const parsed = parseTask(textField(payload, "text"), Date.now());
        const projectId = textField(payload, "project");
        if (parsed.title.length > 0) await task.add({ title: parsed.title, project: projectId.length > 0 ? projectId : null, due: parsed.due, time: parsed.time, today: parsed.today });
        return null;
      },
      "tasks.snooze": () => true,
      "photos.scan": () => null,
      "photos.delete": async (payload) => {
        const name = textField(payload, "name");
        if (await photo.exists({ id: name })) await photo.remove(name);
        return null;
      },
      "music.scan": () => null,
      "messages.sync": () => null,
      "messages.read": async (payload) => {
        const number = textField(payload, "number");
        const thread = await message.getAll({ where: { number }, order: [{ field: "at", direction: "asc" }] });
        for (const entry of thread) if (!entry.read) await message.edit(entry.id, { read: true });
        await summarize(number);
        return thread.map((entry) => ({ ...entry, read: true }));
      },
      "messages.send": async (payload) => {
        const number = textField(payload, "number");
        const text = textField(payload, "text");
        if (!/^\+?\d{3,20}$/.test(number)) return { ok: false, error: "Enter a number with 3 to 20 digits" };
        if (text.length < 1 || text.length > 1000) return { ok: false, error: "A message can be between 1 and 1000 characters" };
        await message.add({ number, text, at: Date.now(), mine: true, state: "sent", read: true });
        await summarize(number);
        return { ok: true, error: "" };
      },
      "messages.draft": async (payload) => {
        const id = textField(payload, "conversation");
        if (id.length > 0 && (await conversation.exists({ id }))) await conversation.edit(id, { draft: textField(payload, "text") });
        return null;
      },
      "messages.remove": async (payload) => {
        const id = textField(payload, "conversation");
        if (id.length === 0) return null;
        const thread = await message.getAll({ where: { number: id } });
        for (const entry of thread) await message.remove(entry.id);
        if (await conversation.exists({ id })) await conversation.remove(id);
        return null;
      },
      "people.create": async (payload) => {
        const id = rowId("person-");
        const name = textField(payload, "name").trim();
        const now = Date.now();
        await person.add({ id, name, sortName: name, picture: "", favorite: boolField(payload, "favorite"), birthday: textField(payload, "birthday"), notes: textField(payload, "notes"), me: false, createdAt: now, updatedAt: now });
        await record.add({
          id: rowId("record-"),
          source: "app:people",
          sourceId: id,
          person: id,
          name,
          handles: contactEntries(listField(payload, "tels")).map((entry) => ({ kind: "tel", value: entry.value, label: entry.label })),
          emails: contactEntries(listField(payload, "emails")),
          picture: "",
          birthday: textField(payload, "birthday"),
          notes: textField(payload, "notes"),
          etag: "",
          updatedAt: now,
        });
        return { id };
      },
      "people.update": async (payload) => {
        const id = textField(payload, "id");
        const row = await person.get(id);
        if (row === null) return null;
        const now = Date.now();
        /** @type {Record<string, unknown>} */
        const changes = { updatedAt: now };
        if (hasField(payload, "name")) {
          changes["name"] = textField(payload, "name").trim();
          changes["sortName"] = textField(payload, "name").trim();
        }
        if (hasField(payload, "birthday")) changes["birthday"] = textField(payload, "birthday");
        if (hasField(payload, "notes")) changes["notes"] = textField(payload, "notes");
        if (hasField(payload, "favorite")) changes["favorite"] = boolField(payload, "favorite");
        await person.edit(id, changes);
        const cards = await record.getAll({ where: { person: id } });
        /** @type {Record<string, unknown>} */
        const card = { updatedAt: now };
        if (hasField(payload, "name")) card["name"] = textField(payload, "name").trim();
        if (hasField(payload, "tels")) card["handles"] = contactEntries(listField(payload, "tels")).map((entry) => ({ kind: "tel", value: entry.value, label: entry.label }));
        if (hasField(payload, "emails")) card["emails"] = contactEntries(listField(payload, "emails"));
        const first = cards[0];
        if (first !== undefined) await record.edit(first.id, card);
        else await record.add({ id: rowId("record-"), source: "app:people", sourceId: id, person: id, name: textField(payload, "name"), handles: [], emails: [], picture: "", birthday: "", notes: "", etag: "", ...card });
        return null;
      },
      "people.remove": async (payload) => {
        const id = textField(payload, "id");
        if (id.length === 0) return null;
        const cards = await record.getAll({ where: { person: id } });
        for (const card of cards) await record.remove(card.id);
        if (await person.exists({ id })) await person.remove(id);
        return null;
      },
      "people.importSim": () => ({ added: 0 }),
      "people.accounts": () => carddavAccounts,
      "people.addAccount": (payload) => {
        const id = rowId("carddav-");
        const url = textField(payload, "url");
        carddavAccounts.push({
          id,
          name: textField(payload, "name") || url,
          url,
          username: textField(payload, "username"),
          principal: "",
          home: "",
          books: [],
          lastSync: Date.now(),
          lastError: "",
        });
        return { id };
      },
      "people.removeAccount": (payload) => {
        const id = textField(payload, "id");
        const at = carddavAccounts.findIndex((entry) => entry["id"] === id);
        if (at >= 0) carddavAccounts.splice(at, 1);
        return null;
      },
      "people.syncAccount": () => ({ added: 0, removed: 0 }),
      "calls.place": () => ({ ok: true }),
      "calls.forget": async (payload) => {
        const id = textField(payload, "id");
        if (id.length > 0) {
          if (await call.exists({ id })) await call.remove(id);
        } else {
          for (const entry of await call.getAll()) await call.remove(entry.id);
        }
        return null;
      },
      "calls.refresh": () => null,
      "contacts.import": () => ({ added: numberField(null, "added") }),
      "apps.install": async (payload) => {
        const app = recordField(payload, "app");
        const choice = recordField(payload, "choice");
        const id = String(app["id"] ?? "");
        const now = Date.now();
        const existing = await installed.get(id);
        const row = { ...app, ...choice, addedAt: existing !== null ? existing.addedAt : now, updatedAt: now };
        if (existing !== null) await installed.edit(id, row);
        else await installed.add(row);
        return null;
      },
      "apps.update": async (payload) => {
        const id = textField(payload, "id");
        if (await installed.exists({ id })) await installed.edit(id, { ...recordField(payload, "choice"), updatedAt: Date.now() });
        return null;
      },
      "apps.upgrade": async (payload) => {
        const id = textField(payload, "id");
        const row = await installed.get(id);
        const app = catalogueApps.get(id);
        if (row === null || app === undefined) return null;
        await installed.edit(id, {
          ...app,
          granted: row.granted,
          refused: row.refused,
          start: row.start,
          notifications: row.notifications,
          addedAt: row.addedAt,
          updatedAt: Date.now(),
        });
        return null;
      },
      "apps.uninstall": async (payload) => {
        const id = textField(payload, "id");
        if (await installed.exists({ id })) await installed.remove(id);
        return null;
      },
    },
  };
};
