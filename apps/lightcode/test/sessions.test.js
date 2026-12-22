import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDevHost, setDevScenario } from "../src/lib/dev.js";
import {
  APPROVAL_LABELS,
  APPROVAL_MODES,
  activityOf,
  agentName,
  answerBody,
  approvalLabel,
  approvalOptions,
  choiceLabel,
  compareSessions,
  computerMeta,
  computerName,
  contextPercent,
  diffLines,
  findSession,
  formatAge,
  formatAgo,
  formatClock,
  formatCost,
  formatDuration,
  formatLimitTime,
  formatSync,
  groupSessions,
  headerStateLabel,
  IDLE_TRANSCRIPT_POLL_MS,
  LIST_POLL_MS,
  START_POLL_MS,
  START_TIMEOUT_MS,
  LIVE_TRANSCRIPT_POLL_MS,
  isGrantRefusal,
  isWaiting,
  computerLimits,
  limitForAgent,
  limitParts,
  limitTone,
  listSubtitle,
  parseAnswer,
  parseComputer,
  parseLimit,
  parseLimits,
  parsePatch,
  parsePlanSteps,
  parseQuestions,
  parseRequest,
  parseSavedFolders,
  parseSendAnswer,
  parseStartAnswer,
  permissionChoices,
  pickLabels,
  parseSession,
  parseTodos,
  parseTranscriptWindow,
  patchStat,
  projectOf,
  questionsReady,
  requestFor,
  requestLabel,
  rowStateLabel,
  safeDecode,
  sessionRoute,
  sessionTitle,
  folderChoices,
  folderName,
  addSavedFolder,
  removeSavedFolder,
  recentFolders,
  startBody,
  matchStartedSession,
  pendingSessionSummary,
  sessionRouteKey,
  transcriptAdvanced,
  startAgentName,
  START_AGENTS,
  subagentOf,
  toolInputText,
  toolResultFlags,
  toolResultText,
  toolStatus,
  transcriptPollMs,
  verbOf,
} from "../src/lib/sessions.js";

const NOW = 1_800_000_000_000;
const MIN = 60_000;

/** @param {number} ago @returns {number} */
const at = (ago) => NOW - ago;

/** @param {string} id @param {Partial<import("../src/lib/sessions.js").Computer>} [patch] @returns {import("../src/lib/sessions.js").Computer} */
const computer = (id, patch = {}) => ({
  id,
  name: id === "studio" ? "Studio" : "alanleal-730QDA",
  online: true,
  lastSeenMs: at(5000),
  error: "",
  limits: [],
  ...patch,
});

/** @param {string} key @param {string} computerId @param {Partial<import("../src/lib/sessions.js").SessionSummary>} [patch] */
const session = (key, computerId, patch = {}) => ({
  key,
  computer: computerId,
  live: true,
  pid: 0,
  folder: "",
  project: "project",
  projectName: "project",
  agent: "Claude Code",
  harness: "",
  session: "",
  device: "",
  state: "working",
  title: "Title " + key,
  task: "",
  turns: 1,
  outcome: "",
  assistant: false,
  model: "Opus 4.5",
  costUsd: 0.42,
  contextUsed: 76000,
  contextSize: 200000,
  activity: "",
  activitySince: 0,
  lastActivity: "",
  startedMs: at(3 * MIN),
  updatedMs: at(2 * MIN),
  endedMs: 0,
  ended: false,
  approval: "ask",
  ...patch,
});

/** @param {Partial<import("../src/lib/sessions.js").OpenRequest>} [patch] */
const request = (patch = {}) => ({
  session: "web",
  computer: "studio",
  id: "req-1",
  category: "permission",
  name: "Bash",
  summary: "git push origin main",
  detail: JSON.stringify({ command: "git push origin main" }),
  questions: "[]",
  choices: ["Allow once", "Allow always", "Deny"],
  openedMs: at(2 * MIN),
  ...patch,
});

describe("the times, costs and meters the sessions show", () => {
  it("writes ages and clock times as the list and headers do", () => {
    assert.equal(formatAge(at(10_000), NOW), "just now");
    assert.equal(formatAge(at(2 * MIN), NOW), "2 min");
    assert.equal(formatAge(at(3 * 60 * MIN), NOW), "3 h");
    assert.equal(formatAge(at(2 * 24 * 60 * MIN), NOW), "2 d");
    assert.equal(formatAgo(at(31 * MIN), NOW), "31 min ago");
    assert.equal(formatAgo(at(5000), NOW), "just now");
    assert.match(formatClock(at(2 * MIN)), /^\d{2}:\d{2}$/);
    assert.equal(formatSync(0, NOW), "synced now");
    assert.equal(formatSync(at(5000), NOW), "synced now");
    assert.match(formatSync(at(10 * MIN), NOW), /^synced \d{2}:\d{2}$/);
  });

  it("writes costs, context percentages and durations", () => {
    assert.equal(formatCost(0.42), "$0.42");
    assert.equal(formatCost(0), "$0.00");
    assert.equal(formatCost(Number.NaN), "$0.00");
    assert.equal(contextPercent(session("a", "studio")), 38);
    assert.equal(contextPercent(session("a", "studio", { contextUsed: 500000 })), 100);
    assert.equal(contextPercent(session("a", "studio", { contextSize: 0 })), 0);
    assert.equal(formatDuration(48000), "48 s");
    assert.equal(formatDuration(800), "800 ms");
    assert.equal(formatDuration(125000), "2 m 5 s");
  });
});

