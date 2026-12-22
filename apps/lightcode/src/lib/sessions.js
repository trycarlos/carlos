/**
 * @file The Lightcode app's pure pieces: parsing what the host answers, the labels a session, a
 * computer and a request show, grouping and sorting the list, reading a question or a plan, and
 * the route and selection helpers the views and tests share.
 */

/**
 * @typedef {{ usedPercent: number, resetsAt: number }} LimitWindow
 * @typedef {{ agent: string, fiveHour: LimitWindow, sevenDay: LimitWindow, updatedMs: number }} AgentLimit
 * @typedef {{ text: string, tone: "" | "warning" | "danger" }} LimitPart
 * @typedef {{ id: string, name: string, online: boolean, lastSeenMs: number, error: string, limits: AgentLimit[] }} Computer
 * @typedef {{ key: string, computer: string, live: boolean, pid: number, folder: string, project: string, projectName: string, agent: string, harness: string, session: string, device: string, state: string, title: string, task: string, turns: number, outcome: string, assistant: boolean, model: string, costUsd: number, contextUsed: number, contextSize: number, activity: string, activitySince: number, lastActivity: string, startedMs: number, updatedMs: number, endedMs: number, ended: boolean, approval: string }} SessionSummary
 * @typedef {{ session: string, computer: string, id: string, category: string, name: string, summary: string, detail: string, questions: string, choices: string[], openedMs: number }} OpenRequest
 * @typedef {{ id: string, kind: string, at: number, [key: string]: unknown }} TranscriptRow
 * @typedef {{ revision: number, seq: number, rows: TranscriptRow[], hasMore: boolean, lastRowId: string }} TranscriptWindow
 * @typedef {{ computer: string, id: string, category: string, name: string, summary: string, detail: string, questions: string, choices: string[], openedMs: number }} RequestInput
 * @typedef {{ optionLabel: string, optionDescription: string }} QuestionOption
 * @typedef {{ question: string, header: string, multi: boolean, options: QuestionOption[] }} Question
 * @typedef {{ oldStart: number, newStart: number, lines: string[] }} PatchHunk
 * @typedef {{ text: string, state: string }} Todo
 * @typedef {{ name: string, task: string, status: string, model: string, calls: number, durationMs: number, children: TranscriptRow[] }} SubagentInfo
 * @typedef {{ computer: string, key: string, pid: number, folder: string, agent: string, prompt: string, assistant: boolean, resume: string, baselineLastRowId: string, startedAt: number, appeared: boolean, resolvedId: boolean, timedOut: boolean, existing: string[] }} PendingStart
 */

/** @param {unknown} value @returns {string} */
export const stringOf = (value) => (typeof value === "string" ? value : "");

/** @param {unknown} value @returns {number} */
export const numberOf = (value) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/** @param {unknown} value @returns {Record<string, unknown> | null} */
export const recordOf = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : null);

/** @param {unknown} value @returns {unknown[]} */
export const listOf = (value) => (Array.isArray(value) ? value : []);

/** @param {unknown} value @param {number} [now] @returns {string} */
export const formatAge = (value, now = Date.now()) => {
  const at = numberOf(value);
  if (at <= 0) return "";
  const diff = Math.max(0, now - at);
  if (diff < 60000) return "just now";
  if (diff < 3600000) return Math.floor(diff / 60000) + " min";
  if (diff < 86400000) return Math.floor(diff / 3600000) + " h";
  return Math.floor(diff / 86400000) + " d";
};

/** @param {unknown} value @param {number} [now] @returns {string} */
export const formatAgo = (value, now = Date.now()) => {
  const age = formatAge(value, now);
  if (age.length === 0) return "";
  return age === "just now" ? age : age + " ago";
};

/** @param {number} value @returns {string} */
export const formatClock = (value) => {
  if (!Number.isFinite(value) || value <= 0) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
};

/** @param {number} value @param {number} [now] @returns {string} */
export const formatSync = (value, now = Date.now()) => {
  if (!Number.isFinite(value) || value <= 0) return "synced now";
  if (now - value < 60000) return "synced now";
  return "synced " + formatClock(value);
};

/** @param {unknown} value @returns {string} */
export const formatCost = (value) => {
  const cost = numberOf(value);
  if (cost <= 0) return "$0.00";
  return "$" + cost.toFixed(2);
};

/** @param {unknown} ms @returns {string} */
export const formatDuration = (ms) => {
  const value = Math.max(0, numberOf(ms));
  if (value < 1000) return Math.round(value) + " ms";
  if (value < 60000) return Math.round(value / 1000) + " s";
  const minutes = Math.floor(value / 60000);
  const seconds = Math.round((value % 60000) / 1000);
  return minutes + " m " + seconds + " s";
};

/** @param {SessionSummary} session @returns {number} */
export const contextPercent = (session) => {
  if (session.contextSize <= 0) return 0;
  const value = Math.round((session.contextUsed / session.contextSize) * 100);
  return Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
};

/** @param {unknown} value @returns {LimitWindow | null} */
const parseLimitWindow = (value) => {
  const record = recordOf(value);
  if (record === null) return null;
  const usedPercent = record["usedPercent"];
  const resetsAt = record["resetsAt"];
  if (typeof usedPercent !== "number" || !Number.isFinite(usedPercent)) return null;
  if (typeof resetsAt !== "number" || !Number.isFinite(resetsAt)) return null;
  return { usedPercent, resetsAt };
};

