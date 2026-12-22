import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoLocked, demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import carlosAi from "../src/controllers/carlos-ai.js";
import notifications from "../src/controllers/notifications.js";
import system from "../src/controllers/system.js";
import apps from "../src/controllers/apps.js";
import lock from "../src/controllers/lock.js";
import power from "../src/controllers/power.js";
import computerSessions from "../src/controllers/computer-sessions.js";
import { NOTIFIED_STORAGE, NOTIFY_FINISHED_KEY } from "../src/lib/computer-sessions.js";

/** @import { HostRequest, HostSessionSummary, HostSessions } from "@carlos/ai" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/** @param {() => boolean} done @param {number} [timeout] @returns {Promise<void>} */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {Partial<HostSessionSummary>} patch @returns {HostSessionSummary} */
const summary = (patch) => ({
  key: "claude-live",
  live: true,
  pid: 1,
  folder: "/home/me/app",
  project: "p1",
  projectName: "App",
  agent: "claude",
  harness: "claude-code",
  session: "live",
  device: "",
  state: "waiting",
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
  ...patch,
});

/** @param {Partial<HostRequest>} [patch] @returns {HostRequest} */
const request = (patch = {}) => ({
  session: "claude-live",
  id: "r1",
  category: "permission",
  name: "Bash",
  summary: "git push --force-with-lease origin main",
  detail: "{}",
  questions: "[]",
  choices: ["Allow once", "Allow again", "Deny"],
  openedMs: 5,
  ...patch,
});

const pairing = {
  id: "c1",
  url: "http://192.168.1.10:8765",
  hostKey: "aG9zdDE=",
  hostName: "Studio",
  phoneId: "phone-1",
  pairedAt: "2026-12-20",
};

const appRecord = {
  id: "lightcode",
  name: "Lightcode",
  icon: { name: "terminal", url: "", file: "", text: "", ink: false },
  color: "#0b0e14",
  uses: ["computer:sessions"],
  granted: ["computer:sessions"],
};

/** @returns {{ fake: { read: () => string[], save: (keys: string[]) => void }, keys: string[] }} */
const memoryNotified = () => {
  /** @type {string[]} */
  const keys = [];
  return {
    keys,
    fake: {
      read: () => [...keys],
      save: (next) => {
        keys.splice(0, keys.length, ...next);
      },
    },
  };
};

/** @returns {{ timers: Map<number, { fn: () => void, ms: number }>, next: () => number, clear: () => void }} */
const memoryTimers = () => {
  let seq = 0;
  const timers = new Map();
  return {
    timers,
    next: () => {
      const id = ++seq;
      return id;
    },
    clear: () => timers.clear(),
  };
};

/** @param {Map<number, { fn: () => void, ms: number }>} timers @param {number} ms @returns {number} */
const fireTimer = (timers, ms) => {
  for (const [id, entry] of [...timers.entries()]) {
    if (entry.ms !== ms) continue;
    timers.delete(id);
    entry.fn();
    return id;
  }
  return 0;
};

const emptyStores = () => ({
  sessions: { read: async () => null, save: async () => {}, touch: async () => {} },
  rows: { read: async () => null, save: async () => {} },
});