describe("parsing the host's answers", () => {
  it("keeps a computer, a session and an open request, dropping malformed ones", () => {
    assert.deepEqual(parseComputer({ id: "studio", name: "Studio", online: true }), { id: "studio", name: "Studio", online: true, lastSeenMs: 0, error: "", limits: [] });
    assert.equal(parseComputer({ name: "No id" }), null);
    const parsed = parseSession({ key: "web", computer: "studio", state: "waiting", endedMs: 0, contextUsed: 42000, contextSize: 200000 });
    assert.equal(parsed?.key, "web");
    assert.equal(parsed?.agent, "");
    assert.equal(parsed?.contextUsed, 42000);
    assert.equal(parseSession({ title: "No key" }), null);
    assert.equal(parseSession({ key: "a", approval: "full" })?.approval, "full");
    assert.equal(parseSession({ key: "a", approval: "auto" })?.approval, "auto");
    assert.equal(parseSession({ key: "a", approval: "bogus" })?.approval, "");
    assert.equal(parseSession({ key: "a" })?.approval, "");
    assert.deepEqual(APPROVAL_MODES, ["ask", "auto", "plan", "full"]);
    assert.deepEqual(approvalOptions(), [
      { value: "ask", label: "Ask first" },
      { value: "auto", label: "Edits allowed" },
      { value: "plan", label: "Plan" },
      { value: "full", label: "Allow all" },
    ]);
    assert.equal(approvalLabel("full"), APPROVAL_LABELS["full"]);
    assert.equal(approvalLabel("missing"), "");
    assert.equal(parseSession({ key: "old", state: "ended" })?.ended, true);
    const open = parseRequest({ session: "web", id: "r1", category: "permission", choices: ["Allow once", 4, "Deny"], questions: "[]" }, "studio");
    assert.deepEqual(open?.choices, ["Allow once", "Deny"]);
    assert.equal(open?.computer, "studio");
    assert.equal(parseRequest({ session: "web" }), null);
  });

  it("reads questions, plan steps and permission choice labels", () => {
    const questions = parseQuestions(
      JSON.stringify([
        {
          question: "Which sensor?",
          header: "Camera",
          multi: true,
          options: [{ label: "Sony", description: "IMX582" }, { label: "OmniVision" }],
        },
      ]),
    );
    assert.deepEqual(questions, [
      {
        question: "Which sensor?",
        header: "Camera",
        multi: true,
        options: [
          { optionLabel: "Sony", optionDescription: "IMX582" },
          { optionLabel: "OmniVision", optionDescription: "" },
        ],
      },
    ]);
    assert.deepEqual(parseQuestions("not json"), []);
    assert.deepEqual(parseQuestions("[]"), []);
    assert.deepEqual(parsePlanSteps("1. Read\n2) Write\n- Run\n\nPush"), ["Read", "Write", "Run", "Push"]);
    assert.equal(choiceLabel("allow_once"), "Allow once");
    assert.equal(choiceLabel("allow_always"), "Allow always");
    assert.equal(choiceLabel("deny"), "Deny");
    assert.equal(choiceLabel("Grant write access"), "Grant write access");
    assert.equal(choiceLabel("Custom"), "Custom");
  });

  it("reads a transcript window and its tool rows", () => {
    const window = parseTranscriptWindow({
      revision: 4,
      seq: 9,
      hasMore: true,
      rows: [
        { id: "m1", kind: "message", role: "user", at: at(MIN), text: "Hello", done: true },
        { id: "t1", kind: "tool", at: at(2 * MIN), name: "Run", category: "run", summary: "pnpm test", status: "running", result: { text: "out", truncated: true } },
        { id: "bad" },
        { id: "t2", kind: "tool", at: 0, name: "Edit", category: "edit", summary: "a.ts", patch: [{ oldStart: 4, newStart: 4, lines: [" a", "-b", "+c"] }] },
        { id: "p1", kind: "plan", at: 0, call: "call-p1", name: "Plan", summary: "2 steps", status: "done", steps: [{ text: "One", state: "done" }, { text: "Two", state: "doing" }] },
      ],
    });
    assert.equal(window?.revision, 4);
    assert.equal(window?.rows.length, 4);
    assert.equal(window?.lastRowId, "p1");
    assert.equal(parseTranscriptWindow({ rows: "no" })?.rows.length, 0);
    const tool = window?.rows[1];
    assert.ok(tool);
    assert.equal(verbOf(tool), "Run");
    assert.equal(toolStatus(tool), "running");
    assert.equal(toolResultText(tool), "out");
    assert.deepEqual(toolResultFlags(tool), { isError: false, truncated: true });
    assert.equal(verbOf({ id: "x", kind: "tool", at: 0, category: "search" }), "Search");
    assert.equal(toolStatus({ id: "x", kind: "tool", at: 0, status: "failed" }), "error");
  });

  it("reads patches, todos, subagents and tool inputs", () => {
    const patch = parsePatch({ lines: [" ctx", "-old", "+new"] });
    assert.equal(patch.length, 1);
    assert.deepEqual(diffLines(patch[0]).map((line) => line.kind), ["ctx", "del", "add"]);
    assert.equal(patchStat("", patch), "+1 −1");
    assert.deepEqual(parseTodos([{ text: "Done", state: "done" }, { text: "Now", state: "active" }, { text: "Later" }, "Plain"]), [
      { text: "Done", state: "done" },
      { text: "Now", state: "now" },
      { text: "Later", state: "todo" },
      { text: "Plain", state: "todo" },
    ]);
    const info = subagentOf({
      id: "s1",
      kind: "subagent",
      at: 0,
      call: "call-s1",
      name: "Task",
      category: "agent",
      summary: "Read the shell's Settings views",
      model: "Haiku 4.5",
      callCount: 6,
      durationMs: 48000,
      status: "done",
      agent: "Explore",
      children: [
        { id: "s1-c1", kind: "tool", at: 0, call: "call-c1", name: "Read", category: "read", summary: "a.ts", status: "done" },
        { id: "s1-c2", kind: "message", at: 0, role: "agent", text: "done", done: true },
      ],
    });
    assert.equal(info.name, "Explore");
    assert.equal(info.task, "Read the shell's Settings views");
    assert.equal(info.calls, 6);
    assert.equal(info.durationMs, 48000);
    assert.equal(info.children.length, 2);
    assert.equal(info.children[0]?.name, "Read");
    assert.equal(toolInputText({ id: "x", kind: "tool", at: 0, input: { command: "ls -la" } }), "ls -la");
    assert.equal(toolInputText({ id: "x", kind: "tool", at: 0, input: { path: "/tmp" } }), '{\n  "path": "/tmp"\n}');
  });
});