/** @param {unknown} value @returns {AgentLimit | null} */
export const parseLimit = (value) => {
  const record = recordOf(value);
  if (record === null) return null;
  const agent = stringOf(record["agent"]);
  if (agent.length === 0) return null;
  const fiveHour = parseLimitWindow(record["fiveHour"]);
  const sevenDay = parseLimitWindow(record["sevenDay"]);
  const updatedMs = record["updatedMs"];
  if (fiveHour === null || sevenDay === null || typeof updatedMs !== "number" || !Number.isFinite(updatedMs)) return null;
  return { agent, fiveHour, sevenDay, updatedMs };
};

/** @param {unknown} value @returns {AgentLimit[]} */
export const parseLimits = (value) => {
  /** @type {AgentLimit[]} */
  const limits = [];
  for (const entry of listOf(value)) {
    const limit = parseLimit(entry);
    if (limit !== null) limits.push(limit);
  }
  return limits;
};

/** @param {string} agent @returns {string} */
export const agentKey = (agent) => {
  const value = agent.trim().toLowerCase();
  if (value.length === 0) return "";
  if (value.startsWith("claude")) return "claude";
  if (value.startsWith("opencode")) return "opencode";
  if (value.startsWith("codex")) return "codex";
  if (value === "light" || value === "light-agent" || value.startsWith("light ")) return "light";
  return value;
};

/** @param {AgentLimit[]} limits @param {string} agent @returns {AgentLimit | null} */
export const limitForAgent = (limits, agent) => {
  const wanted = agentKey(agent);
  if (wanted.length === 0) return null;
  const entries = /** @type {AgentLimit[]} */ (listOf(limits));
  return entries.find((limit) => agentKey(limit.agent) === wanted) ?? null;
};

/** @param {number} usedPercent @returns {"" | "warning" | "danger"} */
export const limitTone = (usedPercent) => {
  if (usedPercent >= 100) return "danger";
  if (usedPercent >= 80) return "warning";
  return "";
};

/** @param {number} seconds @returns {string} */
export const formatLimitTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
  }
};

/**
 * The known windows of one agent's limit as display parts; unknown windows are left out, and so is
 * a window whose reset time has passed (its usage since is not known until the agent reports again).
 * @param {AgentLimit} limit
 * @param {{ resets?: boolean, now?: number }} [options]
 * @returns {LimitPart[]}
 */
export const limitParts = (limit, options = {}) => {
  const resets = options.resets !== false;
  const now = options.now ?? Date.now();
  /** @param {LimitWindow} window */
  const current = (window) => Number.isFinite(window.usedPercent) && window.usedPercent >= 0 && !(window.resetsAt > 0 && window.resetsAt * 1000 <= now);
  /** @type {LimitPart[]} */
  const parts = [];
  const five = limit.fiveHour.usedPercent;
  if (current(limit.fiveHour)) {
    parts.push({ text: "5h " + String(Math.round(five)) + "%", tone: limitTone(five) });
    if (resets) {
      const time = formatLimitTime(limit.fiveHour.resetsAt);
      if (time.length > 0) parts.push({ text: "resets " + time, tone: "" });
    }
  }
  const week = limit.sevenDay.usedPercent;
  if (current(limit.sevenDay))
    parts.push({ text: "week " + String(Math.round(week)) + "%", tone: limitTone(week) });
  return parts;
};

/**
 * Each agent on a computer that has at least one known window, with its compact parts.
 * @param {AgentLimit[]} limits
 * @param {number} [now]
 * @returns {Array<{ agent: string, parts: LimitPart[] }>}
 */
export const computerLimits = (limits, now = Date.now()) => {
  /** @type {Array<{ agent: string, parts: LimitPart[] }>} */
  const entries = [];
  for (const limit of /** @type {AgentLimit[]} */ (listOf(limits))) {
    const parts = limitParts(limit, { resets: false, now });
    if (parts.length === 0) continue;
    entries.push({ agent: agentName(limit.agent), parts });
  }
  return entries;
};

/** The approval modes a session may be set to, and what the control calls each one. */
export const APPROVAL_MODES = Object.freeze(["ask", "auto", "plan", "full"]);
export const APPROVAL_LABELS = Object.freeze({
  ask: "Ask first",
  auto: "Edits allowed",
  plan: "Plan",
  full: "Allow all",
});

/** @param {string} mode @returns {string} */
export const approvalLabel = (mode) => APPROVAL_LABELS[/** @type {"ask" | "auto" | "plan" | "full"} */ (mode)] ?? "";

/** @returns {Array<{ value: string, label: string }>} */
export const approvalOptions = () => APPROVAL_MODES.map((value) => ({ value, label: APPROVAL_LABELS[/** @type {"ask" | "auto" | "plan" | "full"} */ (value)] }));

/** @param {unknown} value @returns {Computer | null} */
export const parseComputer = (value) => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = stringOf(record["id"]);
  if (id.length === 0) return null;
  const name = stringOf(record["name"]) || id;
  return {
    id,
    name,
    online: record["online"] !== false,
    lastSeenMs: numberOf(record["lastSeenMs"]),
    error: stringOf(record["error"]),
    limits: [],
  };
};

