import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import computerSessions from "../src/controllers/computer-sessions.js";

/** @import { HostRequest, HostRow, HostSessions, HostSessionSummary } from "@carlos/ai" */
/** @import { PairingRecord } from "../src/lib/carlos-keys.js" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/** @param {() => boolean} done @param {number} [timeout] @returns {Promise<void>} */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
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
  state: "working",
  title: "Fix the tests",
  task: "",
  turns: 2,
  outcome: "",
  assistant: false,
  model: "Claude Code · Opus 4.5",
  costUsd: 0.42,
  contextUsed: 38,
  contextSize: 100,
  activity: "Edit",
  activitySince: 10,
  lastActivity: "Read",
  startedMs: 5,
  updatedMs: 20,
  endedMs: 0,
  ended: false,
  approval: "ask",
  ...patch,
});

/** @param {Partial<HostRequest>} patch @returns {HostRequest} */
const request = (patch) => ({
  session: "claude-live",
  id: "r1",
  category: "permission",
  name: "Bash",
  summary: "Run tests",
  detail: "{}",
  questions: "[]",
  choices: ["Allow once", "Deny"],
  openedMs: 15,
  ...patch,
});

/** @param {Partial<HostRow>} patch @returns {HostRow} */
const row = (patch) => ({
  id: "r1",
  kind: "message",
  at: 10,
  role: "agent",
  text: "Hello",
  done: true,
  call: "",
  name: "",
  category: "",
  summary: "",
  status: "",
  input: null,
  result: null,
  patch: [],
  todos: [],
  steps: [],
  state: "",
  subagent: null,
  children: [],
  request: null,
  ...patch,
});

/** @param {PairingRecord} record @param {string} id @returns {PairingRecord} */
const pairing = (record, id) => ({ ...record, id });

const first = pairing(
  { id: "", url: "http://192.168.1.10:8765", hostKey: "aG9zdDE=", hostName: "Studio", phoneId: "phone-1", pairedAt: "2026-12-20" },
  "c1",
);
const second = pairing(
  { id: "", url: "http://192.168.1.11:8765", hostKey: "aG9zdDI=", hostName: "Mac", phoneId: "phone-1", pairedAt: "2026-12-20" },
  "c2",
);