describe("the labels a row and a header show", () => {
  it("marks a session waiting, working, idle or ended", () => {
    const waiting = session("web", "studio", { state: "waiting" });
    const working = session("unix", "studio", { state: "working" });
    const idle = session("docs", "studio", { state: "idle", lastActivity: "Read docs/apps/making.md" });
    const ended = session("ssh", "linux", { state: "ended", ended: true, endedMs: at(31 * MIN) });
    assert.equal(rowStateLabel(waiting), "Waiting for you");
    assert.equal(rowStateLabel(working), "Working");
    assert.equal(rowStateLabel(idle), "Idle");
    assert.equal(rowStateLabel(ended), "Ended");
    assert.equal(isWaiting(waiting), true);
    assert.equal(isWaiting(ended, request()), false);
    assert.equal(headerStateLabel(working), "Working on a turn");
    assert.equal(headerStateLabel(working, null, true), "Out of reach");
    assert.equal(headerStateLabel(ended), "Ended");
    assert.equal(activityOf(idle), "Last: Read docs/apps/making.md");
    assert.equal(activityOf(ended), "Finished · " + formatClock(at(31 * MIN)));
    assert.equal(activityOf(working), "Working");
  });

  it("turns an open request into the waiting row's activity", () => {
    const web = session("web", "studio", { state: "waiting" });
    assert.equal(activityOf(web, request()), "Wants to run git push origin main");
    assert.equal(activityOf(web, request({ summary: "Wants to run make" })), "Wants to run make");
    assert.equal(activityOf(web, request({ category: "question", summary: "Which sensor?" })), "Asks: Which sensor?");
    assert.equal(activityOf(web, request({ category: "question", summary: "Asks: Which sensor?" })), "Asks: Which sensor?");
    assert.equal(requestLabel(request()), "permission request");
    assert.equal(requestLabel(request({ category: "question" })), "question");
    assert.equal(requestLabel(request({ category: "plan" })), "plan");
    assert.equal(requestLabel(request({ category: "access" })), "access request");
  });

  it("names projects, agents and computers", () => {
    assert.equal(projectOf(session("a", "studio", { project: "website", projectName: "website", folder: "/home/a/website" })), "website");
    assert.equal(projectOf(session("a", "studio", { project: "", projectName: "", folder: "/home/a/lightos" })), "lightos");
    assert.equal(agentName("Codex"), "Codex");
    assert.equal(agentName("Claude Code"), "Claude");
    assert.equal(agentName("claude"), "Claude");
    assert.equal(agentName("opencode"), "opencode");
    assert.equal(agentName("light-agent"), "light agent");
    assert.equal(agentName("light"), "light");
    assert.equal(agentName("Other"), "Other");
    assert.equal(agentName(""), "Agent");
    assert.equal(computerName(computer("studio")), "Studio");
    assert.equal(computerMeta(computer("studio")), "");
    assert.equal(computerMeta(computer("linux", { online: false, lastSeenMs: at(5 * 60 * MIN) })), "Out of reach · last seen " + formatClock(at(5 * 60 * MIN)));
  });

  it("falls back to the project name for a title and never the session key", () => {
    const untitled = session("claude-b99bad22-bab3-494d-94ad-5e9b", "studio", { title: "", task: "", project: "lightcode", projectName: "lightcode", folder: "/home/a/lightcode" });
    assert.equal(sessionTitle(untitled), "lightcode");
    assert.equal(sessionTitle(session("web", "studio", { title: "Write the notes" })), "Write the notes");
    assert.equal(sessionTitle(session("task", "studio", { title: "", task: "A task" })), "A task");
    assert.equal(sessionTitle(session("none", "studio", { title: "", task: "", project: "", projectName: "", folder: "" })), "Untitled");
  });
});

describe("the list's grouping, order and subtitle", () => {
  it("groups by computer with waiting sessions first, then recently updated", () => {
    const studio = computer("studio");
    const linux = computer("linux");
    const web = session("web", "studio", { state: "waiting", updatedMs: at(2 * MIN) });
    const unix = session("unix", "studio", { state: "working", updatedMs: at(20_000) });
    const docs = session("docs", "studio", { state: "idle", updatedMs: at(18 * MIN) });
    const cam = session("cam", "linux", { state: "waiting", updatedMs: at(4 * MIN) });
    const requests = [request({ session: "web", computer: "studio" }), request({ session: "cam", computer: "linux", id: "req-2" })];
    const endedNew = session("ended-new", "studio", { state: "ended", ended: true, updatedMs: at(31 * MIN), endedMs: at(31 * MIN) });
    const endedOld = session("ended-old", "studio", { state: "ended", ended: true, updatedMs: at(90 * MIN), endedMs: at(90 * MIN) });
    const groups = groupSessions([studio, linux], [docs, endedOld, unix, web, cam, endedNew], requests);
    assert.deepEqual(groups[0].sessions.map((entry) => entry.key), ["web", "unix", "docs", "ended-new", "ended-old"]);
    assert.deepEqual(groups[1].sessions.map((entry) => entry.key), ["cam"]);
    assert.equal(requestFor(web, requests)?.id, "req-1");
    assert.equal(requestFor(session("other", "studio"), requests), null);
    assert.ok(compareSessions(web, unix, requests) < 0);
    assert.ok(compareSessions(endedNew, endedOld, requests) < 0);
    assert.ok(compareSessions(unix, endedNew, requests) < 0);
  });

  it("writes the subtitle for loading, error, empty, attention and nothing", () => {
    assert.equal(listSubtitle({ computers: [], sessions: [], requests: [], status: "loading" }), "Asking carlOS’s AI host for your computers…");
    assert.equal(listSubtitle({ computers: [], sessions: [], requests: [], status: "empty" }), "Nothing to show until one is paired.");
    assert.equal(listSubtitle({ computers: [], sessions: [], requests: [], status: "grant" }), "");
    assert.equal(listSubtitle({ computers: [computer("studio")], sessions: [], requests: [], status: "error" }), "Studio is not reachable right now.");
    assert.equal(
      listSubtitle({ computers: [computer("studio"), computer("linux")], sessions: [], requests: [], status: "error" }),
      "Studio and alanleal-730QDA are not reachable right now.",
    );
    const web = session("web", "studio", { state: "waiting" });
    const unix = session("unix", "studio", { state: "working" });
    assert.equal(
      listSubtitle({
        computers: [computer("studio")],
        sessions: [web, unix],
        requests: [request()],
        status: "ready",
      }),
      "1 need you",
    );
    assert.equal(
      listSubtitle({ computers: [computer("studio")], sessions: [unix], requests: [], status: "ready" }),
      "1 working",
    );
    const idle = session("idle", "studio", { state: "idle" });
    const ended = session("ssh", "linux", { state: "ended", ended: true, endedMs: at(31 * MIN), updatedMs: at(31 * MIN) });
    assert.equal(
      listSubtitle({ computers: [computer("studio"), computer("linux")], sessions: [idle, ended], requests: [], status: "ready" }),
      "",
    );
    assert.equal(isGrantRefusal(new Error("Lightcode may not use computer:sessions")), true);
    assert.equal(isGrantRefusal(new Error("carlOS’s AI host stopped answering.")), false);
  });
});

describe("routes and selection", () => {
  it("round-trips a session's route and finds the right computer's session", () => {
    const path = sessionRoute("studio", "web app");
    assert.equal(path, "/session/studio/web%20app");
    assert.equal(safeDecode("web%20app"), "web app");
    assert.equal(safeDecode("%"), "%");
    const sessions = [session("web", "studio"), session("web", "linux")];
    assert.equal(findSession(sessions, "linux", "web")?.computer, "linux");
    assert.equal(findSession(sessions, "studio", "missing"), null);
    assert.equal(formatAge(0, NOW), "");
  });
});