/** @param {unknown} value @returns {SessionSummary | null} */
export const parseSession = (value) => {
  const record = recordOf(value);
  if (record === null) return null;
  const key = stringOf(record["key"]);
  if (key.length === 0) return null;
  const state = stringOf(record["state"]);
  const ended = record["ended"] === true || state === "ended";
  return {
    key,
    computer: stringOf(record["computer"]),
    live: record["live"] === true,
    pid: numberOf(record["pid"]),
    folder: stringOf(record["folder"]),
    project: stringOf(record["project"]),
    projectName: stringOf(record["projectName"]),
    agent: stringOf(record["agent"]),
    harness: stringOf(record["harness"]),
    session: stringOf(record["session"]),
    device: stringOf(record["device"]),
    state,
    title: stringOf(record["title"]),
    task: stringOf(record["task"]),
    turns: numberOf(record["turns"]),
    outcome: stringOf(record["outcome"]),
    assistant: record["assistant"] === true,
    model: stringOf(record["model"]),
    costUsd: numberOf(record["costUsd"]),
    contextUsed: numberOf(record["contextUsed"]),
    contextSize: numberOf(record["contextSize"]),
    activity: stringOf(record["activity"]),
    activitySince: numberOf(record["activitySince"]),
    lastActivity: stringOf(record["lastActivity"]),
    startedMs: numberOf(record["startedMs"]),
    updatedMs: numberOf(record["updatedMs"]),
    endedMs: numberOf(record["endedMs"]),
    ended,
    approval: APPROVAL_MODES.includes(stringOf(record["approval"])) ? stringOf(record["approval"]) : "",
  };
};

/** @param {unknown} value @param {string} [computer] @returns {OpenRequest | null} */
export const parseRequest = (value, computer = "") => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = stringOf(record["id"]);
  if (id.length === 0) return null;
  const rawChoices = listOf(record["choices"]);
  const choices = rawChoices.map((choice) => stringOf(choice)).filter((choice) => choice.length > 0);
  return {
    session: stringOf(record["session"]),
    computer: stringOf(record["computer"]) || computer,
    id,
    category: stringOf(record["category"]),
    name: stringOf(record["name"]),
    summary: stringOf(record["summary"]),
    detail: stringOf(record["detail"]),
    questions: stringOf(record["questions"]) || "[]",
    choices,
    openedMs: numberOf(record["openedMs"]),
  };
};

/** @param {unknown} text @returns {Question[]} */
export const parseQuestions = (text) => {
  const raw = typeof text === "string" ? text.trim() : "";
  if (raw.length === 0 || raw === "[]") return [];
  /** @type {unknown} */
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  const questions = [];
  for (const item of listOf(parsed)) {
    const record = recordOf(item);
    if (record === null) continue;
    const question = stringOf(record["question"]);
    if (question.length === 0) continue;
    const options = [];
    for (const option of listOf(record["options"])) {
      if (typeof option === "string") {
        if (option.length > 0) options.push({ optionLabel: option, optionDescription: "" });
        continue;
      }
      const entry = recordOf(option);
      if (entry === null) continue;
      const label = stringOf(entry["label"]);
      if (label.length === 0) continue;
      options.push({ optionLabel: label, optionDescription: stringOf(entry["description"]) || stringOf(entry["detail"]) });
    }
    questions.push({
      question,
      header: stringOf(record["header"]),
      multi: record["multi"] === true,
      options,
    });
  }
  return questions;
};

/** @param {string} detail @returns {string[]} */
export const parsePlanSteps = (detail) => {
  const lines = detail.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
  return lines.map((line) => line.replace(/^(?:\d+[.)]|[-*])\s+/, "").trim()).filter((line) => line.length > 0);
};

/** @param {string} raw @returns {string} */
export const choiceLabel = (raw) => {
  const value = raw.trim();
  const key = value.toLowerCase();
  if (key.includes("always") || key.includes("session") || key.includes("forever")) return "Allow always";
  if (key.includes("once") || key.includes("allow")) return "Allow once";
  if (key.includes("deny") || key.includes("reject") || key.includes("block") || key === "no") return "Deny";
  return value;
};

/** @param {OpenRequest} request @returns {Array<{ value: string, label: string }>} */
export const permissionChoices = (request) => {
  const raw = request.choices.length > 0 ? request.choices : ["Allow once", "Allow always", "Deny"];
  return raw.map((value) => ({ value, label: choiceLabel(value) }));
};

/** @param {boolean} multi @param {string[]} current @param {string} value @returns {string[]} */
export const pickLabels = (multi, current, value) => {
  if (!multi) return [value];
  return current.includes(value) ? current.filter((label) => label !== value) : [...current, value];
};

/**
 * Whether every question has a picked label or typed text of its own.
 * @param {Question[]} questions
 * @param {string[][]} labels
 * @param {string[]} texts
 * @returns {boolean}
 */
export const questionsReady = (questions, labels, texts) =>
  questions.length > 0 &&
  questions.every((_, index) => (labels[index]?.length ?? 0) > 0 || (texts[index] ?? "").trim().length > 0);

/**
 * The body the app sends to `computer.answer` for one panel action: the session target, the
 * request id and the host API's fields (`state`, `choice`, `answers`, `message`).
 * @param {OpenRequest} request
 * @param {{ state?: string, choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }} action
 * @returns {{ target: string, id: string, state?: string, choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }}
 */
export const answerBody = (request, action) => {
  /** @type {{ target: string, id: string, state?: string, choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }} */
  const body = { target: request.session, id: request.id };
  if (action.state !== undefined) body.state = action.state;
  if (action.choice !== undefined) body.choice = action.choice;
  if (action.answers !== undefined) body.answers = action.answers;
  if (action.message !== undefined) body.message = action.message;
  return body;
};

