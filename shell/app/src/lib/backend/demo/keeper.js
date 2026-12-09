/**
 * @file What keeps carlOS's models and owns the device where no backend does: the demo's worker in
 * a tab (src/worker.js) and the native tools (shell/tools/demo/). Given a way to load the demo, it
 * seeds the stores with the demo's rows when they are first opened empty, answers the contract's
 * calls with the demo's handlers and relays the events they send (lib/backend/events.js), answers
 * carlOS's actions (`@carlos/models/actions.ts`) over its own rows with the rules the backend uses
 * (`@carlos/models/tasks-rules.ts`), and owns the device's readings, the demo's made-up ones
 * (device.ts), mirrored to the page with the device's actions on them, as the backend does on the
 * phone.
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
import photo from "../../../models/photo.js";
import project from "../../../models/project.js";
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
  return { mirror, actions };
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
  const row = { number, last: String(last.text).split("\n")[0] ?? "", at: last.at, unread: thread.filter((entry) => !entry.read).length };
  if (exists) await conversation.edit(number, row);
  else await conversation.add({ id: number, ...row });
};

/**
 * The keeper's part of a worker, as `defineWorker` takes it.
 * @param {Load} load the demo, loaded when the stores are first opened, its events sent through the emit it is given and its times reckoned by the page's clock
 * @returns {WorkerDefinition}
 */
export const demoKeeper = (load) => {
  const device = demoDeviceParts();
  /** @type {Map<string, Record<string, unknown>>} */
  const catalogueApps = new Map();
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
      serve(calls);
    },
    mirror: device.mirror,
    relay,
    serve: {
      "$log": () => null,
      ...device.actions,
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
