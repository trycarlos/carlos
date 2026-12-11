import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lockGlance } from "../src/lib/lock-glance.js";

/** @import { Installed, TasksState } from "../../contract.ts" */
/** @import { LockPrivacy } from "../src/lib/lock-lines.js" */

/** @type {TasksState} */
const tasks = {
  projects: [
    { id: "a", name: "Alpha", color: "#111111", lock: "titles", created: 0 },
    { id: "b", name: "Beta", color: "#222222", lock: "counts", created: 0 },
    { id: "c", name: "Gamma", color: "#333333", lock: "hidden", created: 0 },
  ],
  tasks: [
    { id: "1", title: "Send report", project: "a", due: null, time: "14:30", today: true, done: false, doneAt: null, created: 0 },
    { id: "2", title: "Other", project: "b", due: null, time: null, today: false, done: false, doneAt: null, created: 0 },
  ],
  duties: [],
  today: [{ kind: "task", id: "1", title: "Send report", time: "14:30", done: false, project: "a" }],
  done: 1,
  total: 2,
};

/** @type {Installed} */
const music = {
  id: "music",
  kind: "light",
  name: "Music",
  description: "Play the music on this machine.",
  icon: { name: "app-music", url: "", file: "", text: "", ink: false },
  color: "#d80073",
  categories: ["Music"],
  layouts: ["phone", "desktop"],
  entry: "",
  window: null,
  adapter: null,
  uses: [],
  version: "1.0.0",
  lock: null,
  home: null,
  source: "catalogue",
  tested: [],
  granted: [],
  refused: [],
  start: false,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
};

/** @type {LockPrivacy} */
const privacy = { messages: "count", task: "title", weather: true, music: true };

const missed = [
  { id: "c1", provider: "modem", handle: "tel:+552155500100", person: "p1", number: "+55 21 5550-0100", name: "Ana", direction: /** @type {const} */ ("in"), missed: true, at: 5000, seconds: 0 },
  { id: "c2", provider: "modem", handle: "tel:+551155550120", person: "", number: "+55 11 5555-0120", name: "", direction: /** @type {const} */ ("in"), missed: true, at: 4000, seconds: 0 },
  { id: "c3", provider: "modem", handle: "tel:+551155550130", person: "", number: "+55 11 5555-0130", name: "Old", direction: /** @type {const} */ ("in"), missed: true, at: 1000, seconds: 0 },
  { id: "c4", provider: "modem", handle: "tel:+551155550140", person: "", number: "+55 11 5555-0140", name: "Taken", direction: /** @type {const} */ ("in"), missed: false, at: 6000, seconds: 0 },
];

const input = (patch = {}) => ({
  person: { name: "Ana", picture: "data:image/png;base64,AA" },
  tasks,
  weather: { temp: 27, code: 0, icon: "sun", place: "Rio de Janeiro" },
  hub: { total: 3, latest: null, apps: [{ id: "messages", count: 2 }, { id: "music", count: 1 }], senders: ["Ana"] },
  calls: missed,
  callsSeenAt: 2000,
  installed: [music],
  wallpaper: "/.carlos/wallpapers/dunes-mist.jpg",
  privacy,
  ...patch,
});

describe("the lock's glance", () => {
  it("gives the person, today and the projects the look draws", () => {
    const glance = lockGlance(input());
    assert.deepEqual(glance.person, { name: "Ana", picture: "data:image/png;base64,AA" });
    assert.deepEqual(glance.today, {
      done: 1,
      total: 2,
      next: { title: "Send report", time: "14:30", project: { name: "Alpha", color: "#111111" } },
    });
    assert.deepEqual(glance.projects, [
      { name: "Alpha", color: "#111111", open: 1, next: "Send report" },
      { name: "Beta", color: "#222222", open: 1, next: null },
    ]);
  });

  it("leaves the next task out when the person asks for counts", () => {
    const glance = lockGlance(input({ privacy: { ...privacy, task: "count" } }));
    assert.deepEqual(glance.today, { done: 1, total: 2, next: null });
  });

  it("gives the hub's squares with their marks and counts", () => {
    const glance = lockGlance(input());
    assert.equal(glance.hub.total, 3);
    assert.deepEqual(glance.hub.apps[0], {
      count: 2,
      mark: { image: "", glyph: "/.carlos/icons/os-app-messages.svg", text: "", color: "#00807e", ink: false },
    });
    assert.deepEqual(glance.hub.apps[1], {
      count: 1,
      mark: { image: "", glyph: "/.carlos/icons/os-app-music.svg", text: "", color: "#d80073", ink: false },
    });
  });

  it("counts the missed calls since the calls were last seen and names the latest caller", () => {
    assert.deepEqual(lockGlance(input({ privacy: { ...privacy, messages: "names" } })).calls, { count: 2, latest: "Ana" });
    assert.deepEqual(lockGlance(input()).calls, { count: 2, latest: "+55 21 5550-0100" });
  });

  it("falls back to the number for an unnamed caller, and hides names when the lock hides them", () => {
    const calls = [{ id: "c1", provider: "modem", handle: "tel:+551155550120", person: "", number: "+55 11 5555-0120", name: "", direction: /** @type {const} */ ("in"), missed: true, at: 5000, seconds: 0 }];
    assert.deepEqual(lockGlance(input({ calls, privacy: { ...privacy, messages: "names" } })).calls, { count: 1, latest: "+55 11 5555-0120" });
    assert.deepEqual(lockGlance(input({ calls })).calls, { count: 1, latest: "+55 11 5555-0120" });
  });

  it("shows the weather only when allowed", () => {
    assert.deepEqual(lockGlance(input()).weather, { temp: 27, icon: "sun", place: "Rio de Janeiro" });
    assert.equal(lockGlance(input({ privacy: { ...privacy, weather: false } })).weather, null);
  });

  it("answers an empty day, hub and weather", () => {
    const glance = lockGlance({
      person: { name: "", picture: null },
      tasks: { projects: [], tasks: [], duties: [], today: [], done: 0, total: 0 },
      weather: null,
      hub: { total: 0, latest: null, apps: [], senders: [] },
      installed: [],
      wallpaper: "",
      privacy,
    });
    assert.deepEqual(glance.today, null);
    assert.deepEqual(glance.projects, []);
    assert.deepEqual(glance.hub, { total: 0, apps: [] });
    assert.deepEqual(glance.calls, { count: 0, latest: "" });
    assert.equal(glance.weather, null);
    assert.equal(glance.wallpaper, "");
  });
});