describe("the bodies the panel buttons send", () => {
  it("maps a permission, a plan, a question and an access request to computer.answer bodies", () => {
    const perm = request();
    assert.deepEqual(permissionChoices(perm), [
      { value: "Allow once", label: "Allow once" },
      { value: "Allow always", label: "Allow always" },
      { value: "Deny", label: "Deny" },
    ]);
    assert.deepEqual(permissionChoices(request({ choices: ["allow_once", "deny"] })), [
      { value: "allow_once", label: "Allow once" },
      { value: "deny", label: "Deny" },
    ]);
    assert.deepEqual(answerBody(perm, { choice: "Allow once" }), {
      target: "web",
      id: "req-1",
      choice: "Allow once",
    });
    assert.deepEqual(answerBody(request({ category: "plan", id: "plan-1" }), { choice: "approve" }), {
      target: "web",
      id: "plan-1",
      choice: "approve",
    });
    assert.deepEqual(answerBody(request({ category: "plan", id: "plan-1" }), { choice: "reject", message: "Add a rollback step" }), {
      target: "web",
      id: "plan-1",
      choice: "reject",
      message: "Add a rollback step",
    });
    const answers = [{ question: "Which sensor?", labels: ["Sony"], text: "Or the OmniVision" }];
    assert.deepEqual(answerBody(request({ category: "question", id: "q-1" }), { answers }), {
      target: "web",
      id: "q-1",
      answers,
    });
    assert.deepEqual(answerBody(request({ category: "access", id: "a-1" }), { answers: [{ question: "Grant write access to /mnt/data?", labels: ["Grant write access"], text: "" }] }), {
      target: "web",
      id: "a-1",
      answers: [{ question: "Grant write access to /mnt/data?", labels: ["Grant write access"], text: "" }],
    });
    assert.deepEqual(answerBody(perm, { state: "cancelled" }), {
      target: "web",
      id: "req-1",
      state: "cancelled",
    });
  });

  it("toggles labels for a multi question and reads a send answer", () => {
    assert.deepEqual(pickLabels(false, ["Sony"], "OmniVision"), ["OmniVision"]);
    assert.deepEqual(pickLabels(true, ["Sony"], "OmniVision"), ["Sony", "OmniVision"]);
    assert.deepEqual(pickLabels(true, ["Sony", "OmniVision"], "Sony"), ["OmniVision"]);
    const multiQuestion = {
      question: "Which sensors?",
      header: "Sensors",
      multi: true,
      options: [
        { optionLabel: "Sony IMX582", optionDescription: "" },
        { optionLabel: "OmniVision OV48B", optionDescription: "" },
      ],
    };
    const singleQuestion = {
      question: "Which app?",
      header: "App",
      multi: false,
      options: [{ optionLabel: "Camera", optionDescription: "" }],
    };
    let labels = pickLabels(true, [], "Sony IMX582");
    labels = pickLabels(true, labels, "OmniVision OV48B");
    assert.deepEqual(labels, ["Sony IMX582", "OmniVision OV48B"]);
    assert.equal(questionsReady([multiQuestion], [labels], [""]), true);
    assert.equal(questionsReady([multiQuestion, singleQuestion], [labels, []], ["", ""]), false);
    assert.equal(questionsReady([multiQuestion, singleQuestion], [labels, []], ["", "Camera"]), true);
    assert.equal(questionsReady([multiQuestion], [[]], ["   "]), false);
    assert.equal(questionsReady([], [], []), false);
    const answers = [
      { question: "Which sensors?", labels, text: "" },
      { question: "Which app?", labels: [], text: "Camera" },
    ];
    assert.deepEqual(answerBody(request({ category: "question", id: "q-multi" }), { answers }), {
      target: "web",
      id: "q-multi",
      answers,
    });
    assert.deepEqual(parseSendAnswer({ delivered: true, queued: false, why: "" }), { delivered: true, queued: false, why: "" });
    assert.deepEqual(parseSendAnswer({ delivered: false, queued: true, why: "queued behind a turn" }), {
      delivered: false,
      queued: true,
      why: "queued behind a turn",
    });
    assert.deepEqual(parseSendAnswer({ delivered: false, queued: false, why: "The session is busy." }), {
      delivered: false,
      queued: false,
      why: "The session is busy.",
    });
    assert.deepEqual(parseSendAnswer(null), { delivered: false, queued: false, why: "" });
    assert.deepEqual(parseAnswer({ ok: true, why: "" }), { ok: true, why: "" });
    assert.deepEqual(parseAnswer({ ok: false, why: "No open request r1." }), { ok: false, why: "No open request r1." });
    assert.deepEqual(parseAnswer({ ok: false }), { ok: false, why: "" });
    assert.deepEqual(parseAnswer(null), { ok: false, why: "" });
  });
});

describe("the agents' rate-limit windows", () => {
  const limit = (patch = {}) => ({
    agent: "claude",
    fiveHour: { usedPercent: 44, resetsAt: 1_800_000_000 },
    sevenDay: { usedPercent: 24, resetsAt: 1_800_500_000 },
    updatedMs: 123,
    ...patch,
  });

  it("parses and drops malformed limits and unknown fields", () => {
    const limits = parseLimits([
      { ...limit(), extra: "dropped" },
      limit({ agent: "" }),
      limit({ fiveHour: { usedPercent: "x", resetsAt: 0 } }),
      limit({ sevenDay: { usedPercent: 1 } }),
      limit({ updatedMs: "soon" }),
      null,
    ]);
    assert.deepEqual(limits, [limit()]);
    assert.equal(parseLimit(null), null);
  });

  it("finds the session agent's windows, matching Claude Code to claude and Codex to codex", () => {
    const limits = [limit(), limit({ agent: "codex", fiveHour: { usedPercent: -1, resetsAt: 0 }, sevenDay: { usedPercent: -1, resetsAt: 0 } })];
    assert.equal(limitForAgent(limits, "Claude Code")?.agent, "claude");
    assert.equal(limitForAgent(limits, "claude")?.agent, "claude");
    assert.equal(limitForAgent(limits, "opencode"), null);
    assert.equal(limitForAgent(limits, ""), null);
  });

  it("writes known windows, omits unknown ones, and marks 80 and 100 percent", () => {
    const parts = limitParts(limit());
    assert.deepEqual(parts.map((part) => part.text), ["5h 44%", "resets " + formatLimitTime(1_800_000_000), "week 24%"]);
    assert.deepEqual(parts.map((part) => part.tone), ["", "", ""]);
    assert.deepEqual(limitParts(limit({ fiveHour: { usedPercent: -1, resetsAt: 0 } })).map((part) => part.text), ["week 24%"]);
    assert.deepEqual(limitParts(limit({ sevenDay: { usedPercent: -1, resetsAt: 0 }, fiveHour: { usedPercent: 85, resetsAt: 0 } })).map((part) => part.text), ["5h 85%"]);
    assert.deepEqual(limitParts(limit({ fiveHour: { usedPercent: -1, resetsAt: 0 }, sevenDay: { usedPercent: -1, resetsAt: 0 } })), []);
    const past = limit({ fiveHour: { usedPercent: 5, resetsAt: 1_700_000_000 }, sevenDay: { usedPercent: 16, resetsAt: 1_800_000_000 } });
    assert.deepEqual(limitParts(past, { now: 1_750_000_000_000 }).map((part) => part.text), ["week 16%"]);
    assert.deepEqual(computerLimits([past], 1_750_000_000_000).map((entry) => entry.parts.map((part) => part.text).join(" ")), ["week 16%"]);
    assert.equal(limitTone(79), "");
    assert.equal(limitTone(80), "warning");
    assert.equal(limitTone(99), "warning");
    assert.equal(limitTone(100), "danger");
    assert.equal(limitParts(limit({ fiveHour: { usedPercent: 100, resetsAt: 0 } }))[0]?.tone, "danger");
    assert.equal(limitParts(limit({ fiveHour: { usedPercent: 85, resetsAt: 0 } }))[0]?.tone, "warning");
  });

  it("lists a computer's compact known agent windows without reset times", () => {
    const entries = computerLimits([
      limit(),
      limit({ agent: "codex", fiveHour: { usedPercent: -1, resetsAt: 0 }, sevenDay: { usedPercent: -1, resetsAt: 0 } }),
      limit({ agent: "opencode", fiveHour: { usedPercent: 85, resetsAt: 0 }, sevenDay: { usedPercent: 40, resetsAt: 0 } }),
    ]);
    assert.deepEqual(entries.map((entry) => entry.agent), ["Claude", "opencode"]);
    assert.deepEqual(entries.map((entry) => entry.parts.map((part) => part.text).join(" · ")), ["5h 44% · week 24%", "5h 85% · week 40%"]);
    assert.equal(entries[1]?.parts[0]?.tone, "warning");
  });
});