/** @param {unknown} value @returns {{ delivered: boolean, queued: boolean, why: string }} */
export const parseSendAnswer = (value) => {
  const record = recordOf(value);
  if (record === null) return { delivered: false, queued: false, why: "" };
  return {
    delivered: record["delivered"] === true,
    queued: record["queued"] === true,
    why: stringOf(record["why"]),
  };
};

/** @param {unknown} value @returns {{ ok: boolean, why: string }} */
export const parseAnswer = (value) => {
  const record = recordOf(value);
  if (record === null) return { ok: false, why: "" };
  return {
    ok: record["ok"] === true,
    why: stringOf(record["why"]),
  };
};

/** @param {string} agent @returns {string} */
export const agentName = (agent) => {
  const value = agent.trim();
  if (value.length === 0) return "Agent";
  const key = value.toLowerCase();
  if (key === "claude code" || key === "claude") return "Claude";
  if (key === "opencode") return "opencode";
  if (key === "codex") return "Codex";
  if (key === "light-agent") return "light agent";
  return value;
};

/** @param {SessionSummary} session @returns {string} */
export const sessionTitle = (session) => {
  const title = session.title.trim() || session.task.trim();
  if (title.length > 0) return title;
  return projectOf(session) || "Untitled";
};

/** @param {SessionSummary} session @returns {string} */
export const projectOf = (session) => {
  const named = session.projectName.trim() || session.project.trim();
  if (named.length > 0) return named;
  const folder = session.folder.trim();
  if (folder.length === 0) return "";
  const parts = folder.split("/").filter((part) => part.length > 0);
  return parts.length > 0 ? parts[parts.length - 1] : folder;
};

/** @param {SessionSummary} session @returns {string} */
export const agentLine = (session) => {
  const agent = agentName(session.agent);
  const model = session.model.trim();
  return model.length > 0 ? agent + " · " + model : agent;
};

/** @param {SessionSummary} session @returns {boolean} */
export const isEnded = (session) => session.ended === true || session.state === "ended";

/** @param {SessionSummary} session @param {OpenRequest | null} [request] @returns {boolean} */
export const isWaiting = (session, request = null) => !isEnded(session) && (request !== null || session.state === "waiting");

/** How often the list refreshes and how often the open transcript polls, by the session's state. */
export const LIST_POLL_MS = 15000;
export const START_POLL_MS = 1000;
export const START_TIMEOUT_MS = 30000;
export const LIVE_TRANSCRIPT_POLL_MS = 2500;
export const IDLE_TRANSCRIPT_POLL_MS = 10000;

/**
 * The gap before the open session's transcript is polled again: 2.5 s while the session works or
 * waits, 10 s while idle, and none once it has ended.
 * @param {SessionSummary | null} session
 * @param {OpenRequest | null} [request]
 * @returns {number | null}
 */
export const transcriptPollMs = (session, request = null) => {
  if (session === null) return IDLE_TRANSCRIPT_POLL_MS;
  if (isEnded(session)) return null;
  const state = session.state.trim().toLowerCase();
  const working = state === "working" || state === "running";
  return working || isWaiting(session, request) ? LIVE_TRANSCRIPT_POLL_MS : IDLE_TRANSCRIPT_POLL_MS;
};

/** @param {SessionSummary} session @param {OpenRequest | null} [request] @returns {"waiting" | "working" | "idle" | "ended" | "error"} */
export const stateKey = (session, request = null) => {
  if (isEnded(session)) return "ended";
  if (isWaiting(session, request)) return "waiting";
  const state = session.state.toLowerCase();
  if (state === "working" || state === "running" || state === "active") return "working";
  if (state === "error" || state === "failed") return "error";
  return "idle";
};

/** @param {SessionSummary} session @param {OpenRequest | null} [request] @returns {string} */
export const rowStateLabel = (session, request = null) => {
  const key = stateKey(session, request);
  if (key === "ended") return "Ended";
  if (key === "waiting") return "Waiting for you";
  if (key === "working") return "Working";
  if (key === "error") return "Failed";
  return "Idle";
};

/** @param {SessionSummary} session @param {OpenRequest | null} [request] @param {boolean} [offline] @returns {string} */
export const headerStateLabel = (session, request = null, offline = false) => {
  if (offline && !isEnded(session)) return "Out of reach";
  const key = stateKey(session, request);
  if (key === "ended") return "Ended";
  if (key === "waiting") return "Waiting for you";
  if (key === "working") return "Working on a turn";
  if (key === "error") return "Failed";
  return "Idle";
};

/** @param {SessionSummary} session @param {OpenRequest | null} [request] @returns {string} */
export const activityOf = (session, request = null) => {
  if (request !== null && !isEnded(session)) {
    const summary = (request.summary.trim() || request.name.trim());
    if (request.category === "permission") {
      if (summary.length === 0) return "Wants to run a command";
      return /^wants to/i.test(summary) ? summary : "Wants to run " + summary;
    }
    if (summary.length === 0) return request.category === "plan" ? "Wants you to approve a plan" : "Asks a question";
    return /^asks:/i.test(summary) ? summary : "Asks: " + summary;
  }
  if (isEnded(session)) {
    const endedMs = session.endedMs;
    return endedMs > 0 ? "Finished · " + formatClock(endedMs) : "Ended";
  }
  const key = stateKey(session, null);
  const activity = session.activity.trim();
  if (key === "working") {
    if (activity.length > 0) return activity;
    if (session.lastActivity.trim().length > 0) return "Last: " + session.lastActivity.trim();
    return "Working";
  }
  if (session.lastActivity.trim().length > 0) return "Last: " + session.lastActivity.trim();
  return "Idle";
};

