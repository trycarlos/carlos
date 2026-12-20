import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lockDate, lockProjects, lockToday, pinAppend, pinBackspace, waitText } from "../src/lib/lock.js";

/** @type {import("../../backend/contract.ts").TasksState} */
const state = {
  projects: [
    { id: "a", name: "Alpha", color: "#111111", lock: "titles", created: 0 },
    { id: "b", name: "Beta", color: "#222222", lock: "counts", created: 0 },
    { id: "c", name: "Gamma", color: "#333333", lock: "hidden", created: 0 },
  ],
  tasks: [
    { id: "1", title: "First", project: "a", due: null, time: null, today: true, done: false, doneAt: null, created: 0 },
    { id: "2", title: "Second", project: "a", due: null, time: null, today: false, done: false, doneAt: null, created: 0 },
    { id: "3", title: "Done", project: "a", due: null, time: null, today: false, done: true, doneAt: 1, created: 0 },
    { id: "4", title: "Other", project: "b", due: null, time: null, today: false, done: false, doneAt: null, created: 0 },
  ],
  duties: [],
  today: [
    { kind: "task", id: "1", title: "First", time: null, done: false, project: "a" },
    { kind: "task", id: "4", title: "Other", time: null, done: false, project: "b" },
  ],
  done: 0,
  total: 2,
};

describe("lock", () => {
  it("writes the date with a comma after the weekday", () => {
    assert.equal(lockDate(new Date(2026, 11, 1)), "Tuesday, 1 December");
  });

  it("caps the PIN at its longest and backspaces one digit", () => {
    assert.equal(pinAppend("123", "4", 12), "1234");
    assert.equal(pinAppend("x".repeat(12), "9", 12), "x".repeat(12));
    assert.equal(pinBackspace("1234"), "123");
    assert.equal(pinBackspace(""), "");
  });

  it("says how long the backend's limit lasts, at least one second", () => {
    assert.equal(waitText(0), "Try again in 1 s");
    assert.equal(waitText(2.2), "Try again in 3 s");
  });

  it("shows today's progress and the next task only when its project allows titles", () => {
    const shown = lockToday(state);
    assert.ok(shown !== null);
    assert.equal(shown.done, 0);
    assert.equal(shown.total, 2);
    assert.deepEqual(shown.next, { title: "First", project: { name: "Alpha", color: "#111111" } });
    assert.equal(lockToday({ ...state, total: 0 }), null);
    assert.equal(lockToday(state)?.next?.title, "First");
  });

  it("leaves a counts-only project's next task without a title", () => {
    const counts = { ...state, today: [{ kind: "task", id: "4", title: "Other", time: null, done: false, project: "b" }] };
    assert.equal(lockToday(/** @type {import("../../backend/contract.ts").TasksState} */ (counts))?.next, null);
  });

  it("shows every project but the hidden one, with titles only where allowed", () => {
    assert.deepEqual(lockProjects(state), [
      { name: "Alpha", color: "#111111", open: 2, next: "First" },
      { name: "Beta", color: "#222222", open: 1, next: null },
    ]);
  });
});