describe("polling cadences", () => {
  it("refreshes the list every 15 s and the transcript by the session's state", () => {
    assert.equal(LIST_POLL_MS, 15000);
    assert.equal(START_POLL_MS, 1000);
    assert.equal(START_TIMEOUT_MS, 30000);
    assert.equal(LIVE_TRANSCRIPT_POLL_MS, 2500);
    assert.equal(IDLE_TRANSCRIPT_POLL_MS, 10000);
    assert.equal(transcriptPollMs(session("a", "studio", { state: "working" })), 2500);
    assert.equal(transcriptPollMs(session("a", "studio", { state: "waiting" })), 2500);
    assert.equal(transcriptPollMs(session("a", "studio", { state: "running" })), 2500);
    assert.equal(transcriptPollMs(session("a", "studio", { state: "idle" })), 10000);
    assert.equal(transcriptPollMs(session("a", "studio", { state: "ended" })), null);
    assert.equal(transcriptPollMs(null), 10000);
  });
});

describe("a started session's identity", () => {
  it("finds a session by key, then by pid text, never by pid 0 and preferring live", () => {
    const byPid = session("claude-1", "studio", { pid: 42, session: "uuid-1" });
    const ended = session("old", "studio", { pid: 43, session: "old-uuid", ended: true, state: "ended" });
    const live = session("new", "studio", { pid: 43, session: "new-uuid" });
    const zero = session("zero", "studio", { pid: 0 });
    const all = [byPid, ended, live, zero];
    assert.equal(findSession(all, "studio", "claude-1"), byPid);
    assert.equal(findSession(all, "studio", "42"), byPid);
    assert.equal(findSession(all, "studio", "43"), live);
    assert.equal(findSession(all, "studio", "0"), null);
    assert.equal(findSession(all, "studio", "999"), null);
    assert.equal(findSession([byPid], "linux", "42"), null);
    assert.equal(sessionRouteKey(session("claude-", "studio", { pid: 42, session: "" })), "42");
    assert.equal(sessionRouteKey(session("42", "studio", { pid: 42, session: "" })), "42");
    assert.equal(sessionRouteKey(session("claude-uuid", "studio", { pid: 42, session: "uuid" })), "claude-uuid");
    assert.equal(sessionRouteKey(session("plain", "studio", { pid: 0, session: "" })), "plain");
  });

  it("matches a started session by pid when there is one, falling back to folder and agent for pid 0", () => {
    const first = session("claude-", "studio", { pid: 7, folder: "/home/me/app", agent: "Claude Code", session: "", updatedMs: at(2 * MIN) });
    const second = session("claude-", "studio", { pid: 8, folder: "/home/me/app", agent: "Claude Code", session: "", updatedMs: at(MIN) });
    const all = [first, second];
    assert.equal(matchStartedSession(all, "studio", { pid: 8, folder: "/home/me/app", agent: "claude" }), second);
    assert.equal(matchStartedSession(all, "studio", { pid: 7, folder: "/home/me/other", agent: "codex" }), first);
    assert.equal(matchStartedSession(all, "studio", { pid: 0, folder: "/home/me/app", agent: "claude", existing: [] }), second);
    assert.equal(
      matchStartedSession(all, "studio", { pid: 0, folder: "/home/me/app", agent: "claude", existing: ["claude-"] }),
      null,
    );
    const renamed = session("claude-uuid", "studio", { pid: 7, folder: "/home/me/app", agent: "Claude Code", session: "uuid" });
    assert.equal(matchStartedSession([renamed], "studio", { pid: 7, folder: "/home/me/other" }), renamed);
  });

  it("knows when a transcript moved past its baseline and builds a pending summary", () => {
    const win = { revision: 1, seq: 1, rows: [{ id: "a", kind: "message", at: 1 }, { id: "b", kind: "message", at: 2 }], hasMore: false, lastRowId: "b" };
    assert.equal(transcriptAdvanced(null, ""), false);
    assert.equal(transcriptAdvanced({ ...win, rows: [] }, ""), false);
    assert.equal(transcriptAdvanced(win, ""), true);
    assert.equal(transcriptAdvanced(win, "b"), false);
    assert.equal(transcriptAdvanced({ ...win, rows: [...win.rows, { id: "c", kind: "message", at: 3 }] }, "b"), true);
    const pending = {
      computer: "studio",
      key: "42",
      pid: 42,
      folder: "/home/me/app",
      agent: "claude",
      prompt: "Build it",
      assistant: false,
      resume: "",
      baselineLastRowId: "",
      startedAt: 1000,
      appeared: false,
      resolvedId: false,
      timedOut: false,
      existing: [],
    };
    const summary = pendingSessionSummary(pending);
    assert.equal(summary.key, "42");
    assert.equal(summary.projectName, "app");
    assert.equal(summary.agent, "Claude");
    assert.equal(summary.title, "Build it");
    assert.equal(summary.ended, false);
    const assistant = pendingSessionSummary({ ...pending, folder: "", assistant: true, agent: "claude", prompt: "" });
    assert.equal(assistant.projectName, "Assistant");
  });
});