/** @param {OpenRequest} request @returns {string} */
export const requestLabel = (request) => {
  const category = request.category.trim();
  if (category === "permission") return "permission request";
  if (category === "question") return "question";
  if (category === "plan") return "plan";
  if (category === "access") return "access request";
  return category.length > 0 ? category + " request" : "request";
};

/** @param {SessionSummary} session @param {OpenRequest[]} requests @returns {OpenRequest | null} */
export const requestFor = (session, requests) =>
  requests.find((request) => request.session === session.key && (request.computer.length === 0 || request.computer === session.computer)) ?? null;

/**
 * Parse a `computer.transcript` answer into a normalized window, or null when it is not one.
 * @param {unknown} value @returns {TranscriptWindow | null}
 */
export const parseTranscriptWindow = (value) => {
  const record = recordOf(value);
  if (record === null) return null;
  const rows = [];
  for (const item of listOf(record["rows"])) {
    const parsed = parseRow(item);
    if (parsed !== null) rows.push(parsed);
  }
  return {
    revision: numberOf(record["revision"]),
    seq: numberOf(record["seq"]),
    rows,
    hasMore: record["hasMore"] === true,
    lastRowId: stringOf(record["lastRowId"]) || (rows.length > 0 ? rows[rows.length - 1].id : ""),
  };
};

/** @param {unknown} value @returns {TranscriptRow | null} */
export const parseRow = (value) => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = stringOf(record["id"]);
  if (id.length === 0) return null;
  const rawKind = stringOf(record["kind"]);
  const kind = rawKind.length > 0 ? rawKind : stringOf(record["role"]).length > 0 ? "message" : "";
  if (!["message", "tool", "notice", "plan", "subagent", "request"].includes(kind)) return null;
  return {
    ...record,
    id,
    kind,
    at: numberOf(record["at"]),
  };
};

/** @param {unknown} value @returns {PatchHunk[]} */
export const parsePatch = (value) => {
  const raw = Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
  const hunks = [];
  for (const item of raw) {
    const record = recordOf(item);
    if (record === null) continue;
    const lines = [];
    for (const line of listOf(record["lines"]))
      if (typeof line === "string") lines.push(line);
      else {
        const entry = recordOf(line);
        if (entry !== null) lines.push(stringOf(entry["text"]) || stringOf(entry["value"]));
      }
    if (lines.length === 0) continue;
    hunks.push({
      oldStart: numberOf(record["oldStart"]),
      newStart: numberOf(record["newStart"]),
      lines,
    });
  }
  return hunks;
};

/** @param {unknown} value @returns {Todo[]} */
export const parseTodos = (value) => {
  const todos = [];
  for (const item of listOf(value)) {
    if (typeof item === "string") {
      if (item.trim().length > 0) todos.push({ text: item.trim(), state: "todo" });
      continue;
    }
    const record = recordOf(item);
    if (record === null) continue;
    const text = stringOf(record["text"]) || stringOf(record["content"]) || stringOf(record["title"]);
    if (text.trim().length === 0) continue;
    const rawState = stringOf(record["state"]) || stringOf(record["status"]);
    const done = record["done"] === true || record["completed"] === true || rawState === "done" || rawState === "completed";
    const now = rawState === "now" || rawState === "active" || rawState === "in_progress" || rawState === "doing";
    todos.push({ text: text.trim(), state: done ? "done" : now ? "now" : "todo" });
  }
  return todos;
};

/** @param {TranscriptRow} row @returns {SubagentInfo} */
export const subagentOf = (row) => {
  const nested = recordOf(row["subagent"]);
  const raw = nested ?? row;
  const agent = stringOf(raw["agent"]) || stringOf(raw["agentType"]);
  const toolName = stringOf(raw["name"]) || stringOf(row["name"]);
  const name = agent || toolName || "Subagent";
  const task = stringOf(raw["summary"]) || stringOf(raw["task"]) || stringOf(raw["agentTask"]) || stringOf(row["summary"]);
  const status = stringOf(raw["status"]) || stringOf(row["status"]) || "done";
  const model = stringOf(raw["model"]);
  const calls = numberOf(raw["callCount"]) || numberOf(raw["calls"]) || numberOf(raw["toolCalls"]) || numberOf(raw["count"]);
  const durationMs = numberOf(raw["durationMs"]) || numberOf(raw["duration"]);
  const rawChildren = listOf(raw["children"] !== undefined ? raw["children"] : row["children"]);
  const children = [];
  for (const child of rawChildren) {
    const parsed = parseRow(child);
    if (parsed !== null) children.push(parsed);
  }
  return { name, task, status, model, calls, durationMs, children };
};

/** @param {TranscriptRow} row @returns {string} */
export const verbOf = (row) => {
  const name = stringOf(row["name"]).trim();
  const category = stringOf(row["category"]).trim().toLowerCase();
  if (["Search", "Run", "Edit", "Read", "Write", "Plan", "Bash", "Grep", "Glob", "Task", "Subagent"].includes(name)) return name;
  if (category === "search" || category === "grep" || category === "glob") return "Search";
  if (category === "run" || category === "execute" || category === "shell" || category === "command" || category === "bash") return "Run";
  if (category === "edit" || category === "write" || category === "patch") return "Edit";
  if (category === "read" || category === "open") return "Read";
  if (category === "plan" || category === "todo") return "Plan";
  if (category === "agent" || category === "subagent") return "Subagent";
  return name.length > 0 ? name : "Tool";
};

