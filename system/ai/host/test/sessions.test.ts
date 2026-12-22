/**
 * @file The sessions routes against a fake lightcode hub on the loopback: snapshot and rows
 * through `/v1/sessions` and sealed `/v2/sessions`, the fields the host sends and drops, hub
 * refusals, a hub that is not running or starts on demand, and no hub token in any answer.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import {
  encodeBase64,
  exportPublicKey,
  generateKeyPair,
  sessionInitiator,
  type KeyPair,
  type Session,
} from "@carlos/pair";
import { createHost, type Host } from "../server.ts";
import { LightcodeHub, HUB_NOT_RUNNING, type SpawnHub } from "../lightcode-hub.ts";
import { PairingWindow, PhoneStore } from "../pairing.ts";
import { loadOrCreateHostKey } from "../keys.ts";
import { FakeAgents } from "./fake.ts";
import { SessionPhone, openJson, sealJson } from "./phone.ts";

const TOKEN = "host-token";
const HUB_TOKEN = "hub-token";
const PHONE_ID = "phone-1";

interface Received {
  method: string;
  path: string;
  body: Record<string, unknown> | null;
}

const readJson = (req: IncomingMessage): Promise<Record<string, unknown> | null> =>
  new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        resolve(typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
      } catch {
        resolve(null);
      }
    });
  });

const SESSIONS = [
  {
    key: "claude-s1",
    live: true,
    pid: 123,
    folder: "/home/me/project",
    project: "p1",
    projectName: "Project One",
    agent: "claude",
    harness: "claude-code",
    session: "s1",
    device: "",
    state: "working",
    title: "Fix the tests",
    task: "",
    turns: 4,
    outcome: "",
    assistant: false,
    model: "Claude Code · Opus 4.5",
    costUsd: 0.42,
    contextUsed: 38000,
    contextSize: 100000,
    activity: "Edit tests",
    activitySince: 1000,
    lastActivity: "Read docs",
    startedMs: 900,
    updatedMs: 1100,
    endedMs: 0,
    ended: false,
    approval: "ask",
  },
];

const REQUESTS = [
  {
    session: "claude-s1",
    id: "r1",
    category: "permission",
    name: "Bash",
    summary: "Wants to run npm test",
    detail: '{"command":"npm test"}',
    questions: "[]",
    choices: ["Allow once", "Deny"],
    openedMs: 1050,
  },
];

const LIMITS = [
  {
    agent: "claude",
    fiveHour: { usedPercent: 44, resetsAt: 1797868800 },
    sevenDay: { usedPercent: 24, resetsAt: 1798228800 },
    updatedMs: 1700000000000,
    extra: "dropped",
  },
  { agent: "opencode", fiveHour: { usedPercent: -1, resetsAt: 0 }, sevenDay: { usedPercent: -1, resetsAt: 0 }, updatedMs: 5 },
  { agent: "", fiveHour: { usedPercent: 1, resetsAt: 2 }, sevenDay: { usedPercent: 3, resetsAt: 4 }, updatedMs: 5 },
  { agent: "broken", fiveHour: { usedPercent: "44", resetsAt: 0 }, sevenDay: { usedPercent: 1, resetsAt: 2 }, updatedMs: 5 },
  { agent: "broken", fiveHour: { usedPercent: 1, resetsAt: 2 }, sevenDay: { usedPercent: 3 }, updatedMs: 5 },
  { agent: "broken", fiveHour: { usedPercent: 1, resetsAt: 2 }, sevenDay: { usedPercent: 3, resetsAt: 4 } },
  null,
];

const EXPECTED_LIMITS = [
  {
    agent: "claude",
    fiveHour: { usedPercent: 44, resetsAt: 1797868800 },
    sevenDay: { usedPercent: 24, resetsAt: 1798228800 },
    updatedMs: 1700000000000,
  },
  { agent: "opencode", fiveHour: { usedPercent: -1, resetsAt: 0 }, sevenDay: { usedPercent: -1, resetsAt: 0 }, updatedMs: 5 },
];

const ROWS = [
  { id: "row-1", kind: "message", at: 900, role: "user", text: "Fix it", done: true },
  { id: "row-2", kind: "tool", at: 950, call: "c1", name: "Read", category: "read", summary: "Read a file", status: "done" },
];

class FakeHub {
  readonly token = HUB_TOKEN;
  readonly received: Received[] = [];
  sessionsStatus = 200;
  sessionsError = "";
  rowsStatus = 200;
  rowsError = "";
  userStatus = 200;
  userError = "";
  userAnswer: Record<string, unknown> = { ok: true, delivered: true, queued: false, why: "" };
  answerStatus = 200;
  answerError = "";
  answerAnswer: Record<string, unknown> = { ok: true, why: "" };
  dispatchStatus = 200;
  dispatchError = "";
  dispatchAnswer: Record<string, unknown> = { ok: true, pid: 4321, why: "" };
  approvalStatus = 200;
  approvalError = "";
  approvalAnswer: Record<string, unknown> = { ok: true, why: "" };
  limits: unknown[] = LIMITS;
  rows = ROWS;
  port = 0;
  private server: Server | null = null;

  async start(root: string): Promise<void> {
    mkdirSync(join(root, "hub"), { recursive: true });
    this.server = createServer((req, res) => {
      void this.route(req, res);
    });
    await new Promise<void>((resolve) => this.server?.listen(0, "127.0.0.1", () => resolve()));
    const address = this.server.address();
    this.port = address !== null && typeof address === "object" ? address.port : 0;
    writeFileSync(
      join(root, "hub", "hub.json"),
      JSON.stringify({ pid: process.pid, port: this.port, token: this.token, startedMs: Date.now(), build: "test" }),
    );
  }

  async stop(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (server === null) return;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  private async route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.headers.authorization !== "Bearer " + this.token) {
      this.reply(res, 401, { error: "unauthorized" });
      return;
    }
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const body = req.method === "POST" ? await readJson(req) : null;
    this.received.push({ method: req.method ?? "GET", path: url.pathname + url.search, body });
    if (req.method === "GET" && url.pathname === "/api/state") {
      this.reply(res, 200, { pid: process.pid, startedMs: Date.now(), lightcodes: [] });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/sessions") {
      if (this.sessionsStatus !== 200) {
        this.reply(res, this.sessionsStatus, { error: this.sessionsError });
        return;
      }
      this.reply(res, 200, { sessions: SESSIONS, limits: this.limits });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/requests") {
      this.reply(res, 200, { requests: REQUESTS });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/session/rows") {
      if (this.rowsStatus !== 200) {
        this.reply(res, this.rowsStatus, { error: this.rowsError });
        return;
      }
      const target = url.searchParams.get("target") ?? "";
      if (target !== "claude-s1") {
        this.reply(res, 404, { error: "no lightcode " + target });
        return;
      }
      this.reply(res, 200, { revision: 7, seq: 12, rows: this.rows, hasMore: true, lastRowId: "row-2" });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/user") {
      if (this.userStatus !== 200) {
        this.reply(res, this.userStatus, { error: this.userError });
        return;
      }
      this.reply(res, 200, this.userAnswer);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/dispatch") {
      if (this.dispatchStatus !== 200) {
        this.reply(res, this.dispatchStatus, { error: this.dispatchError });
        return;
      }
      this.reply(res, 200, this.dispatchAnswer);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/answer") {
      if (this.answerStatus !== 200) {
        this.reply(res, this.answerStatus, { error: this.answerError });
        return;
      }
      this.reply(res, 200, this.answerAnswer);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/approval") {
      if (this.approvalStatus !== 200) {
        this.reply(res, this.approvalStatus, { error: this.approvalError });
        return;
      }
      this.reply(res, 200, this.approvalAnswer);
      return;
    }
    this.reply(res, 404, { error: "not found" });
  }

  private reply(res: ServerResponse, status: number, value: unknown): void {
    const text = JSON.stringify(value);
    res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(text) });
    res.end(text);
  }
}

interface Setup {
  host: Host;
  root: string;
  hub: FakeHub;
  cleanup: () => Promise<void>;
}

const setup = async (hub: FakeHub): Promise<Setup> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  await hub.start(root);
  const fake = new FakeAgents();
  const host = await createHost({
    name: "Studio Mac",
    token: TOKEN,
    start: fake.start,
    port: 0,
    lightcodeHub: new LightcodeHub({ root, waitMs: 1000 }),
  });
  return {
    host,
    root,
    hub,
    cleanup: async () => {
      await host.close();
      await hub.stop();
      rmSync(root, { recursive: true, force: true });
    },
  };
};

const post = (host: Host, path: string, body: unknown, token = TOKEN): Promise<Response> =>
  fetch(host.url + path, {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("v1 snapshot returns the sessions, requests and computer name without leaking a token", async () => {
  const state = await setup(new FakeHub());
  try {
    const response = await post(state.host, "/v1/sessions", {
      op: "snapshot",
      ended: 5,
      limit: 50,
      extra: "dropped",
    });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(!text.includes(HUB_TOKEN), "the hub token must not leave the host");
    const answer = JSON.parse(text) as Record<string, unknown>;
    assert.equal(answer["ok"], true);
    assert.deepEqual(answer["computer"], { name: "Studio Mac" });
    assert.deepEqual(answer["sessions"], SESSIONS);
    assert.deepEqual(answer["requests"], REQUESTS);
    assert.deepEqual(answer["limits"], EXPECTED_LIMITS);
    assert.equal(typeof answer["generatedMs"], "number");
    const sent = state.hub.received.find((entry) => entry.path.startsWith("/api/sessions"));
    assert.equal(sent?.path, "/api/sessions?ended=5&limit=50");
  } finally {
    await state.cleanup();
  }
});

test("v1 rows forwards target, before and limit and returns the window", async () => {
  const state = await setup(new FakeHub());
  try {
    const response = await post(state.host, "/v1/sessions", {
      op: "rows",
      target: "claude-s1",
      before: "row-9",
      limit: 20,
      extra: "dropped",
    });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(!text.includes(HUB_TOKEN));
    const answer = JSON.parse(text) as Record<string, unknown>;
    assert.deepEqual(answer, {
      ok: true,
      revision: 7,
      seq: 12,
      rows: ROWS,
      hasMore: true,
      lastRowId: "row-2",
    });
    const sent = state.hub.received.find((entry) => entry.path.startsWith("/api/session/rows"));
    assert.equal(sent?.path, "/api/session/rows?target=claude-s1&before=row-9&limit=20");
  } finally {
    await state.cleanup();
  }
});

test("malformed requests are refused with 400 and do not call the hub", async () => {
  const state = await setup(new FakeHub());
  try {
    for (const body of [
      { op: "unknown" },
      { op: "snapshot", ended: -1 },
      { op: "snapshot", limit: 0 },
      { op: "snapshot", limit: 501 },
      { op: "snapshot", limit: 1.5 },
      { op: "rows" },
      { op: "rows", target: "" },
      { op: "rows", target: "x".repeat(301) },
      { op: "rows", target: "claude-s1", before: "" },
      { op: "rows", target: "claude-s1", limit: 201 },
      { op: "send" },
      { op: "send", target: "" , text: "hi" },
      { op: "send", target: "x".repeat(301), text: "hi" },
      { op: "send", target: "claude-s1", text: "" },
      { op: "send", target: "claude-s1", text: "   " },
      { op: "send", target: "claude-s1", text: "x".repeat(16001) },
      { op: "send", target: "claude-s1", text: 5 },
      { op: "answer" },
      { op: "answer", target: "claude-s1" },
      { op: "answer", target: "claude-s1", id: "" },
      { op: "answer", target: "claude-s1", id: "r1", state: "maybe" },
      { op: "answer", target: "claude-s1", id: "r1", choice: 5 },
      { op: "answer", target: "claude-s1", id: "r1", choice: "x".repeat(301) },
      { op: "answer", target: "claude-s1", id: "r1", message: "x".repeat(16001) },
      { op: "answer", target: "claude-s1", id: "r1", answers: "no" },
      { op: "answer", target: "claude-s1", id: "r1", answers: [] , message: 7 },
      { op: "answer", target: "claude-s1", id: "r1", answers: [null] },
      { op: "answer", target: "claude-s1", id: "r1", answers: [{ question: 5 }] },
      { op: "answer", target: "claude-s1", id: "r1", answers: [{ question: "q", labels: "a" }] },
      { op: "answer", target: "claude-s1", id: "r1", answers: [{ question: "q", labels: [5] }] },
      { op: "answer", target: "claude-s1", id: "r1", answers: [{ question: "q", text: 5 }] },
      { op: "answer", target: "claude-s1", id: "r1", answers: Array.from({ length: 51 }, () => ({ question: "q", labels: [], text: "" })) },
      { op: "approval" },
      { op: "approval", target: "" , mode: "ask" },
      { op: "approval", target: "x".repeat(301), mode: "ask" },
      { op: "approval", target: "claude-s1" },
      { op: "approval", target: "claude-s1", mode: "always" },
      { op: "approval", target: "claude-s1", mode: 5 },
    ]) {
      const response = await post(state.host, "/v1/sessions", body);
      assert.equal(response.status, 400, JSON.stringify(body));
      const answer = (await response.json()) as { ok: boolean; message: string };
      assert.equal(answer.ok, false);
      assert.ok(answer.message.length > 0);
    }
    assert.equal(state.hub.received.some((entry) => entry.path.includes("/api/session")), false);
    assert.equal(state.hub.received.some((entry) => entry.path === "/api/user" || entry.path === "/api/answer" || entry.path === "/api/approval"), false);
  } finally {
    await state.cleanup();
  }
});

test("a hub refusal keeps its status and message, including an unknown rows target", async () => {
  const state = await setup(new FakeHub());
  try {
    const missing = await post(state.host, "/v1/sessions", { op: "rows", target: "claude-missing" });
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { ok: false, message: "no lightcode claude-missing" });

    state.hub.sessionsStatus = 400;
    state.hub.sessionsError = "records root is missing";
    const refused = await post(state.host, "/v1/sessions", { op: "snapshot" });
    assert.equal(refused.status, 400);
    assert.deepEqual(await refused.json(), { ok: false, message: "records root is missing" });
  } finally {
    await state.cleanup();
  }
});

test("v1 send forwards target and text and returns the hub's delivery, dropping unknown fields", async () => {
  const state = await setup(new FakeHub());
  try {
    state.hub.userAnswer = { ok: true, delivered: false, queued: true, why: "queued behind a turn" };
    const response = await post(state.host, "/v1/sessions", {
      op: "send",
      target: "claude-s1",
      text: "Please fix it",
      from: "user",
      hubToken: "forged",
      extra: "dropped",
    });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(!text.includes(HUB_TOKEN), "the hub token must not leave the host");
    assert.deepEqual(JSON.parse(text), { ok: true, delivered: false, queued: true, why: "queued behind a turn" });
    const sent = state.hub.received.find((entry) => entry.path === "/api/user");
    assert.deepEqual(sent?.body, { target: "claude-s1", text: "Please fix it" });
  } finally {
    await state.cleanup();
  }
});

test("v1 answer serializes question answers, forwards the request fields and drops unknown ones", async () => {
  const state = await setup(new FakeHub());
  try {
    const response = await post(state.host, "/v1/sessions", {
      op: "answer",
      target: "claude-s1",
      id: "r1",
      choice: "Allow once",
      answers: [{ question: "Which?", labels: ["A"], text: "more", extra: "dropped" }],
      message: "go ahead",
      hubToken: "forged",
      extra: "dropped",
    });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(!text.includes(HUB_TOKEN));
    assert.deepEqual(JSON.parse(text), { ok: true, answer: { ok: true, why: "" } });
    const sent = state.hub.received.find((entry) => entry.path === "/api/answer");
    assert.deepEqual(sent?.body, {
      target: "claude-s1",
      id: "r1",
      state: "answered",
      choice: "Allow once",
      answers: JSON.stringify([{ question: "Which?", labels: ["A"], text: "more" }]),
      message: "go ahead",
    });
    assert.equal(Object.prototype.hasOwnProperty.call(sent?.body ?? {}, "hubToken"), false);

    state.hub.answerAnswer = { ok: false, why: "no open request r1" };
    const refusedBySession = await post(state.host, "/v1/sessions", { op: "answer", target: "claude-s1", id: "r1", state: "cancelled" });
    assert.equal(refusedBySession.status, 200);
    assert.deepEqual(await refusedBySession.json(), { ok: true, answer: { ok: false, why: "no open request r1" } });
    const cancelled = state.hub.received.filter((entry) => entry.path === "/api/answer").at(-1);
    assert.equal(cancelled?.body?.["state"], "cancelled");
    assert.equal(cancelled?.body?.["choice"], "");
    assert.equal(cancelled?.body?.["answers"], "[]");
  } finally {
    await state.cleanup();
  }
});

test("hub refusals for send and answer keep their status and message", async () => {
  const state = await setup(new FakeHub());
  try {
    state.hub.userStatus = 404;
    state.hub.userError = "no lightcode claude-s1";
    const send = await post(state.host, "/v1/sessions", { op: "send", target: "claude-s1", text: "hi" });
    assert.equal(send.status, 404);
    assert.deepEqual(await send.json(), { ok: false, message: "no lightcode claude-s1" });

    state.hub.answerStatus = 404;
    state.hub.answerError = "no lightcode claude-s1";
    const answer = await post(state.host, "/v1/sessions", { op: "answer", target: "claude-s1", id: "r1", choice: "Deny" });
    assert.equal(answer.status, 404);
    assert.deepEqual(await answer.json(), { ok: false, message: "no lightcode claude-s1" });
  } finally {
    await state.cleanup();
  }
});

test("v1 approval forwards target and mode, returns the answer and keeps refusals", async () => {
  const state = await setup(new FakeHub());
  try {
    const response = await post(state.host, "/v1/sessions", {
      op: "approval",
      target: "claude-s1",
      mode: "full",
      hubToken: "forged",
      extra: "dropped",
    });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(!text.includes(HUB_TOKEN), "the hub token must not leave the host");
    assert.deepEqual(JSON.parse(text), { ok: true, answer: { ok: true, why: "" } });
    const sent = state.hub.received.find((entry) => entry.path === "/api/approval");
    assert.equal(sent?.method, "POST");
    assert.deepEqual(sent?.body, { target: "claude-s1", mode: "full" });

    state.hub.approvalAnswer = { ok: false, why: "this agent cannot change mode" };
    const refusedBySession = await post(state.host, "/v1/sessions", { op: "approval", target: "claude-s1", mode: "plan" });
    assert.equal(refusedBySession.status, 200);
    assert.deepEqual(await refusedBySession.json(), { ok: true, answer: { ok: false, why: "this agent cannot change mode" } });

    state.hub.approvalStatus = 404;
    state.hub.approvalError = "no lightcode claude-missing";
    const missing = await post(state.host, "/v1/sessions", { op: "approval", target: "claude-missing", mode: "auto" });
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { ok: false, message: "no lightcode claude-missing" });
  } finally {
    await state.cleanup();
  }
});

test("v1 start forwards folder, prompt, agent, resume and assistant to /api/dispatch", async () => {
  const state = await setup(new FakeHub());
  const folder = mkdtempSync(join(homedir(), ".carlos-start-test-"));
  try {
    const response = await post(state.host, "/v1/sessions", {
      op: "start",
      folder,
      prompt: "Write the tests",
      agent: "codex",
      resume: "abc123",
      harness: "forged",
      worker: "any",
      task: "t1",
      extra: "dropped",
    });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(!text.includes(HUB_TOKEN), "the hub token must not leave the host");
    assert.deepEqual(JSON.parse(text), { ok: true, started: true, pid: 4321, why: "" });
    const sent = state.hub.received.find((entry) => entry.path === "/api/dispatch");
    assert.equal(sent?.method, "POST");
    assert.deepEqual(sent?.body, {
      folder: state.hub.received.length > 0 ? requireRealpath(folder) : folder,
      prompt: "Write the tests",
      agent: "codex",
      resume: "abc123",
      harness: "",
      task: "",
      worker: "",
      cols: 0,
      rows: 0,
      assistant: false,
    });
  } finally {
    await state.cleanup();
    rmSync(folder, { recursive: true, force: true });
  }
});

const requireRealpath = (path: string): string => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};

test("v1 start validates the folder, agent, resume and prompt", async () => {
  const state = await setup(new FakeHub());
  const outside = mkdtempSync(join(tmpdir(), "carlos-start-outside-"));
  const folder = mkdtempSync(join(homedir(), ".carlos-start-test-"));
  try {
    for (const body of [
      { op: "start" },
      { op: "start", folder: "relative/path" },
      { op: "start", folder: "/does/not/exist-anywhere" },
      { op: "start", folder: outside },
      { op: "start", folder: join(folder, "file") },
      { op: "start", folder: 5 },
      { op: "start", folder, assistant: "yes" },
      { op: "start", folder, assistant: true },
      { op: "start", folder, agent: "bogus" },
      { op: "start", folder, agent: 5 },
      { op: "start", folder, resume: "x".repeat(301) },
      { op: "start", folder, prompt: "x".repeat(16001) },
      { op: "start", folder, prompt: 5 },
    ]) {
      const response = await post(state.host, "/v1/sessions", body);
      assert.equal(response.status, 400, JSON.stringify(body));
      const answer = (await response.json()) as { ok: boolean; message: string };
      assert.equal(answer.ok, false);
      assert.ok(answer.message.length > 0);
    }
    assert.equal(state.hub.received.some((entry) => entry.path === "/api/dispatch"), false);

    const assistant = await post(state.host, "/v1/sessions", { op: "start", assistant: true });
    assert.equal(assistant.status, 200);
    assert.deepEqual(await assistant.json(), { ok: true, started: true, pid: 4321, why: "" });
    assert.equal(state.hub.received.find((entry) => entry.path === "/api/dispatch")?.body?.["assistant"], true);

    writeFileSync(join(folder, "file"), "x");
    const notDir = await post(state.host, "/v1/sessions", { op: "start", folder: join(folder, "file") });
    assert.equal(notDir.status, 400);
  } finally {
    await state.cleanup();
    rmSync(folder, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test("v1 start passes on the hub's dispatch refusal and keeps a hub error's status", async () => {
  const state = await setup(new FakeHub());
  try {
    state.hub.dispatchAnswer = { ok: false, pid: 0, why: "no child command" };
    const refused = await post(state.host, "/v1/sessions", { op: "start", assistant: true });
    assert.equal(refused.status, 200);
    assert.deepEqual(await refused.json(), { ok: true, started: false, pid: 0, why: "no child command" });
    state.hub.dispatchStatus = 404;
    state.hub.dispatchError = "no folder";
    const error = await post(state.host, "/v1/sessions", { op: "start", assistant: true });
    assert.equal(error.status, 404);
    assert.deepEqual(await error.json(), { ok: false, message: "no folder" });
  } finally {
    await state.cleanup();
  }
});

test("send and answer through the sealed route work and no hub token appears", async () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  const hub = new FakeHub();
  await hub.start(root);
  const hostKey = await loadOrCreateHostKey(root);
  const phones = new PhoneStore(join(root, "phones.json"));
  const phoneKey: KeyPair = await generateKeyPair();
  phones.add({
    id: PHONE_ID,
    name: "Pixel",
    publicKey: encodeBase64(await exportPublicKey(phoneKey.publicKey)),
    pairedAt: new Date().toISOString(),
  });
  const pairing = new PairingWindow({
    hostKey,
    phones,
    hostName: "Studio",
    askCode: () => new Promise<string>(() => undefined),
    say: () => undefined,
  });
  const fake = new FakeAgents();
  const host = await createHost({
    name: "Studio Mac",
    token: TOKEN,
    start: fake.start,
    port: 0,
    lightcodeHub: new LightcodeHub({ root, waitMs: 1000 }),
    v2: { hostKey, phones, pairing },
  });
  try {
    const channel = new SessionPhone(host.url);
    const hostPublic = await exportPublicKey(hostKey.publicKey);
    const session = await sessionInitiator(phoneKey, hostPublic, channel, PHONE_ID);

    const sent = await sealedCall(host, channel, session, { op: "send", target: "claude-s1", text: "Hello" });
    assert.equal(sent.status, 200);
    assert.deepEqual(sent.answer, { ok: true, delivered: true, queued: false, why: "" });
    assert.ok(!JSON.stringify(sent.answer).includes(HUB_TOKEN));
    assert.deepEqual(hub.received.find((entry) => entry.path === "/api/user")?.body, { target: "claude-s1", text: "Hello" });

    const started = await sealedCall(host, channel, session, { op: "start", assistant: true, prompt: "Hello assistant" });
    assert.equal(started.status, 200);
    assert.deepEqual(started.answer, { ok: true, started: true, pid: 4321, why: "" });
    assert.ok(!JSON.stringify(started.answer).includes(HUB_TOKEN));
    assert.deepEqual(hub.received.find((entry) => entry.path === "/api/dispatch")?.body, {
      folder: "",
      prompt: "Hello assistant",
      agent: "",
      resume: "",
      harness: "",
      task: "",
      worker: "",
      cols: 0,
      rows: 0,
      assistant: true,
    });

    const answered = await sealedCall(host, channel, session, { op: "answer", target: "claude-s1", id: "r1", choice: "Allow once" });
    assert.equal(answered.status, 200);
    assert.deepEqual(answered.answer, { ok: true, answer: { ok: true, why: "" } });
    assert.ok(!JSON.stringify(answered.answer).includes(HUB_TOKEN));
    const forwarded = hub.received.filter((entry) => entry.path === "/api/answer").at(-1);
    assert.equal(forwarded?.body?.["choice"], "Allow once");
    assert.equal(forwarded?.body?.["answers"], "[]");
    assert.equal(Object.prototype.hasOwnProperty.call(forwarded?.body ?? {}, "hubToken"), false);

    const approved = await sealedCall(host, channel, session, { op: "approval", target: "claude-s1", mode: "full" });
    assert.equal(approved.status, 200);
    assert.deepEqual(approved.answer, { ok: true, answer: { ok: true, why: "" } });
    assert.ok(!JSON.stringify(approved.answer).includes(HUB_TOKEN));
    assert.deepEqual(hub.received.find((entry) => entry.path === "/api/approval")?.body, { target: "claude-s1", mode: "full" });
  } finally {
    await host.close();
    await hub.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("no hub file and no lightcode on PATH answers 503", async () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  const empty = join(root, "empty");
  mkdirSync(empty);
  const savedPath = process.env["PATH"];
  process.env["PATH"] = empty;
  let spawned = false;
  const spawnHub: SpawnHub = () => {
    spawned = true;
  };
  const fake = new FakeAgents();
  const host = await createHost({
    token: TOKEN,
    start: fake.start,
    port: 0,
    lightcodeHub: new LightcodeHub({ root, spawnHub, waitMs: 100 }),
  });
  try {
    const response = await post(host, "/v1/sessions", { op: "snapshot" });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { ok: false, message: HUB_NOT_RUNNING });
    assert.equal(spawned, false);
    const rows = await post(host, "/v1/sessions", { op: "rows", target: "claude-s1" });
    assert.equal(rows.status, 503);
    const send = await post(host, "/v1/sessions", { op: "send", target: "claude-s1", text: "hi" });
    assert.equal(send.status, 503);
    const answer = await post(host, "/v1/sessions", { op: "answer", target: "claude-s1", id: "r1", choice: "Deny" });
    assert.equal(answer.status, 503);
    const start = await post(host, "/v1/sessions", { op: "start", assistant: true });
    assert.equal(start.status, 503);
    const approval = await post(host, "/v1/sessions", { op: "approval", target: "claude-s1", mode: "full" });
    assert.equal(approval.status, 503);
  } finally {
    await host.close();
    process.env["PATH"] = savedPath;
    rmSync(root, { recursive: true, force: true });
  }
});

test("a hub starts on demand when lightcode is on PATH", async () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  const bin = join(root, "bin");
  mkdirSync(bin);
  writeFileSync(join(bin, "lightcode"), "#!/bin/sh\nexit 0\n");
  chmodSync(join(bin, "lightcode"), 0o755);
  const savedPath = process.env["PATH"];
  process.env["PATH"] = bin + ":" + (savedPath ?? "");
  const hub = new FakeHub();
  const spawned: { command: string; args: string[] }[] = [];
  const spawnHub: SpawnHub = (command, args) => {
    spawned.push({ command, args });
    void hub.start(root);
  };
  const fake = new FakeAgents();
  const lightcodeHub = new LightcodeHub({ root, spawnHub, waitMs: 2000 });
  assert.equal(await lightcodeHub.sessionNotices(), null);
  assert.equal(spawned.length, 0);
  const host = await createHost({
    token: TOKEN,
    start: fake.start,
    port: 0,
    lightcodeHub,
  });
  try {
    const response = await post(host, "/v1/sessions", { op: "snapshot" });
    assert.equal(response.status, 200);
    assert.equal(spawned.length, 1);
    assert.ok(spawned[0]?.args.includes("--hub"));
  } finally {
    await host.close();
    await hub.stop();
    process.env["PATH"] = savedPath;
    rmSync(root, { recursive: true, force: true });
  }
});

const sealedCall = async (
  host: Host,
  channel: SessionPhone,
  session: Session,
  body: unknown,
): Promise<{ status: number; answer: Record<string, unknown> | null }> => {
  const response = await fetch(host.url + "/v2/sessions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ session: channel.sessionId, m: await sealJson(session, body) }),
  });
  if (response.status === 200) {
    const text = (await response.json()) as Record<string, unknown>;
    return { status: 200, answer: await openJson(session, String(text["m"])) };
  }
  return { status: response.status, answer: (await response.json()) as Record<string, unknown> };
};

test("a paired phone's snapshot and rows are sealed, and an unknown session is refused", async () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  const hub = new FakeHub();
  await hub.start(root);
  const hostKey = await loadOrCreateHostKey(root);
  const phones = new PhoneStore(join(root, "phones.json"));
  const phoneKey: KeyPair = await generateKeyPair();
  phones.add({
    id: PHONE_ID,
    name: "Pixel",
    publicKey: encodeBase64(await exportPublicKey(phoneKey.publicKey)),
    pairedAt: new Date().toISOString(),
  });
  const pairing = new PairingWindow({
    hostKey,
    phones,
    hostName: "Studio",
    askCode: () => new Promise<string>(() => undefined),
    say: () => undefined,
  });
  const fake = new FakeAgents();
  const host = await createHost({
    name: "Studio Mac",
    token: TOKEN,
    start: fake.start,
    port: 0,
    lightcodeHub: new LightcodeHub({ root, waitMs: 1000 }),
    v2: { hostKey, phones, pairing },
  });
  try {
    const channel = new SessionPhone(host.url);
    const hostPublic = await exportPublicKey(hostKey.publicKey);
    const session = await sessionInitiator(phoneKey, hostPublic, channel, PHONE_ID);

    const snapshot = await sealedCall(host, channel, session, { op: "snapshot", limit: 10 });
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.answer?.["ok"], true);
    assert.deepEqual(snapshot.answer?.["computer"], { name: "Studio Mac" });
    assert.deepEqual(snapshot.answer?.["sessions"], SESSIONS);
    assert.deepEqual(snapshot.answer?.["requests"], REQUESTS);
    assert.deepEqual(snapshot.answer?.["limits"], EXPECTED_LIMITS);
    assert.ok(!JSON.stringify(snapshot.answer).includes(HUB_TOKEN));

    assert.equal(snapshot.answer?.["notices"], true);
    const sendNotice = (m: string) => post(host, "/v2/session-notices", { session: channel.sessionId, m });
    const calls = hub.received.length;
    const command = await sendNotice(await sealJson(session, { op: "send", target: "claude-s1", text: "hello" }));
    assert.equal(command.status, 400);
    assert.equal(hub.received.length, calls);
    const check = await sendNotice(encodeBase64(await session.send.seal(new TextEncoder().encode("notices"))));
    assert.equal(check.status, 200);
    assert.deepEqual(hub.received.slice(calls).map(({ method, path }) => method + " " + path).sort(), [
      "GET /api/requests",
      "GET /api/sessions",
    ]);
    const reply = await check.json();
    assert.ok(typeof reply === "object" && reply !== null && "m" in reply && typeof reply.m === "string");
    assert.deepEqual(await openJson(session, reply.m), {
      ok: true,
      sessions: SESSIONS.map(({ key, state, turns }) => ({ key, state, turns })),
      requests: REQUESTS.map(({ session, id }) => ({ session, id })),
    });

    const rows = await sealedCall(host, channel, session, { op: "rows", target: "claude-s1", limit: 2 });
    assert.equal(rows.status, 200);
    assert.equal(rows.answer?.["ok"], true);
    assert.deepEqual(rows.answer?.["rows"], ROWS);
    assert.equal(rows.answer?.["revision"], 7);

    const malformed = await sealedCall(host, channel, session, { op: "rows", target: "" });
    assert.equal(malformed.status, 400);
    assert.equal(malformed.answer?.["ok"], false);

    const wrong = await fetch(host.url + "/v2/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: "nope", m: encodeBase64(new Uint8Array(32)) }),
    });
    assert.equal(wrong.status, 404);
    assert.deepEqual(await wrong.json(), { ok: false, message: "no such session" });
  } finally {
    await host.close();
    await hub.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unpaired phone is refused before any hub call", async () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  const hub = new FakeHub();
  await hub.start(root);
  const hostKey = await loadOrCreateHostKey(root);
  const phones = new PhoneStore(join(root, "phones.json"));
  const phoneKey = await generateKeyPair();
  const pairing = new PairingWindow({
    hostKey,
    phones,
    hostName: "Studio",
    askCode: () => new Promise<string>(() => undefined),
    say: () => undefined,
  });
  const fake = new FakeAgents();
  const host = await createHost({
    name: "Studio Mac",
    token: TOKEN,
    start: fake.start,
    port: 0,
    lightcodeHub: new LightcodeHub({ root, waitMs: 1000 }),
    v2: { hostKey, phones, pairing },
  });
  try {
    const channel = new SessionPhone(host.url);
    const hostPublic = await exportPublicKey(hostKey.publicKey);
    await assert.rejects(() => sessionInitiator(phoneKey, hostPublic, channel, PHONE_ID), /unknown phone/);
    assert.equal(hub.received.length, 0);
  } finally {
    await host.close();
    await hub.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test("LightcodeHub's sessions methods call the hub with its token", async () => {
  const hub = new FakeHub();
  const root = mkdtempSync(join(tmpdir(), "carlos-ai-host-sessions-"));
  await hub.start(root);
  const client = new LightcodeHub({ root, waitMs: 1000 });
  try {
    const sessions = await client.sessions(5, 20);
    assert.deepEqual(sessions, { sessions: SESSIONS, limits: LIMITS });
    const rows = await client.sessionRows("claude-s1", "row-9", 10);
    assert.deepEqual(rows, { revision: 7, seq: 12, rows: ROWS, hasMore: true, lastRowId: "row-2" });
    const sentUser = await client.sendUser("claude-s1", "hello");
    assert.deepEqual(sentUser, { ok: true, delivered: true, queued: false, why: "" });
    const answered = await client.answerSession({ target: "claude-s1", id: "r1", state: "answered", choice: "Allow once" });
    assert.deepEqual(answered, { ok: true, why: "" });
    const approved = await client.approval("claude-s1", "full");
    assert.deepEqual(approved, { ok: true, why: "" });
    assert.equal(hub.received.find((entry) => entry.path === "/api/user")?.body?.["target"], "claude-s1");
    assert.equal(hub.received.find((entry) => entry.path === "/api/answer")?.body?.["choice"], "Allow once");
    assert.ok(hub.received.every((entry) => entry.method !== "GET" || entry.path.startsWith("/api/")));
  } finally {
    await hub.stop();
    rmSync(root, { recursive: true, force: true });
  }
});