describe("the dev stand-in's answers match the host API", () => {
  it("uses the level 9 computer.* shapes exactly", async () => {
    setDevScenario("default");
    const host = createDevHost();
    const computers = await host.request("computer.computers", []);
    assert.ok(Array.isArray(computers));
    for (const computer of computers)
      assert.deepEqual(Object.keys(computer).sort(), ["error", "id", "lastSeenMs", "name", "online"]);
    const snapshot = await host.request("computer.sessions", [{}]);
    assert.ok(snapshot !== null && typeof snapshot === "object");
    const record = /** @type {Record<string, unknown>} */ (snapshot);
    assert.deepEqual(Object.keys(record).sort(), ["computers", "generatedMs"]);
    const groups = /** @type {Array<Record<string, unknown>>} */ (record["computers"]);
    assert.ok(groups.length > 0);
    for (const group of groups) {
      assert.deepEqual(Object.keys(group).sort(), ["error", "id", "lastSeenMs", "limits", "name", "online", "requests", "sessions"]);
      assert.ok(Array.isArray(group["limits"]));
      for (const limit of /** @type {Array<Record<string, unknown>>} */ (group["limits"])) {
        assert.ok(typeof limit["agent"] === "string");
        assert.equal(typeof limit["updatedMs"], "number");
        for (const windowName of ["fiveHour", "sevenDay"]) {
          const window = /** @type {Record<string, unknown>} */ (limit[windowName]);
          assert.equal(typeof window["usedPercent"], "number");
          assert.equal(typeof window["resetsAt"], "number");
        }
      }
      for (const session of /** @type {Array<Record<string, unknown>>} */ (group["sessions"]))
        for (const field of [
          "key",
          "computer",
          "live",
          "pid",
          "folder",
          "project",
          "projectName",
          "agent",
          "harness",
          "session",
          "device",
          "state",
          "title",
          "task",
          "turns",
          "outcome",
          "assistant",
          "model",
          "costUsd",
          "contextUsed",
          "contextSize",
          "activity",
          "activitySince",
          "lastActivity",
          "startedMs",
          "updatedMs",
          "endedMs",
          "ended",
          "approval",
        ])
          assert.ok(field in session, "session has " + field);
      for (const request of /** @type {Array<Record<string, unknown>>} */ (group["requests"]))
        for (const field of ["session", "computer", "id", "category", "name", "summary", "detail", "questions", "choices", "openedMs"])
          assert.ok(field in request, "request has " + field);
    }
    const allSessions = groups.flatMap((group) => /** @type {Array<Record<string, unknown>>} */ (group["sessions"]));
    assert.ok(allSessions.some((session) => session["title"] === "" && session["project"] === "lightcode"));
    assert.ok(allSessions.filter((session) => session["ended"] === true).length >= 8);
    const studioGroup = groups.find((group) => group["id"] === "studio");
    const linuxGroup = groups.find((group) => group["id"] === "linux");
    /** @typedef {{ agent: string, fiveHour: { usedPercent: number }, sevenDay: { usedPercent: number } }} FixtureLimit */
    const studioLimits = /** @type {Array<FixtureLimit>} */ (studioGroup?.["limits"]);
    const linuxLimits = /** @type {Array<FixtureLimit>} */ (linuxGroup?.["limits"]);
    assert.equal(studioLimits.find((entry) => entry.agent === "claude")?.fiveHour.usedPercent, 44);
    assert.equal(studioLimits.find((entry) => entry.agent === "claude")?.sevenDay.usedPercent, 24);
    assert.equal(studioLimits.find((entry) => entry.agent === "codex")?.fiveHour.usedPercent, -1);
    assert.equal(linuxLimits.find((entry) => entry.agent === "opencode")?.fiveHour.usedPercent, 85);
    const window = await host.request("computer.transcript", [{ computer: "studio", target: "unix", limit: 80 }]);
    const transcript = /** @type {Record<string, unknown>} */ (window);
    assert.deepEqual(Object.keys(transcript).sort(), ["hasMore", "lastRowId", "revision", "rows", "seq"]);
    assert.ok(Array.isArray(transcript["rows"]));
  });

  it("relays the events the app listens to", () => {
    const host = createDevHost();
    /** @type {string[]} */
    const heard = [];
    const stop = host.on("app.paused", (value) => heard.push("paused:" + String(value)));
    host.emit("app.paused", 1);
    stop();
    host.emit("app.paused", 2);
    assert.deepEqual(heard, ["paused:1"]);
  });

  it("records send and answer calls and changes its fixture state", async () => {
    setDevScenario("default");
    const host = createDevHost();
    const sent = await host.request("computer.send", [{ computer: "studio", target: "unix", text: "Please rerun the suite." }]);
    assert.deepEqual(sent, { delivered: true, queued: false, why: "" });
    const transcript = /** @type {{ rows: Array<Record<string, unknown>> }} */ (
      await host.request("computer.transcript", [{ computer: "studio", target: "unix", limit: 80 }])
    );
    assert.ok(transcript.rows.some((row) => row["kind"] === "message" && row["text"] === "Please rerun the suite."));

    await assert.rejects(
      () => host.request("computer.send", [{ computer: "studio", target: "unix", text: "   " }]),
      /computer\.send's text/,
    );

    const answered = await host.request("computer.answer", [
      { computer: "studio", target: "web", id: "req-perm-1", choice: "Allow once" },
    ]);
    assert.deepEqual(answered, { ok: true, why: "" });
    const snapshot = /** @type {{ computers: Array<{ id: string, sessions: Array<Record<string, unknown>>, requests: Array<Record<string, unknown>> }> }} */ (
      await host.request("computer.sessions", [{}])
    );
    const studio = snapshot.computers.find((entry) => entry.id === "studio");
    assert.ok(studio);
    assert.equal(studio.requests.some((entry) => entry["id"] === "req-perm-1"), false);
    assert.equal(studio.sessions.find((entry) => entry["key"] === "web")?.["state"], "working");
    const web = /** @type {{ rows: Array<Record<string, unknown>> }} */ (
      await host.request("computer.transcript", [{ computer: "studio", target: "web", limit: 80 }])
    );
    assert.ok(web.rows.some((row) => row["kind"] === "notice" && String(row["text"]).includes("Allowed: Allow once")));

    const refused = await host.request("computer.answer", [
      { computer: "studio", target: "web", id: "missing", choice: "Allow once" },
    ]);
    assert.equal(/** @type {Record<string, unknown>} */ (refused)["ok"], false);
    assert.match(String(/** @type {Record<string, unknown>} */ (refused)["why"]), /No open request/);
    const badChoice = await host.request("computer.answer", [
      { computer: "studio", target: "web", id: "req-plan-1", choice: "approve" },
    ]);
    assert.equal(/** @type {Record<string, unknown>} */ (badChoice)["ok"], false);
    await assert.rejects(
      () => host.request("computer.answer", [{ computer: "studio", target: "web", request: "req-perm-1", choice: "Allow once" }]),
      /computer\.answer's id/,
    );
    await assert.rejects(
      () => host.request("computer.answer", [
        { computer: "studio", target: "web", id: "req-plan-1", answers: "[]" },
      ]),
      /computer\.answer's answers is an array/,
    );
    const questionAnswered = await host.request("computer.answer", [
      {
        computer: "linux",
        target: "cam",
        id: "req-question-1",
        answers: [{ question: "Which camera sensor is on this Redmi?", labels: ["Sony IMX582"], text: "" }],
      },
    ]);
    assert.deepEqual(questionAnswered, { ok: true, why: "" });

    assert.ok(host.calls.some((call) => call.method === "computer.send"));
    assert.ok(host.calls.some((call) => call.method === "computer.answer"));

    const approved = await host.request("computer.approval", [{ computer: "studio", target: "unix", mode: "full" }]);
    assert.deepEqual(approved, { ok: true, why: "" });
    const afterApproval = /** @type {{ computers: Array<{ id: string, sessions: Array<Record<string, unknown>> }> }} */ (
      await host.request("computer.sessions", [{}])
    );
    assert.equal(
      afterApproval.computers.find((entry) => entry.id === "studio")?.sessions.find((entry) => entry["key"] === "unix")?.["approval"],
      "full",
    );
    const older = await host.request("computer.approval", [{ computer: "linux", target: "rev", mode: "auto" }]);
    assert.equal(/** @type {Record<string, unknown>} */ (older)["ok"], false);
    assert.match(String(/** @type {Record<string, unknown>} */ (older)["why"]), /Restart this session/);
    await assert.rejects(
      () => host.request("computer.approval", [{ computer: "studio", target: "unix", mode: "always" }]),
      /computer\.approval's mode/,
    );
    await assert.rejects(
      () => host.request("computer.approval", [{ computer: "studio", target: "unix" }]),
      /computer\.approval's mode/,
    );
    const missingApproval = await host.request("computer.approval", [{ computer: "studio", target: "missing", mode: "plan" }]);
    assert.equal(/** @type {Record<string, unknown>} */ (missingApproval)["ok"], false);
    assert.ok(host.calls.some((call) => call.method === "computer.approval"));
  });

  it("refuses a send when the computer is out of reach or the session ended", async () => {
    setDevScenario("outofreach");
    let host = createDevHost();
    await assert.rejects(
      () => host.request("computer.send", [{ computer: "linux", target: "cli", text: "Hello" }]),
      /alanleal-730QDA is out of reach/,
    );
    await assert.rejects(
      () => host.request("computer.send", [{ computer: "missing", target: "cli", text: "Hello" }]),
      /no paired computer missing/,
    );
    setDevScenario("ended");
    host = createDevHost();
    const ended = await host.request("computer.send", [{ computer: "linux", target: "ssh", text: "Hello" }]);
    assert.equal(/** @type {Record<string, unknown>} */ (ended)["delivered"], false);
    assert.match(String(/** @type {Record<string, unknown>} */ (ended)["why"]), /ended/);
  });
});