/** @param {TranscriptRow} row @returns {string} */
export const rowText = (row) => stringOf(row["text"]);

/** @param {TranscriptRow} row @returns {string} */
export const rowSummary = (row) => stringOf(row["summary"]) || stringOf(row["name"]);

/** @param {TranscriptRow} row @returns {"done" | "running" | "error"} */
export const toolStatus = (row) => {
  const status = stringOf(row["status"]).toLowerCase();
  if (status === "error" || status === "failed" || status === "failure") return "error";
  if (status === "running" || status === "working" || status === "active" || status === "pending" || status === "queued") return "running";
  return "done";
};

/** @param {TranscriptRow} row @returns {string} */
export const toolResultText = (row) => {
  const result = recordOf(row["result"]);
  if (result !== null) return stringOf(result["text"]);
  return stringOf(row["result"]);
};

/** @param {TranscriptRow} row @returns {{ isError: boolean, truncated: boolean }} */
export const toolResultFlags = (row) => {
  const result = recordOf(row["result"]);
  if (result === null) return { isError: false, truncated: false };
  return { isError: result["isError"] === true, truncated: result["truncated"] === true };
};

/** @param {TranscriptRow} row @returns {string} */
export const toolInputText = (row) => {
  const input = row["input"];
  if (input === null || input === undefined) return "";
  if (typeof input === "string") return input;
  const record = recordOf(input);
  if (record !== null) {
    const command = stringOf(record["command"]);
    if (command.length > 0) return command;
  }
  try {
    return JSON.stringify(input, null, 2);
  } catch {
    return String(input);
  }
};

/** @param {string} summary @param {PatchHunk[]} hunks @returns {string} */
export const patchStat = (summary, hunks) => {
  let added = 0;
  let removed = 0;
  for (const hunk of hunks)
    for (const line of hunk.lines) {
      if (line.startsWith("+++") || line.startsWith("---")) continue;
      if (line.startsWith("+")) added += 1;
      else if (line.startsWith("-")) removed += 1;
    }
  const parts = [];
  if (added > 0) parts.push("+" + String(added));
  if (removed > 0) parts.push("−" + String(removed));
  return parts.join(" ") || summary;
};

/** @param {PatchHunk} hunk @returns {Array<{ kind: "add" | "del" | "ctx", text: string }>} */
export const diffLines = (hunk) =>
  hunk.lines.map((text) => {
    if (text.startsWith("+++") || text.startsWith("---")) return { kind: /** @type {const} */ ("ctx"), text };
    if (text.startsWith("+")) return { kind: /** @type {const} */ ("add"), text };
    if (text.startsWith("-")) return { kind: /** @type {const} */ ("del"), text };
    return { kind: /** @type {const} */ ("ctx"), text };
  });

/** @param {Computer[]} computers @param {SessionSummary[]} sessions @param {OpenRequest[]} requests @returns {Array<{ computer: Computer, sessions: SessionSummary[] }>} */
export const groupSessions = (computers, sessions, requests) => {
  /** @type {Array<{ computer: Computer, sessions: SessionSummary[] }>} */
  const groups = computers.map((computer) => ({ computer, sessions: [] }));
  const byId = new Map(groups.map((group) => [group.computer.id, group]));
  for (const session of sessions) {
    const group = byId.get(session.computer);
    if (group !== undefined) group.sessions.push(session);
  }
  for (const group of groups) group.sessions.sort((left, right) => compareSessions(left, right, requests));
  return groups;
};

/**
 * A session's place in the list: waiting first, then the most recently updated.
 * @param {SessionSummary} left
 * @param {SessionSummary} right
 * @param {OpenRequest[]} requests
 * @returns {number}
 */
export const compareSessions = (left, right, requests) => {
  const leftEnded = isEnded(left);
  const rightEnded = isEnded(right);
  if (leftEnded !== rightEnded) return leftEnded ? 1 : -1;
  const leftWaiting = isWaiting(left, requestFor(left, requests));
  const rightWaiting = isWaiting(right, requestFor(right, requests));
  if (leftWaiting !== rightWaiting) return leftWaiting ? -1 : 1;
  const leftTime = left.updatedMs || left.endedMs || left.startedMs;
  const rightTime = right.updatedMs || right.endedMs || right.startedMs;
  if (leftTime !== rightTime) return rightTime - leftTime;
  return left.key.localeCompare(right.key);
};

/** @param {string} computer @param {string} key @returns {string} */
export const sessionRoute = (computer, key) => "/session/" + encodeURIComponent(computer) + "/" + encodeURIComponent(key);