describe("background sessions polling and shell notices", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    await until(() => !lock.locked.peek());
    power.screenOn.value = true;
  });

  after(async () => {
    computerSessions.deactivate();
    notifications.clear();
    try {
      globalThis.localStorage?.removeItem(NOTIFY_FINISHED_KEY);
      globalThis.localStorage?.removeItem(NOTIFIED_STORAGE);
    } catch {}
    await page?.stop();
    page = null;
  });

  it("polls a snapshot every 30 s only while paired and lightcode holds computer:sessions", async () => {
    const timers = memoryTimers();
    const notified = memoryNotified();
    let now = 1000;
    /** @type {typeof appRecord | null} */
    let app = null;
    let pairings = [pairing];
    let snapshotCalls = 0;
    let rowCalls = 0;
    let fail = false;
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        snapshotCalls += 1;
        if (fail) throw new Error("The AI host could not be reached: Failed to fetch");
        return { computer: { name: "Studio" }, sessions: [summary({ state: "thinking" })], requests: [], limits: [], generatedMs: now };
      },
      async rows() {
        rowCalls += 1;
        return { revision: 1, seq: 1, rows: [], hasMore: false, lastRowId: "" };
      },
      async send() {
        return { delivered: true, queued: false, why: "" };
      },
      async answer() {
        return { ok: true, why: "" };
      },
      async approval() {
        return { ok: true, why: "" };
      },
      async close() {},
      async start() {
        return { started: true, pid: 1, why: "" };
      },
    };
    computerSessions.deactivate();
    computerSessions.use({
      app: () => app,
      finished: () => false,
      notified: notified.fake,
      pairings: async () => pairings,
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: emptyStores(),
      timers: {
        setTimeout: (/** @type {() => void} */ fn, /** @type {number} */ ms) => {
          const id = timers.next();
          timers.timers.set(id, { fn, ms });
          return id;
        },
        clearTimeout: (/** @type {unknown} */ id) => {
          timers.timers.delete(Number(id));
        },
        now: () => now,
      },
    });
    notifications.clear();
    try {
      carlosAi.pairingsVersion.value += 1;
      await new Promise((resolve) => setTimeout(resolve, 30));
      assert.equal(snapshotCalls, 0, "no app record, no background poll");
      assert.equal([...timers.timers.values()].some((entry) => entry.ms === 30000), false);

      app = { ...appRecord, granted: [] };
      carlosAi.pairingsVersion.value += 1;
      await new Promise((resolve) => setTimeout(resolve, 30));
      assert.equal(snapshotCalls, 0, "an ungranted app does not poll in the background");

      app = appRecord;
      carlosAi.pairingsVersion.value += 1;
      await until(() => snapshotCalls === 1 && [...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(snapshotCalls, 1);
      assert.equal(rowCalls, 0, "the background poller never polls transcript rows");

      now += 30000;
      fireTimer(timers.timers, 30000);
      await until(() => snapshotCalls === 2 && [...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(rowCalls, 0);

      const noticesBefore = notifications.items.value.length;
      fail = true;
      now += 30000;
      fireTimer(timers.timers, 30000);
      await until(() => snapshotCalls === 3 && [...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(notifications.items.value.length, noticesBefore, "an out-of-reach computer raises nothing");

      pairings = [];
      carlosAi.pairingsVersion.value += 1;
      await until(() => ![...timers.timers.values()].some((entry) => entry.ms === 30000));
    } finally {
      app = null;
      carlosAi.pairingsVersion.value += 1;
      await new Promise((resolve) => setTimeout(resolve, 30));
      computerSessions.deactivate();
      computerSessions.forgetComputer("c1");
      notifications.clear();
      timers.clear();
    }
  });

  it("raises a waiting notice once, deduplicates across restarts, and opens the session route", async () => {
    const timers = memoryTimers();
    const notified = memoryNotified();
    let now = 5000;
    let session = summary({ state: "waiting" });
    let requests = [request()];
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        return { computer: { name: "Studio" }, sessions: [{ ...session }], requests: [{ ...requests[0] }], limits: [], generatedMs: now };
      },
      async rows() {
        return { revision: 1, seq: 1, rows: [], hasMore: false, lastRowId: "" };
      },
      async send() {
        return { delivered: true, queued: false, why: "" };
      },
      async answer() {
        return { ok: true, why: "" };
      },
      async approval() {
        return { ok: true, why: "" };
      },
      async close() {},
      async start() {
        return { started: true, pid: 1, why: "" };
      },
    };
    const options = () => ({
      app: () => appRecord,
      finished: () => false,
      notified: notified.fake,
      pairings: async () => [pairing],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: emptyStores(),
      timers: {
        setTimeout: (/** @type {() => void} */ fn, /** @type {number} */ ms) => {
          const id = timers.next();
          timers.timers.set(id, { fn, ms });
          return id;
        },
        clearTimeout: (/** @type {unknown} */ id) => {
          timers.timers.delete(Number(id));
        },
        now: () => now,
      },
    });
    const previousWidth = system.width.value;
    system.width.value = 390;
    computerSessions.use(options());
    notifications.clear();
    try {
      await computerSessions.sessions("c1");
      const notice = notifications.items.value.find((entry) => entry.app === "lightcode");
      assert.ok(notice, "a waiting request raises a notice");
      assert.equal(notice.title, "Claude Code · App");
      assert.equal(notice.text, "Wants to run git push --force-with-lease origin main");
      assert.equal(notice.appName, "Lightcode");
      assert.equal(notice.record?.id, "lightcode");
      assert.deepEqual(notice.actions.map((action) => action.label), ["Open"]);
      assert.ok(notified.keys.includes("c1:request:r1"), "the request id is persisted");
      await page?.find("carlos-notification");
      assert.match(document.querySelector("carlos-notification")?.textContent ?? "", /Claude Code · App/);

      const originalOpen = apps.open;
      /** @type {unknown[][]} */
      const opened = [];
      apps.open = (id, route) => {
        opened.push([id, route]);
        return true;
      };
      try {
        notice.actions[0]?.run();
        assert.deepEqual(opened[0], ["lightcode", "/session/c1/claude-live"]);
        notifications.open(notice);
        assert.deepEqual(opened[1], ["lightcode", "/session/c1/claude-live"]);
      } finally {
        apps.open = originalOpen;
      }

      const count = notifications.items.value.length;
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, count, "the same request is not repeated");
      assert.equal(notified.keys.filter((key) => key === "c1:request:r1").length, 1);

      computerSessions.use(options());
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, count, "a restart does not repeat the persisted notice");

      requests = [request({ id: "r2", summary: "npm test" })];
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, count + 1, "a new request id notifies");
      assert.match(notifications.items.value[0]?.text ?? "", /npm test/);
    } finally {
      system.width.value = previousWidth;
      computerSessions.deactivate();
      computerSessions.forgetComputer("c1");
      notifications.clear();
      timers.clear();
    }
  });

  it("notifies a failed turn once and a finished turn only when enabled", async () => {
    const timers = memoryTimers();
    const notified = memoryNotified();
    let now = 9000;
    let session = summary({ key: "claude-work", state: "working", turns: 1, title: "Build the site" });
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        return { computer: { name: "Studio" }, sessions: [{ ...session }], requests: [], limits: [], generatedMs: now };
      },
      async rows() {
        return { revision: 1, seq: 1, rows: [], hasMore: false, lastRowId: "" };
      },
      async send() {
        return { delivered: true, queued: false, why: "" };
      },
      async answer() {
        return { ok: true, why: "" };
      },
      async approval() {
        return { ok: true, why: "" };
      },
      async close() {},
      async start() {
        return { started: true, pid: 1, why: "" };
      },
    };
    const options = () => ({
      app: () => appRecord,
      finished: () => globalThis.localStorage?.getItem(NOTIFY_FINISHED_KEY) === "on",
      notified: notified.fake,
      pairings: async () => [pairing],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: emptyStores(),
      timers: {
        setTimeout: (/** @type {() => void} */ fn, /** @type {number} */ ms) => {
          const id = timers.next();
          timers.timers.set(id, { fn, ms });
          return id;
        },
        clearTimeout: (/** @type {unknown} */ id) => {
          timers.timers.delete(Number(id));
        },
        now: () => now,
      },
    });
    computerSessions.use(options());
    carlosAi.setNotifyFinished(false);
    notifications.clear();
    try {
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, 0, "a working turn raises nothing");

      session = { ...session, state: "idle" };
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, 0, "a finished turn is quiet by default");

      session = { ...session, state: "working", turns: 2 };
      await computerSessions.sessions("c1");
      carlosAi.setNotifyFinished(true);
      assert.equal(globalThis.localStorage?.getItem(NOTIFY_FINISHED_KEY), "on");
      session = { ...session, state: "idle", turns: 3 };
      await computerSessions.sessions("c1");
      const finished = notifications.items.value.find((entry) => entry.text === "Finished: Build the site");
      assert.ok(finished, "turning the setting on notifies a finished turn");
      assert.equal(finished.title, "Claude Code · App");
      const afterFinished = notifications.items.value.length;
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, afterFinished, "a finished turn is not repeated");

      session = { ...session, state: "failed", turns: 4, outcome: "exit 1" };
      await computerSessions.sessions("c1");
      const failed = notifications.items.value.find((entry) => entry.text === "Turn failed: Build the site");
      assert.ok(failed);
      assert.equal(failed.title, "Claude Code · App");
      const afterFailed = notifications.items.value.length;
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, afterFailed, "a failed turn is not repeated");

      computerSessions.use(options());
      await computerSessions.sessions("c1");
      assert.equal(notifications.items.value.length, afterFailed, "a failed turn stays deduplicated after a restart");
      carlosAi.setNotifyFinished(false);
    } finally {
      carlosAi.setNotifyFinished(false);
      computerSessions.deactivate();
      computerSessions.forgetComputer("c1");
      notifications.clear();
      timers.clear();
    }
  });

  it("polls background every 30 s on screen, 120 s while locked or dark, and once on wake or unlock", async () => {
    const timers = memoryTimers();
    const notified = memoryNotified();
    let now = 1000;
    let snapshotCalls = 0;
    let noticeCalls = 0;
    const snapshotCount = () => snapshotCalls;
    let pairings = [pairing];
    /** @type {HostSessions} */
    const client = {
      async notices() {
        noticeCalls += 1;
        return { sessions: [], requests: [] };
      },
      async snapshot() {
        snapshotCalls += 1;
        return { computer: { name: "Studio" }, sessions: [summary({ state: "idle" })], requests: [], limits: [], generatedMs: now };
      },
      async rows() {
        return { revision: 1, seq: 1, rows: [], hasMore: false, lastRowId: "" };
      },
      async send() {
        return { delivered: true, queued: false, why: "" };
      },
      async approval() {
        return { ok: true, why: "" };
      },
      async answer() {
        return { ok: true, why: "" };
      },
      async close() {},
      async start() {
        return { started: true, pid: 1, why: "" };
      },
    };
    computerSessions.deactivate();
    power.screenOn.value = true;
    await until(() => !lock.locked.peek());
    computerSessions.use({
      app: () => appRecord,
      finished: () => false,
      notified: notified.fake,
      pairings: async () => pairings,
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: emptyStores(),
      timers: {
        setTimeout: (/** @type {() => void} */ fn, /** @type {number} */ ms) => {
          const id = timers.next();
          timers.timers.set(id, { fn, ms });
          return id;
        },
        clearTimeout: (/** @type {unknown} */ id) => {
          timers.timers.delete(Number(id));
        },
        now: () => now,
      },
    });
    try {
      carlosAi.pairingsVersion.value += 1;
      await until(() => snapshotCalls === 1 && [...timers.timers.values()].some((entry) => entry.ms === 30000));

      await demoLocked(true);
      await until(() => lock.locked.peek());
      await until(() => [...timers.timers.values()].some((entry) => entry.ms === 120000) && ![...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(snapshotCount(), 1, "locking only changes the cadence");
      now += 120000;
      fireTimer(timers.timers, 120000);
      await until(() => noticeCalls === 1 && [...timers.timers.values()].some((entry) => entry.ms === 120000));
      assert.equal(snapshotCount(), 1, "the locked poll reads only notices");

      await demoLocked(false);
      await until(() => !lock.locked.peek());
      await until(() => snapshotCalls === 2 && [...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(snapshotCount(), 2, "unlocking makes one pass at once");

      power.screenOn.value = false;
      await until(() => [...timers.timers.values()].some((entry) => entry.ms === 120000) && ![...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(snapshotCount(), 2, "screen off only changes the cadence");
      power.screenOn.value = true;
      await until(() => snapshotCalls === 3 && [...timers.timers.values()].some((entry) => entry.ms === 30000));
      assert.equal(snapshotCount(), 3, "screen on makes one pass at once");
    } finally {
      pairings = [];
      power.screenOn.value = true;
      await demoLocked(false);
      await until(() => !lock.locked.peek());
      carlosAi.pairingsVersion.value += 1;
      await until(() => ![...timers.timers.values()].some((entry) => entry.ms === 30000 || entry.ms === 120000));
      computerSessions.deactivate();
      computerSessions.forgetComputer("c1");
      notifications.clear();
      timers.clear();
    }
  });
});