describe("the paired computers' sessions controller", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    computerSessions.deactivate();
    await page?.stop();
    page = null;
  });

  it("refreshes every pairing, caches sessions and requests per computer, and backs off a failure", async () => {
    let now = 1000;
    const timers = new Map();
    let nextTimer = 0;
    const snapshotCalls = { c1: 0, c2: 0 };
    /** @type {Map<string, import("../src/lib/carlos-keys.js").ComputerSessionsCache>} */
    const sessionsCached = new Map();
    /** @type {Map<string, import("../src/lib/carlos-keys.js").ComputerRowsCache>} */
    const rowsCached = new Map();
    /** @type {Array<{ id: string, target: string, options: { before?: string, limit?: number } }>} */
    const rowsRequests = [];
    let rowsRevision = 1;
    let rowsSeq = 1;
    let failFirst = false;
    let failRows = false;
    let sameRows = false;

    /** @type {string[]} */
    const closed = [];
    /** @type {Record<string, HostSessions>} */
    const clients = {};
    /** @param {import("@carlos/ai").PairedSessionOptions} options @returns {HostSessions} */
    const makeClient = (options) => {
      const id = options.url.includes("1.10") ? "c1" : "c2";
      if (clients[id] !== undefined) return clients[id];
      const client = {
        async snapshot() {
          snapshotCalls[id] += 1;
          if (id === "c2" || (id === "c1" && failFirst)) throw new Error("The AI host could not be reached: Failed to fetch");
          return {
            computer: { name: id === "c1" ? "Studio" : "Mac" },
            sessions: [summary({ key: "claude-live" })],
            requests: [request({})],
            limits: [{ agent: "claude", fiveHour: { usedPercent: 44, resetsAt: 1797868800 }, sevenDay: { usedPercent: 24, resetsAt: 1798228800 }, updatedMs: 5 }],
            generatedMs: now,
          };
        },
        /** @param {string} target @param {{ before?: string, limit?: number }} [options] */
        async rows(target, options = {}) {
          rowsRequests.push({ id, target, options });
          if (failRows) throw new Error("The AI host did not answer.");
          if (!sameRows) {
            rowsRevision += 1;
            rowsSeq += 1;
          }
          return {
            revision: rowsRevision,
            seq: rowsSeq,
            rows: [row({ id: "row-" + String(rowsRevision), text: "Hello " + String(rowsSeq) })],
            hasMore: false,
            lastRowId: "row-" + String(rowsRevision),
          };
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
        async start() {
          return { started: true, pid: 1, why: "" };
        },
        async close() {
          closed.push(id);
        },
      };
      clients[id] = client;
      return client;
    };

    computerSessions.use({
      pairings: async () => [first, second],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient,
      stores: {
        sessions: {
          read: async (id) => sessionsCached.get(id) ?? null,
          save: async (value) => {
            sessionsCached.set(value.pairingId, value);
          },
          touch: async (id, ms) => {
            const current = sessionsCached.get(id);
            if (current !== undefined) sessionsCached.set(id, { ...current, lastSeenMs: ms });
          },
        },
        rows: {
          read: async (id) => rowsCached.get(id) ?? null,
          save: async (id, rows) => {
            rowsCached.set(id, rows);
          },
        },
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
        now: () => now,
      },
    });

    try {
      const computers = await computerSessions.listComputers();
      assert.deepEqual(computers.map((entry) => entry.id), ["c1", "c2"]);

      const answer = await computerSessions.sessions();
      assert.equal(answer.generatedMs, 1000);
      assert.equal(answer.computers.length, 2);
      const studio = answer.computers.find((entry) => entry.id === "c1");
      const mac = answer.computers.find((entry) => entry.id === "c2");
      assert.equal(studio?.online, true);
      assert.equal(studio?.lastSeenMs, 1000);
      assert.equal(studio?.sessions[0]?.computer, "c1");
      assert.equal(studio?.requests[0]?.computer, "c1");
      assert.equal(studio?.limits[0]?.agent, "claude");
      assert.equal(studio?.limits[0]?.fiveHour.usedPercent, 44);
      assert.deepEqual(sessionsCached.get("c1")?.limits, studio?.limits);
      assert.equal(mac?.online, false);
      assert.deepEqual(mac?.limits, []);
      assert.match(mac?.error ?? "", /could not be reached/);
      assert.equal(mac?.sessions.length, 0);
      assert.equal((await computerSessions.sessions("c1")).computers.length, 1);
      assert.equal((await computerSessions.sessions("missing")).computers.length, 0);
      assert.equal(sessionsCached.get("c1")?.requests.length, 1);
      assert.equal(await computerSessions.listComputers().then((list) => list.find((entry) => entry.id === "c1")?.online), true);

      now = 1000 + 5000;
      const snapshotsBeforeRows = snapshotCalls.c1;
      const changedBeforeRows = computerSessions.changed.value;
      await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(rowsRequests.at(-1)?.id, "c1");
      assert.equal(rowsRequests.at(-1)?.options.limit, 200);
      assert.equal(rowsCached.get("c1")?.["claude-live"]?.rows[0]?.text, "Hello 2");
      assert.equal(snapshotCalls.c1, snapshotsBeforeRows, "a transcript within the list cadence does not refresh the snapshot");
      assert.equal(computerSessions.changed.value, changedBeforeRows, "a row change does not emit computer.sessions");

      const changedBefore = computerSessions.changed.value;
      sameRows = true;
      await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(computerSessions.changed.value, changedBefore, "an unchanged revision and seq does not repaint");

      const before = await computerSessions.transcript({ computer: "c1", target: "claude-live", before: "row-2", limit: 10 });
      assert.equal(rowsRequests.at(-1)?.options.before, "row-2");
      assert.equal(before.rows.length, 1);

      sameRows = false;
      failFirst = true;
      now = 20000;
      const offline = await computerSessions.sessions();
      const offlineStudio = offline.computers.find((entry) => entry.id === "c1");
      assert.equal(offlineStudio?.online, false);
      assert.equal(offlineStudio?.sessions.length, 1, "the cached sessions stay for the out-of-reach view");

      const backoffCalls = snapshotCalls.c1;
      await computerSessions.sessions();
      assert.equal(snapshotCalls.c1, backoffCalls, "an ordinary poll does not bypass the failure backoff");

      const cachedRows = await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(cachedRows.rows[0]?.text, "Hello 2", "the cached rows stay when the computer is out of reach");
      await assert.rejects(computerSessions.transcript({ computer: "missing", target: "claude-live" }), /no paired computer/);

      failFirst = false;
      failRows = false;
      now = 26000;
      const recovery = await computerSessions.sessions("c1");
      assert.equal(recovery.computers[0]?.online, true);

      const timersNow = [...timers.values()].map((entry) => entry.ms).sort((a, b) => a - b);
      assert.ok(timersNow.length > 0);
      for (const entry of [...timers.entries()]) if (entry[1].ms > 10000) timers.delete(entry[0]);
      await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      await until(() => timers.size > 0);
      const delays = [...timers.values()].map((entry) => entry.ms);
      assert.ok(delays.includes(2500), "a working or waiting session polls rows every 2.5 s");
    } finally {
      await computerSessions.forgetComputer("c1");
      await computerSessions.forgetComputer("c2");
      assert.ok(closed.includes("c1"), "forgetting closes the computer's client");
      computerSessions.deactivate();
    }
  });

  it("sends and answers through the client, refreshes snapshot and rows, and refuses an out-of-reach computer", async () => {
    let now = 1000;
    const timers = new Map();
    let nextTimer = 0;
    let online = true;
    let snapshotCount = 0;
    let rowsRevision = 0;
    let rowsSeq = 0;
    /** @type {Array<{ method: string, args: unknown[] }>} */
    const calls = [];
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        snapshotCount += 1;
        if (!online) throw new Error("The AI host could not be reached: Failed to fetch");
        return {
          computer: { name: "Studio" },
          sessions: [summary({ key: "claude-live", state: "waiting" })],
          requests: [request({})],
          limits: [],
          generatedMs: now,
        };
      },
      async rows() {
        rowsRevision += 1;
        rowsSeq += 1;
        return {
          revision: rowsRevision,
          seq: rowsSeq,
          rows: [row({ id: "row-" + String(rowsRevision), text: "Line " + String(rowsSeq) })],
          hasMore: false,
          lastRowId: "row-" + String(rowsRevision),
        };
      },
      async send(target, text) {
        calls.push({ method: "send", args: [target, text] });
        if (!online) throw new Error("The AI host could not be reached: Failed to fetch");
        return { delivered: true, queued: false, why: "" };
      },
      async answer(target, input) {
        calls.push({ method: "answer", args: [target, input] });
        if (!online) throw new Error("The AI host could not be reached: Failed to fetch");
        return { ok: false, why: "no open request r1" };
      },
      async approval(target, mode) {
        calls.push({ method: "approval", args: [target, mode] });
        if (!online) throw new Error("The AI host could not be reached: Failed to fetch");
        return mode === "full" ? { ok: true, why: "" } : { ok: false, why: "refused " + mode };
      },
      async start(input) {
        calls.push({ method: "start", args: [input] });
        if (!online) throw new Error("The AI host could not be reached: Failed to fetch");
        return { started: true, pid: 77, why: "" };
      },
      async close() {},
    };
    computerSessions.use({
      pairings: async () => [first],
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
        now: () => now,
      },
    });
    try {
      const snapshot = await computerSessions.sessions("c1");
      assert.equal(snapshot.computers[0]?.online, true);
      const firstRows = await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(firstRows.rows.length, 1);
      const beforeSend = snapshotCount;
      const beforeRows = rowsRevision;

      const sent = await computerSessions.send({ computer: "c1", target: "claude-live", text: "Please fix it" });
      assert.deepEqual(sent, { delivered: true, queued: false, why: "" });
      assert.deepEqual(calls[0], { method: "send", args: ["claude-live", "Please fix it"] });
      assert.ok(snapshotCount > beforeSend, "the snapshot is refreshed right after a send");
      assert.ok(rowsRevision > beforeRows, "the session's rows are refreshed right after a send");
      const afterSend = await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(afterSend.rows[0]?.text, "Line " + String(rowsRevision), "the cache holds the refreshed rows");

      const beforeAnswer = snapshotCount;
      const beforeAnswerRows = rowsRevision;
      const answered = await computerSessions.answer({
        computer: "c1",
        target: "claude-live",
        id: "r1",
        choice: "Allow once",
      });
      assert.deepEqual(calls[1], { method: "answer", args: ["claude-live", { id: "r1", choice: "Allow once" }] });
      assert.deepEqual(answered, { ok: false, why: "no open request r1" });
      assert.ok(snapshotCount > beforeAnswer);
      assert.ok(rowsRevision > beforeAnswerRows);

      const withAnswers = await computerSessions.answer({
        computer: "c1",
        target: "claude-live",
        id: "r2",
        answers: [{ question: "Which?", labels: ["A"], text: "more" }],
        message: "go",
      });
      assert.deepEqual(calls[2], {
        method: "answer",
        args: ["claude-live", { id: "r2", answers: [{ question: "Which?", labels: ["A"], text: "more" }], message: "go" }],
      });
      assert.equal(withAnswers.ok, false);

      const beforeApproval = snapshotCount;
      const approved = await computerSessions.approval({ computer: "c1", target: "claude-live", mode: "full" });
      assert.deepEqual(calls.at(-1), { method: "approval", args: ["claude-live", "full"] });
      assert.deepEqual(approved, { ok: true, why: "" });
      assert.ok(snapshotCount > beforeApproval, "the snapshot is refreshed right after an approval change");
      const refusedMode = await computerSessions.approval({ computer: "c1", target: "claude-live", mode: "plan" });
      assert.deepEqual(refusedMode, { ok: false, why: "refused plan" });

      const beforeStart = snapshotCount;
      const started = await computerSessions.startOn({
        computer: "c1",
        folder: "/home/me/app",
        prompt: "Fix the tests",
        agent: "codex",
      });
      assert.deepEqual(started, { started: true, pid: 77, why: "" });
      assert.deepEqual(calls.at(-1), {
        method: "start",
        args: [{ folder: "/home/me/app", prompt: "Fix the tests", agent: "codex" }],
      });
      assert.ok(snapshotCount > beforeStart, "the snapshot is refreshed right after a start");
      const assistant = await computerSessions.startOn({ computer: "c1", assistant: true });
      assert.equal(assistant.started, true);
      assert.deepEqual(calls.at(-1), { method: "start", args: [{ assistant: true }] });

      online = false;
      await computerSessions.sessions("c1");
      const callsBefore = calls.length;
      await assert.rejects(
        computerSessions.send({ computer: "c1", target: "claude-live", text: "Hi" }),
        /Studio is out of reach/,
      );
      await assert.rejects(
        computerSessions.answer({ computer: "c1", target: "claude-live", id: "r1", choice: "Deny" }),
        /Studio is out of reach/,
      );
      assert.equal(calls.length, callsBefore, "an out-of-reach computer is not called");
      await assert.rejects(
        computerSessions.send({ computer: "missing", target: "claude-live", text: "Hi" }),
        /no paired computer missing/,
      );
      await assert.rejects(
        computerSessions.startOn({ computer: "c1", assistant: true }),
        /Studio is out of reach/,
      );
      await assert.rejects(
        computerSessions.startOn({ computer: "missing", assistant: true }),
        /no paired computer missing/,
      );
    } finally {
      await computerSessions.forgetComputer("c1");
      computerSessions.deactivate();
    }
  });

  it("starts from cached sessions and rows before a computer answers", async () => {
    let now = 5000;
    const timers = new Map();
    let nextTimer = 0;
    /** @type {Map<string, import("../src/lib/carlos-keys.js").ComputerSessionsCache>} */
    const sessionsCached = new Map([
      ["c1", { pairingId: "c1", sessions: [{ ...summary({ key: "claude-live" }), computer: "c1" }], requests: [], limits: [{ agent: "claude", fiveHour: { usedPercent: 44, resetsAt: 1 }, sevenDay: { usedPercent: 24, resetsAt: 2 }, updatedMs: 3 }], lastSeenMs: 4000, syncedAt: 4000 }],
    ]);
    /** @type {Map<string, import("../src/lib/carlos-keys.js").ComputerRowsCache>} */
    const rowsCached = new Map([
      ["c1", { "claude-live": { revision: 2, seq: 3, rows: [row({ id: "old", text: "Cached" })], hasMore: false, lastRowId: "old", syncedAt: 4000 } }],
    ]);
    /** @type {HostSessions} */
    const failing = {
      async snapshot() {
        throw new Error("The AI host could not be reached: Failed to fetch");
      },
      async rows() {
        throw new Error("The AI host could not be reached: Failed to fetch");
      },
      async send() {
        throw new Error("The AI host could not be reached: Failed to fetch");
      },
      async answer() {
        throw new Error("The AI host could not be reached: Failed to fetch");
      },
      async approval() {
        throw new Error("The AI host could not be reached: Failed to fetch");
      },
      async start() {
        return { started: true, pid: 1, why: "" };
      },
      async close() {},
    };
    computerSessions.use({
      pairings: async () => [first],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => failing,
      stores: {
        sessions: {
          read: async (id) => sessionsCached.get(id) ?? null,
          save: async (value) => {
            sessionsCached.set(value.pairingId, value);
          },
          touch: async () => {},
        },
        rows: {
          read: async (id) => rowsCached.get(id) ?? null,
          save: async (id, rows) => {
            rowsCached.set(id, rows);
          },
        },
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
        now: () => now,
      },
    });
    try {
      const answer = await computerSessions.sessions("c1");
      const studio = answer.computers[0];
      assert.equal(studio?.online, false);
      assert.equal(studio?.lastSeenMs, 4000, "the last good seen time stays");
      assert.equal(studio?.sessions[0]?.key, "claude-live");
      assert.equal(studio?.limits[0]?.fiveHour.usedPercent, 44, "the cached limits stay for the out-of-reach view");
      const transcript = await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(transcript.rows[0]?.text, "Cached");
      assert.equal(transcript.revision, 2);

      computerSessions.deactivate();
      assert.equal(timers.size, 0, "stopping polling clears every timer");
      now += 1000;
    } finally {
      await computerSessions.forgetComputer("c1");
      computerSessions.deactivate();
    }
  });

  it("drops a forgotten computer's state and closes its client", async () => {
    const timers = new Map();
    let nextTimer = 0;
    let closed = 0;
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        return { computer: { name: "Studio" }, sessions: [summary({})], requests: [], limits: [], generatedMs: 1 };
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
      async start() {
        return { started: true, pid: 1, why: "" };
      },
      async close() {
        closed += 1;
      },
    };
    let records = [first];
    computerSessions.use({
      pairings: async () => records,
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
    try {
      await computerSessions.sessions("c1");
      assert.equal((await computerSessions.listComputers()).length, 1);
      records = [];
      await computerSessions.forgetComputer("c1");
      assert.equal((await computerSessions.listComputers()).length, 0);
      assert.equal(closed, 1);
    } finally {
      computerSessions.deactivate();
    }
  });

  it("writes the sessions cache once when it changes and at most once a minute when unchanged", async () => {
    let now = 1000;
    const timers = new Map();
    let nextTimer = 0;
    let snapshot = summary({});
    let saves = 0;
    /** @type {import("../src/lib/carlos-keys.js").ComputerSessionsCache | null} */
    let saved = null;
    const lastSaved = () => saved;
    let touches = 0;
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        return { computer: { name: "Studio" }, sessions: [{ ...snapshot }], requests: [], limits: [], generatedMs: now };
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
      async start() {
        return { started: true, pid: 1, why: "" };
      },
      async close() {},
    };
    computerSessions.use({
      pairings: async () => [first],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: {
        sessions: {
          read: async () => null,
          save: async (value) => {
            saves += 1;
            saved = value;
          },
          touch: async () => {
            touches += 1;
          },
        },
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
        now: () => now,
      },
    });
    try {
      await computerSessions.sessions();
      assert.equal(saves, 1);
      assert.equal(touches, 0, "lastSeenMs is folded into the same write");
      assert.equal(lastSaved()?.lastSeenMs, 1000);

      now = 2000;
      await computerSessions.sessions();
      assert.equal(saves, 1, "an unchanged poll under a minute writes nothing");

      now = 61000;
      await computerSessions.sessions();
      assert.equal(saves, 2, "an unchanged poll after a minute records lastSeenMs");
      assert.equal(lastSaved()?.lastSeenMs, 61000);
      assert.equal(lastSaved()?.syncedAt, 61000);

      now = 62000;
      snapshot = summary({ title: "Fix something else" });
      await computerSessions.sessions();
      assert.equal(saves, 3, "a changed snapshot saves at once");
      assert.equal(lastSaved()?.sessions[0]?.title, "Fix something else");
    } finally {
      await computerSessions.forgetComputer("c1");
      computerSessions.deactivate();
    }
  });

  it("pauses foreground timers while hidden, resumes with a snapshot refresh, and uses the new cadences", async () => {
    let now = 1000;
    const timers = new Map();
    let nextTimer = 0;
    let snapshotCalls = 0;
    let state = "working";
    let ended = false;
    /** @type {HostSessions} */
    const client = {
      async snapshot() {
        snapshotCalls += 1;
        return {
          computer: { name: "Studio" },
          sessions: [summary({ state, ended })],
          requests: [],
          limits: [],
          generatedMs: now,
        };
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
      async start() {
        return { started: true, pid: 1, why: "" };
      },
      async close() {},
    };
    computerSessions.use({
      pairings: async () => [first],
      phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
      makeClient: () => client,
      stores: {
        sessions: { read: async () => null, save: async () => {} },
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
        now: () => now,
      },
    });
    try {
      computerSessions.frameOpened(true);
      await until(() => [...timers.values()].some((entry) => entry.ms === 15000));
      assert.equal(snapshotCalls, 0, "opening the frame schedules the list poll");

      computerSessions.setVisible(false);
      assert.equal(timers.size, 0, "hiding clears snapshot and row timers");
      now += 30000;
      assert.equal(snapshotCalls, 0, "nothing polls while hidden");

      const beforeResume = snapshotCalls;
      computerSessions.setVisible(true);
      await until(() => snapshotCalls > beforeResume);
      await until(() => [...timers.values()].some((entry) => entry.ms === 15000));
      assert.ok(snapshotCalls > beforeResume, "becoming visible refreshes at once");
      assert.ok([...timers.values()].some((entry) => entry.ms === 15000), "the list polls every 15 s");

      const beforeTranscript = snapshotCalls;
      await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(snapshotCalls, beforeTranscript, "transcript does not force a fresh snapshot");
      assert.ok([...timers.values()].some((entry) => entry.ms === 2500), "a working session polls rows every 2.5 s");

      state = "idle";
      now += 15000;
      await computerSessions.sessions();
      const rowTimer = [...timers.entries()].find(([, entry]) => entry.ms === 2500);
      assert.ok(rowTimer);
      timers.delete(rowTimer[0]);
      rowTimer[1].fn();
      await until(() => [...timers.values()].filter((entry) => entry.ms === 10000).length >= 2);
      assert.ok([...timers.values()].some((entry) => entry.ms === 10000), "an idle session polls rows every 10 s");

      const beforeStale = snapshotCalls;
      now += 15000;
      await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.ok(snapshotCalls > beforeStale, "a transcript older than the list cadence refreshes the snapshot");

      timers.clear();
      ended = true;
      state = "ended";
      now += 15000;
      await computerSessions.transcript({ computer: "c1", target: "claude-live" });
      assert.equal(timers.size, 0, "an ended session is not polled");
    } finally {
      computerSessions.frameClosed();
      await computerSessions.forgetComputer("c1");
      computerSessions.deactivate();
    }
  });
});