/** @param {unknown} value @returns {string} */
export const safeDecode = (value) => {
  const text = stringOf(value);
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/**
 * The session a route key names: by its key first, then by a pid written as text (a live session
 * wins over an ended one, and pid 0 never matches).
 * @param {SessionSummary[]} sessions
 * @param {string} computer
 * @param {string} key
 * @returns {SessionSummary | null}
 */
export const findSession = (sessions, computer, key) => {
  /** @param {SessionSummary} session @returns {boolean} */
  const onComputer = (session) => session.computer.length === 0 || session.computer === computer;
  const byKey = sessions.filter((session) => session.key === key && onComputer(session));
  if (byKey.length > 0) return byKey.find((session) => !isEnded(session)) ?? byKey[0];
  if (/^\d+$/.test(key)) {
    const pid = Number(key);
    if (pid > 0) {
      const byPid = sessions.filter((session) => session.pid === pid && onComputer(session));
      if (byPid.length > 0) return byPid.find((session) => !isEnded(session)) ?? byPid[0];
    }
  }
  return null;
};

/**
 * The key a session's route uses: its pid while it has no agent session id, else its own key.
 * @param {SessionSummary} session
 * @returns {string}
 */
export const sessionRouteKey = (session) => {
  if (session.session.trim().length === 0 && session.pid > 0) return String(session.pid);
  return session.key;
};

/**
 * Whether a transcript window has moved past the row that was last when a start was made.
 * @param {TranscriptWindow | null} window
 * @param {string} baselineLastRowId
 * @returns {boolean}
 */
export const transcriptAdvanced = (window, baselineLastRowId) => {
  if (window === null) return false;
  if (baselineLastRowId.length === 0) return window.rows.length > 0;
  const index = window.rows.findIndex((row) => row.id === baselineLastRowId);
  if (index < 0) return window.rows.length > 0;
  return index < window.rows.length - 1;
};

/**
 * A session summary for a start that has not appeared in a snapshot yet.
 * @param {PendingStart} pending
 * @returns {SessionSummary}
 */
export const pendingSessionSummary = (pending) => {
  const folder = pending.folder.trim();
  const name = pending.assistant ? "Assistant" : folderName(folder) || folder;
  const line = pending.prompt.trim().split(/\r?\n/)[0]?.trim() ?? "";
  return {
    key: pending.key,
    computer: pending.computer,
    live: true,
    pid: pending.pid,
    folder,
    project: name,
    projectName: name,
    agent: startAgentName(pending.agent),
    harness: "",
    session: "",
    device: "",
    state: "idle",
    title: line.length > 0 ? line.slice(0, 80) : "",
    task: "",
    turns: 0,
    outcome: "",
    assistant: pending.assistant,
    model: "",
    costUsd: 0,
    contextUsed: 0,
    contextSize: 0,
    activity: "",
    activitySince: 0,
    lastActivity: "",
    startedMs: pending.startedAt,
    updatedMs: pending.startedAt,
    endedMs: 0,
    ended: false,
    approval: "",
  };
};

/** @param {Computer[]} computers @param {string} id @returns {Computer | null} */
export const findComputer = (computers, id) => computers.find((computer) => computer.id === id) ?? null;

/** @param {number} count @returns {string} */
const countText = (count) => String(count);

/**
 * The line under "sessions": the loading, error, empty or counts/subtitle the list shows.
 * @param {{ computers: Computer[], sessions: SessionSummary[], requests: OpenRequest[], status: string }} state
 * @returns {string}
 */
export const listSubtitle = ({ computers, sessions, requests, status }) => {
  if (status === "loading") return "Asking carlOS’s AI host for your computers…";
  if (status === "error") {
    const names = computers.map((computer) => computer.name);
    if (names.length === 0) return "The AI host is not answering.";
    if (names.length === 1) return names[0] + " is not reachable right now.";
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1] + " are not reachable right now.";
  }
  if (status === "empty") return "Nothing to show until one is paired.";
  if (status === "grant") return "";
  const waiting = sessions.filter((session) => isWaiting(session, requestFor(session, requests))).length;
  if (waiting > 0) return countText(waiting) + " need you";
  const working = sessions.filter((session) => stateKey(session, requestFor(session, requests)) === "working").length;
  if (working > 0) return countText(working) + " working";
  return "";
};

/** @param {unknown} error @returns {boolean} */
export const isGrantRefusal = (error) => /may not use computer:sessions/i.test(error instanceof Error ? error.message : String(error));

/** @param {Computer} computer @returns {string} */
export const computerName = (computer) => computer.name;

/** @param {Computer} computer @returns {string} */
export const computerMeta = (computer) => {
  if (computer.online) return "";
  const seen = formatClock(computer.lastSeenMs);
  return "Out of reach" + (seen.length > 0 ? " · last seen " + seen : "");
};

/** @param {Computer | null} computer @returns {string} */
export const computerLabel = (computer) => (computer === null ? "" : computer.name);

/** The agents a New session sheet may pick, in the order it lists them. */
export const START_AGENTS = Object.freeze(["claude", "codex", "opencode", "light-agent"]);

/** The display name of a start agent id. @param {string} agent @returns {string} */
export const startAgentName = (agent) => {
  if (agent === "claude") return "Claude";
  if (agent === "codex") return "Codex";
  if (agent === "opencode") return "opencode";
  if (agent === "light-agent") return "light agent";
  return agentName(agent);
};

/** The last path part of a folder, for a folder row's name. @param {string} path @returns {string} */
export const folderName = (path) => {
  const value = path.trim().replace(/\/+$/, "");
  if (value.length === 0) return path.trim();
  const parts = value.split("/").filter((part) => part.length > 0);
  return parts.length > 0 ? parts[parts.length - 1] : value;
};

/**
 * Read the saved folders storage object: a map from computer id to folder paths.
 * @param {unknown} value
 * @returns {Record<string, string[]>}
 */
export const parseSavedFolders = (value) => {
  const record = recordOf(value);
  if (record === null) return {};
  /** @type {Record<string, string[]>} */
  const out = {};
  for (const computer of Object.keys(record)) {
    /** @type {string[]} */
    const list = listOf(record[computer]).filter(
      (entry) => typeof entry === "string" && entry.trim().length > 0,
    ).map((entry) => String(entry));
    /** @type {string[]} */
    const clean = [];
    for (const path of list) if (!clean.includes(path)) clean.push(path);
    if (clean.length > 0) out[computer] = clean;
  }
  return out;
};