describe("starting sessions, saved folders and the dev stand-in's start", () => {
  it("names folders, keeps saved folders per computer and lists saved before recent", () => {
    assert.equal(folderName("/home/me/projects/lightcode/"), "lightcode");
    assert.equal(folderName("/"), "/");
    const parsed = parseSavedFolders({ studio: ["/home/me/a", "/home/me/a", 5], linux: [] });
    assert.deepEqual(parsed, { studio: ["/home/me/a"] });
    let saved = addSavedFolder({}, "studio", "/home/me/a");
    saved = addSavedFolder(saved, "studio", "/home/me/a");
    saved = addSavedFolder(saved, "studio", "/home/me/b");
    assert.deepEqual(saved, { studio: ["/home/me/a", "/home/me/b"] });
    assert.deepEqual(removeSavedFolder(saved, "studio", "/home/me/a"), { studio: ["/home/me/b"] });
    assert.deepEqual(removeSavedFolder({ studio: ["/x"] }, "studio", "/x"), {});
    const sessions = [
      session("older", "studio", { folder: "/home/me/shared", updatedMs: at(30 * MIN) }),
      session("newer", "studio", { folder: "/home/me/fresh", updatedMs: at(MIN) }),
      session("other", "linux", { folder: "/home/me/other", updatedMs: at(0) }),
      session("shared2", "studio", { folder: "/home/me/shared", updatedMs: at(2 * MIN) }),
      session("nofolder", "studio", { folder: "" }),
    ];
    assert.deepEqual(recentFolders(sessions, "studio"), ["/home/me/fresh", "/home/me/shared"]);
    const choices = folderChoices({ studio: ["/home/me/shared"] }, sessions, "studio");
    assert.deepEqual(choices.saved, [{ path: "/home/me/shared", name: "shared" }]);
    assert.deepEqual(choices.recent, [{ path: "/home/me/fresh", name: "fresh" }]);
  });

  it("builds start bodies, reads their answers and matches the started session", () => {
    assert.deepEqual(START_AGENTS, ["claude", "codex", "opencode", "light-agent"]);
    assert.equal(startAgentName("light-agent"), "light agent");
    assert.deepEqual(startBody({ computer: "c1", folder: "/home/me/app", prompt: "Hi", agent: "codex" }), {
      computer: "c1",
      folder: "/home/me/app",
      prompt: "Hi",
      agent: "codex",
    });
    assert.deepEqual(startBody({ computer: "c1", assistant: true, prompt: "Hello" }), {
      computer: "c1",
      assistant: true,
      prompt: "Hello",
    });
    assert.deepEqual(startBody({ computer: "c1", folder: "/home/me/app", resume: "s1", agent: "" }), {
      computer: "c1",
      folder: "/home/me/app",
      resume: "s1",
    });
    assert.deepEqual(parseStartAnswer({ ok: true, started: true, pid: 42, why: "" }), { started: true, pid: 42, why: "" });
    assert.deepEqual(parseStartAnswer(null), { started: false, pid: 0, why: "" });

    const liveAssistant = session("assistant", "studio", { assistant: true, title: "Assistant" });
    const liveNew = session("claude-s2", "studio", { folder: "/home/me/app", agent: "Claude Code" });
    const endedOld = session("old", "studio", { folder: "/home/me/app", ended: true, state: "ended" });
    const all = [endedOld, liveAssistant, liveNew];
    assert.equal(matchStartedSession(all, "studio", { assistant: true }), liveAssistant);
    assert.equal(matchStartedSession(all, "studio", { folder: "/home/me/app", agent: "claude", existing: ["old"] }), liveNew);
    assert.equal(matchStartedSession(all, "studio", { folder: "/home/me/app", agent: "claude", existing: ["old", "claude-s2"] }), null);
    assert.equal(matchStartedSession(all, "studio", { folder: "/home/me/app", resume: "s0", key: "old" }), null);
    assert.equal(
      matchStartedSession([session("old", "studio", { folder: "/home/me/app", ended: true })], "studio", { resume: "s0", key: "old" }),
      null,
    );
    const resumed = session("old", "studio", { folder: "/home/me/app", session: "s0" });
    assert.equal(matchStartedSession([resumed], "studio", { resume: "s0", key: "old" }), resumed);
  });

  it("starts the assistant, a new session and an ended session in the dev stand-in", async () => {
    const wait = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
    setDevScenario("default");
    const host = createDevHost();
    const assistant = await host.request("computer.start", [{ computer: "studio", assistant: true, prompt: "Hello" }]);
    assert.equal(/** @type {Record<string, unknown>} */ (assistant)["started"], true);
    const assistantPid = /** @type {number} */ (/** @type {Record<string, unknown>} */ (assistant)["pid"]);
    assert.ok(assistantPid > 0);
    const snapshot = /** @type {Record<string, unknown>} */ (await host.request("computer.sessions", [{}]));
    const studio = /** @type {Array<Record<string, unknown>>} */ (snapshot["computers"]).find((entry) => entry["id"] === "studio");
    const assistantRow = /** @type {Array<Record<string, unknown>>} */ (studio?.["sessions"]).find((entry) => entry["pid"] === assistantPid);
    assert.equal(assistantRow?.["key"], "assistant");
    assert.equal(assistantRow?.["session"], "");
    await wait(400);
    const assistantTranscript = /** @type {{ rows: Array<Record<string, unknown>> }} */ (
      await host.request("computer.transcript", [{ computer: "studio", target: "assistant" }])
    );
    assert.equal(assistantTranscript.rows[0]?.["text"], "Hello");

    const started = await host.request("computer.start", [
      { computer: "studio", folder: "/home/me/newapp", agent: "codex", prompt: "Build it" },
    ]);
    assert.equal(/** @type {Record<string, unknown>} */ (started)["started"], true);
    const startedPid = /** @type {number} */ (/** @type {Record<string, unknown>} */ (started)["pid"]);
    assert.ok(startedPid > 0);
    const earlySnapshot = /** @type {Record<string, unknown>} */ (
      await host.request("computer.sessions", [{ computer: "studio" }])
    );
    const earlyStudio = /** @type {Array<Record<string, unknown>>} */ (earlySnapshot["computers"])[0];
    const earlyRow = /** @type {Array<Record<string, unknown>>} */ (earlyStudio?.["sessions"]).find(
      (entry) => entry["pid"] === startedPid,
    );
    assert.equal(earlyRow?.["key"], "claude-");
    assert.equal(earlyRow?.["session"], "");
    await wait(170);
    const idSnapshot = /** @type {Record<string, unknown>} */ (
      await host.request("computer.sessions", [{ computer: "studio" }])
    );
    const idStudio = /** @type {Array<Record<string, unknown>>} */ (idSnapshot["computers"])[0];
    const idRow = /** @type {Array<Record<string, unknown>>} */ (idStudio?.["sessions"]).find(
      (entry) => entry["pid"] === startedPid,
    );
    assert.match(String(idRow?.["key"]), /^claude-.+/);
    assert.match(String(idRow?.["session"]), /.+/);
    await wait(200);
    const after = /** @type {{ rows: Array<Record<string, unknown>> }} */ (
      await host.request("computer.transcript", [{ computer: "studio", target: String(startedPid) }])
    );
    assert.equal(after.rows[0]?.["text"], "Build it");

    const resumed = await host.request("computer.start", [
      { computer: "linux", folder: "/home/alan/dotfiles", agent: "light-agent", resume: "ssh-session", prompt: "Again" },
    ]);
    assert.equal(/** @type {Record<string, unknown>} */ (resumed)["started"], true);
    await wait(400);
    const linuxSnapshot = /** @type {Record<string, unknown>} */ (
      await host.request("computer.sessions", [{ computer: "linux" }])
    );
    const linux = /** @type {Array<Record<string, unknown>>} */ (linuxSnapshot["computers"])[0];
    const ssh = /** @type {Array<Record<string, unknown>>} */ (linux?.["sessions"]).find((entry) => entry["key"] === "ssh");
    assert.equal(ssh?.["ended"], false);
    assert.equal(ssh?.["live"], true);

    await assert.rejects(host.request("computer.start", [{ computer: "studio", folder: "relative" }]), /absolute path/);
    await assert.rejects(host.request("computer.start", [{ computer: "studio", folder: "/home/me/a", agent: "bogus" }]), /agent is/);
    await assert.rejects(host.request("computer.start", [{ computer: "missing", assistant: true }]), /no paired computer/);
  });

  it("reproduces a start without a first message until the message is sent, and two starts in one folder keep their pids", async () => {
    const wait = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
    setDevScenario("default");
    const host = createDevHost();
    const first = /** @type {Record<string, unknown>} */ (
      await host.request("computer.start", [{ computer: "studio", folder: "/home/me/app", agent: "claude" }])
    );
    const second = /** @type {Record<string, unknown>} */ (
      await host.request("computer.start", [{ computer: "studio", folder: "/home/me/app", agent: "claude", prompt: "Second" }])
    );
    assert.ok(Number(first["pid"]) > 0 && Number(second["pid"]) > 0 && first["pid"] !== second["pid"]);
    const snapshot = /** @type {Record<string, unknown>} */ (await host.request("computer.sessions", [{ computer: "studio" }]));
    const studio = /** @type {Array<Record<string, unknown>>} */ (snapshot["computers"])[0];
    const rows = /** @type {Array<Record<string, unknown>>} */ (studio?.["sessions"]);
    const firstRow = rows.find((entry) => entry["pid"] === first["pid"]);
    assert.equal(firstRow?.["key"], "claude-");
    assert.equal(firstRow?.["session"], "");
    await wait(400);
    const afterSecond = /** @type {{ rows: Array<Record<string, unknown>> }} */ (
      await host.request("computer.transcript", [{ computer: "studio", target: String(second["pid"]) }])
    );
    assert.equal(afterSecond.rows[0]?.["text"], "Second");
    const firstStill = /** @type {Record<string, unknown>} */ (await host.request("computer.sessions", [{ computer: "studio" }]));
    const firstStudio = /** @type {Array<Record<string, unknown>>} */ (firstStill["computers"])[0];
    const firstLater = /** @type {Array<Record<string, unknown>>} */ (firstStudio?.["sessions"]).find((entry) => entry["pid"] === first["pid"]);
    assert.equal(firstLater?.["key"], "claude-");
    assert.equal(firstLater?.["session"], "");

    const sent = await host.request("computer.send", [{ computer: "studio", target: String(first["pid"]), text: "Start now" }]);
    assert.equal(/** @type {Record<string, unknown>} */ (sent)["delivered"], true);
    await wait(180);
    const changed = /** @type {Record<string, unknown>} */ (await host.request("computer.sessions", [{ computer: "studio" }]));
    const changedStudio = /** @type {Array<Record<string, unknown>>} */ (changed["computers"])[0];
    const changedRow = /** @type {Array<Record<string, unknown>>} */ (changedStudio?.["sessions"]).find((entry) => entry["pid"] === first["pid"]);
    assert.match(String(changedRow?.["key"]), /^claude-.+/);
    await wait(180);
    const firstTranscript = /** @type {{ rows: Array<Record<string, unknown>> }} */ (
      await host.request("computer.transcript", [{ computer: "studio", target: String(first["pid"]) }])
    );
    assert.equal(firstTranscript.rows[0]?.["text"], "Start now");
  });
});