/**
 * Add a folder to a computer's saved list without duplicates.
 * @param {Record<string, string[]>} all
 * @param {string} computer
 * @param {string} folder
 * @returns {Record<string, string[]>}
 */
export const addSavedFolder = (all, computer, folder) => {
  const path = folder.trim();
  if (computer.length === 0 || path.length === 0) return all;
  const current = all[computer] ?? [];
  if (current.includes(path)) return all;
  return { ...all, [computer]: [...current, path] };
};

/**
 * Remove a folder from a computer's saved list.
 * @param {Record<string, string[]>} all
 * @param {string} computer
 * @param {string} folder
 * @returns {Record<string, string[]>}
 */
export const removeSavedFolder = (all, computer, folder) => {
  const current = all[computer] ?? [];
  if (!current.includes(folder)) return all;
  const next = current.filter((entry) => entry !== folder);
  /** @type {Record<string, string[]>} */
  const out = { ...all };
  if (next.length > 0) out[computer] = next;
  else delete out[computer];
  return out;
};

/**
 * The folders a computer's sessions used, newest first, without duplicates.
 * @param {SessionSummary[]} sessions
 * @param {string} computer
 * @returns {string[]}
 */
export const recentFolders = (sessions, computer) => {
  const ordered = sessions
    .filter((session) => session.computer === computer && session.folder.trim().length > 0)
    .slice()
    .sort((left, right) => {
      const leftTime = left.updatedMs || left.startedMs || left.endedMs;
      const rightTime = right.updatedMs || right.startedMs || right.endedMs;
      if (leftTime !== rightTime) return rightTime - leftTime;
      return left.key.localeCompare(right.key);
    });
  /** @type {string[]} */
  const out = [];
  for (const session of ordered) {
    const folder = session.folder.trim();
    if (!out.includes(folder)) out.push(folder);
  }
  return out;
};

/**
 * The folder choices a New session sheet shows: saved folders first, then recent folders from a
 * computer's sessions newest first, deduped, each with its name (last path part).
 * @param {Record<string, string[]>} saved
 * @param {SessionSummary[]} sessions
 * @param {string} computer
 * @returns {{ saved: Array<{ path: string, name: string }>, recent: Array<{ path: string, name: string }> }}
 */
export const folderChoices = (saved, sessions, computer) => {
  const savedPaths = saved[computer] ?? [];
  const savedChoices = savedPaths.map((path) => ({ path, name: folderName(path) }));
  const recentChoices = recentFolders(sessions, computer)
    .filter((path) => !savedPaths.includes(path))
    .map((path) => ({ path, name: folderName(path) }));
  return { saved: savedChoices, recent: recentChoices };
};

/**
 * The `computer.start` arguments for a new session, the assistant, or a resumed one.
 * @param {{ computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean }} input
 * @returns {{ computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean }}
 */
export const startBody = (input) => {
  /** @type {{ computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean }} */
  const body = { computer: input.computer };
  if (input.assistant === true) body.assistant = true;
  else if (input.folder !== undefined && input.folder.trim().length > 0) body.folder = input.folder.trim();
  if (input.prompt !== undefined && input.prompt.length > 0) body.prompt = input.prompt;
  if (input.agent !== undefined && input.agent.length > 0) body.agent = input.agent;
  if (input.resume !== undefined && input.resume.length > 0) body.resume = input.resume;
  return body;
};

/** @param {unknown} value @returns {{ started: boolean, pid: number, why: string }} */
export const parseStartAnswer = (value) => {
  const record = recordOf(value);
  if (record === null) return { started: false, pid: 0, why: "" };
  return {
    started: record["started"] === true,
    pid: numberOf(record["pid"]),
    why: stringOf(record["why"]),
  };
};

/** @param {SessionSummary} session @returns {boolean} */
export const isAssistantSession = (session) => session.assistant === true;

/**
 * Whether a session is the live session a start was waiting for.
 * @param {SessionSummary[]} sessions
 * @param {string} computer
 * @param {{ pid?: number, assistant?: boolean, folder?: string, agent?: string, resume?: string, key?: string, existing?: string[] }} pending
 * @returns {SessionSummary | null}
 */
export const matchStartedSession = (sessions, computer, pending) => {
  const pid = pending.pid ?? 0;
  if (pid > 0) {
    const byPid = sessions.filter((session) => session.computer === computer && session.pid === pid);
    if (byPid.length > 0) return byPid.find((session) => !isEnded(session)) ?? byPid[0];
  }
  const live = sessions.filter((session) => session.computer === computer && !isEnded(session));
  if (pending.assistant === true) return live.find((session) => session.assistant) ?? null;
  if (pending.resume !== undefined && pending.resume.length > 0)
    return (
      live.find(
        (session) => session.session === pending.resume || (pending.key !== undefined && session.key === pending.key),
      ) ?? null
    );
  const folder = (pending.folder ?? "").trim();
  if (folder.length === 0) return null;
  const existing = new Set(pending.existing ?? []);
  const wantedAgent = agentKey(pending.agent ?? "");
  const matches = live
    .filter((session) => {
      if (session.folder.trim() !== folder) return false;
      if (wantedAgent.length > 0 && agentKey(session.agent) !== wantedAgent) return false;
      if (existing.has(session.key)) return false;
      return !session.assistant;
    })
    .sort((left, right) => (right.updatedMs || right.startedMs) - (left.updatedMs || left.startedMs));
  return matches[0] ?? null;
};
