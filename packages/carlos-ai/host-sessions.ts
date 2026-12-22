/**
 * @file The phone's sessions client over the paired AI host: the computers' lightcode sessions
 * and a live session's normalized transcript rows, each sealed inside the same Noise KK session.
 * Answers are checked and every row is parsed defensively; a malformed row is dropped and an
 * `{ ok: false }` answer throws its message.
 */
import { PairedSession } from "./session.ts";
import type { PairedSessionOptions } from "./session.ts";

/** One session's summary, live or recorded, as the host's hub reports it. */
export interface HostSessionSummary {
  key: string;
  live: boolean;
  pid: number;
  folder: string;
  project: string;
  projectName: string;
  agent: string;
  harness: string;
  session: string;
  device: string;
  state: string;
  title: string;
  task: string;
  turns: number;
  outcome: string;
  assistant: boolean;
  model: string;
  costUsd: number;
  contextUsed: number;
  contextSize: number;
  activity: string;
  activitySince: number;
  lastActivity: string;
  startedMs: number;
  updatedMs: number;
  endedMs: number;
  ended: boolean;
  approval: string;
}

/** One open request, as the host's hub reports it. */
export interface HostRequest {
  session: string;
  id: string;
  category: string;
  name: string;
  summary: string;
  detail: string;
  questions: string;
  choices: string[];
  openedMs: number;
}

/** A tool row's result text. */
export interface HostRowResult {
  text: string;
  isError: boolean;
  truncated: boolean;
}

/** One hunk of a tool row's patch. */
export interface HostRowPatchHunk {
  oldStart: number;
  newStart: number;
  lines: string[];
}

/** One todo or plan step. */
export interface HostRowTodo {
  text: string;
  state: string;
}

/** A subagent call's compact child summary. */
export interface HostRowSubagent {
  agent: string;
  model: string;
  calls: number;
  durationMs: number;
  status: string;
  rows: HostRow[];
}

/** One row of a session's normalized transcript. */
export interface HostRow {
  id: string;
  kind: string;
  at: number;
  role: string;
  text: string;
  done: boolean;
  call: string;
  name: string;
  category: string;
  summary: string;
  status: string;
  input: unknown;
  result: HostRowResult | null;
  patch: HostRowPatchHunk[];
  todos: HostRowTodo[];
  steps: HostRowTodo[];
  state: string;
  subagent: HostRowSubagent | null;
  children: HostRow[];
  request: HostRequest | null;
}

/** A bounded page of a session's transcript rows. */
export interface HostRowWindow {
  revision: number;
  seq: number;
  rows: HostRow[];
  hasMore: boolean;
  lastRowId: string;
}

/** One rate-limit window an agent last reported: used percentage (-1 unknown) and reset in epoch seconds (0 unknown). */
export interface HostLimitWindow {
  usedPercent: number;
  resetsAt: number;
}

/** An agent's rate-limit windows as the hub reports them on a computer. */
export interface HostSessionLimit {
  agent: string;
  fiveHour: HostLimitWindow;
  sevenDay: HostLimitWindow;
  updatedMs: number;
}

/** A computer's live and recently recorded sessions, its open requests and its agents' rate-limit windows. */
export interface HostSessionSnapshot {
  computer: { name: string };
  sessions: HostSessionSummary[];
  requests: HostRequest[];
  limits: HostSessionLimit[];
  generatedMs: number;
}

/** The options a snapshot asks for: how many ended sessions and at most how many in all. */
export interface HostSessionSnapshotOptions {
  ended?: number;
  limit?: number;
}

/** The options a rows page asks for: a cursor and a limit. */
export interface HostRowsOptions {
  before?: string;
  limit?: number;
}

/** One question's answer in an answer request: the question, the labels picked and any text. */
export interface HostSessionAnswerEntry {
  question: string;
  labels: string[];
  text: string;
}

/** A request to answer an open request: a cancellation or the user's answer. */
export interface HostSessionAnswerRequest {
  id: string;
  state?: "answered" | "cancelled";
  choice?: string;
  answers?: HostSessionAnswerEntry[];
  message?: string;
}

/** What to start: a new or resumed session in a folder, or the user's assistant. */
export interface HostStartRequest {
  folder?: string;
  prompt?: string;
  agent?: string;
  resume?: string;
  assistant?: boolean;
}

/** What became of a start: whether lightcode was started, its pid and why not when it was not. */
export interface HostStartAnswer {
  started: boolean;
  pid: number;
  why: string;
}

/** What became of a message sent to a session. */
export interface HostSessionSend {
  delivered: boolean;
  queued: boolean;
  why: string;
}

/** What became of an answer to an open request or an approval-mode change. */
export interface HostSessionAnswer {
  ok: boolean;
  why: string;
}

/** Only the fields needed to identify new notices while locked. */
export interface HostNotices {
  sessions: Pick<HostSessionSummary, "key" | "state" | "turns">[];
  requests: Pick<HostRequest, "session" | "id">[];
}

/** The sessions client: every call runs over one paired session. */
export interface HostSessions {
  notices?(): Promise<HostNotices | null>;
  snapshot(options?: HostSessionSnapshotOptions): Promise<HostSessionSnapshot>;
  rows(target: string, options?: HostRowsOptions): Promise<HostRowWindow>;
  send(target: string, text: string): Promise<HostSessionSend>;
  answer(target: string, request: HostSessionAnswerRequest): Promise<HostSessionAnswer>;
  approval(target: string, mode: string): Promise<HostSessionAnswer>;
  start(request: HostStartRequest): Promise<HostStartAnswer>;
  close(): Promise<void>;
}

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const numberOf = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const rowsOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const stringsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];

const parseSummary = (value: unknown): HostSessionSummary | null => {
  const record = recordOf(value);
  const key = stringOf(record["key"]);
  if (key.length === 0) return null;
  return {
    key,
    live: record["live"] === true,
    pid: numberOf(record["pid"]),
    folder: stringOf(record["folder"]),
    project: stringOf(record["project"]),
    projectName: stringOf(record["projectName"]),
    agent: stringOf(record["agent"]),
    harness: stringOf(record["harness"]),
    session: stringOf(record["session"]),
    device: stringOf(record["device"]),
    state: stringOf(record["state"]),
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
    ended: record["ended"] === true,
    approval: stringOf(record["approval"]),
  };
};

const finiteNumberOf = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const parseLimitWindow = (value: unknown): HostLimitWindow | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = recordOf(value);
  const usedPercent = finiteNumberOf(record["usedPercent"]);
  const resetsAt = finiteNumberOf(record["resetsAt"]);
  if (usedPercent === null || resetsAt === null) return null;
  return { usedPercent, resetsAt };
};

const parseLimit = (value: unknown): HostSessionLimit | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = recordOf(value);
  const agent = stringOf(record["agent"]);
  if (agent.length === 0) return null;
  const fiveHour = parseLimitWindow(record["fiveHour"]);
  const sevenDay = parseLimitWindow(record["sevenDay"]);
  const updatedMs = finiteNumberOf(record["updatedMs"]);
  if (fiveHour === null || sevenDay === null || updatedMs === null) return null;
  return { agent, fiveHour, sevenDay, updatedMs };
};

const parseLimits = (value: unknown): HostSessionLimit[] => {
  const limits: HostSessionLimit[] = [];
  for (const entry of rowsOf(value)) {
    const limit = parseLimit(entry);
    if (limit !== null) limits.push(limit);
  }
  return limits;
};

const parseRequest = (value: unknown): HostRequest | null => {
  const record = recordOf(value);
  const id = stringOf(record["id"]);
  if (id.length === 0) return null;
  return {
    session: stringOf(record["session"]),
    id,
    category: stringOf(record["category"]),
    name: stringOf(record["name"]),
    summary: stringOf(record["summary"]),
    detail: stringOf(record["detail"]),
    questions: stringOf(record["questions"]),
    choices: stringsOf(record["choices"]),
    openedMs: numberOf(record["openedMs"]),
  };
};

const parseResult = (value: unknown): HostRowResult | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = recordOf(value);
  return {
    text: stringOf(record["text"]),
    isError: record["isError"] === true,
    truncated: record["truncated"] === true,
  };
};

const parseHunk = (value: unknown): HostRowPatchHunk | null => {
  const record = recordOf(value);
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return {
    oldStart: numberOf(record["oldStart"]),
    newStart: numberOf(record["newStart"]),
    lines: stringsOf(record["lines"]),
  };
};

const parseTodo = (value: unknown): HostRowTodo | null => {
  if (typeof value === "string") return { text: value, state: "" };
  const record = recordOf(value);
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const text = stringOf(record["text"]);
  const state = stringOf(record["state"]);
  if (text.length === 0 && state.length === 0) return null;
  return { text, state };
};

const parseTodos = (value: unknown): HostRowTodo[] => {
  const todos: HostRowTodo[] = [];
  for (const entry of rowsOf(value)) {
    const todo = parseTodo(entry);
    if (todo !== null) todos.push(todo);
  }
  return todos;
};

const parseHunks = (value: unknown): HostRowPatchHunk[] => {
  const hunks: HostRowPatchHunk[] = [];
  for (const entry of rowsOf(value)) {
    const hunk = parseHunk(entry);
    if (hunk !== null) hunks.push(hunk);
  }
  return hunks;
};

const parseRows = (value: unknown): HostRow[] => {
  const rows: HostRow[] = [];
  for (const entry of rowsOf(value)) {
    const row = parseRow(entry);
    if (row !== null) rows.push(row);
  }
  return rows;
};

const parseSubagent = (value: unknown): HostRowSubagent | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = recordOf(value);
  const calls = record["calls"] !== undefined ? numberOf(record["calls"]) : numberOf(record["callCount"]);
  const durationMs = record["durationMs"] !== undefined ? numberOf(record["durationMs"]) : numberOf(record["duration"]);
  const rows = parseRows(record["rows"] !== undefined ? record["rows"] : record["children"]);
  return {
    agent: stringOf(record["agent"]),
    model: stringOf(record["model"]),
    calls,
    durationMs,
    status: stringOf(record["status"]),
    rows,
  };
};

const parseRow = (value: unknown): HostRow | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = recordOf(value);
  const id = stringOf(record["id"]);
  const kind = stringOf(record["kind"]);
  if (id.length === 0 || kind.length === 0) return null;
  const subagent = parseSubagent(record["subagent"]);
  const children = parseRows(record["children"] !== undefined ? record["children"] : record["rows"]);
  const rawRequest = record["request"];
  const request = rawRequest === undefined ? null : parseRequest(rawRequest);
  const input = record["input"] === undefined ? null : record["input"];
  return {
    id,
    kind,
    at: numberOf(record["at"]),
    role: stringOf(record["role"]),
    text: stringOf(record["text"]),
    done: record["done"] === true,
    call: stringOf(record["call"]),
    name: stringOf(record["name"]),
    category: stringOf(record["category"]),
    summary: stringOf(record["summary"]),
    status: stringOf(record["status"]),
    input,
    result: parseResult(record["result"]),
    patch: parseHunks(record["patch"]),
    todos: parseTodos(record["todos"]),
    steps: parseTodos(record["steps"] !== undefined ? record["steps"] : record["todos"]),
    state: stringOf(record["state"]),
    subagent,
    children,
    request,
  };
};

const checkAnswer = (value: unknown): Record<string, unknown> => {
  const answer = recordOf(value);
  if (answer["ok"] === false) {
    const message = stringOf(answer["message"]);
    throw new Error(message.length > 0 ? message : "The AI host refused the sessions request.");
  }
  return answer;
};

/** The phone's sessions client over a paired AI host, sharing one session for all its calls. */
export const hostSessions = (options: PairedSessionOptions): HostSessions => {
  const session = new PairedSession(options);
  let noticeSession: string | undefined;

  const request = async (value: unknown): Promise<Record<string, unknown>> =>
    checkAnswer(await session.request("/v2/sessions", value));

  return {
    async notices() {
      const opened = session.current;
      if (opened === undefined || opened.id !== noticeSession) return null;
      const reply = await session.post("/v2/session-notices", opened, "notices");
      const answer = checkAnswer(await session.openAnswer(opened, reply));
      const sessions = rowsOf(answer["sessions"]).map((value) => {
        const row = recordOf(value);
        return { key: stringOf(row["key"]), state: stringOf(row["state"]), turns: numberOf(row["turns"]) };
      });
      const requests = rowsOf(answer["requests"]).map((value) => {
        const row = recordOf(value);
        return { session: stringOf(row["session"]), id: stringOf(row["id"]) };
      });
      return { sessions, requests };
    },
    async snapshot(options = {}) {
      const body: Record<string, unknown> = { op: "snapshot" };
      if (options.ended !== undefined) body["ended"] = options.ended;
      if (options.limit !== undefined) body["limit"] = options.limit;
      const answer = await request(body);
      noticeSession = answer["notices"] === true ? session.current?.id : undefined;
      const computer = recordOf(answer["computer"]);
      const sessions: HostSessionSummary[] = [];
      for (const row of rowsOf(answer["sessions"])) {
        const summary = parseSummary(row);
        if (summary !== null) sessions.push(summary);
      }
      const requests: HostRequest[] = [];
      for (const row of rowsOf(answer["requests"])) {
        const open = parseRequest(row);
        if (open !== null) requests.push(open);
      }
      return {
        computer: { name: stringOf(computer["name"]) },
        sessions,
        requests,
        limits: parseLimits(answer["limits"]),
        generatedMs: numberOf(answer["generatedMs"]),
      };
    },
    async rows(target, options = {}) {
      const body: Record<string, unknown> = { op: "rows", target };
      if (options.before !== undefined) body["before"] = options.before;
      if (options.limit !== undefined) body["limit"] = options.limit;
      const answer = await request(body);
      return {
        revision: numberOf(answer["revision"]),
        seq: numberOf(answer["seq"]),
        rows: parseRows(answer["rows"]),
        hasMore: answer["hasMore"] === true,
        lastRowId: stringOf(answer["lastRowId"]),
      };
    },
    async send(target, text) {
      const answer = await request({ op: "send", target, text });
      return {
        delivered: answer["delivered"] === true,
        queued: answer["queued"] === true,
        why: stringOf(answer["why"]),
      };
    },
    async answer(target, input) {
      const body: Record<string, unknown> = { op: "answer", target, id: input.id };
      if (input.state !== undefined) body["state"] = input.state;
      if (input.choice !== undefined) body["choice"] = input.choice;
      if (input.message !== undefined) body["message"] = input.message;
      if (input.answers !== undefined)
        body["answers"] = input.answers.map((entry) => ({
          question: entry.question,
          labels: [...entry.labels],
          text: entry.text,
        }));
      const answer = await request(body);
      const result = recordOf(answer["answer"]);
      return { ok: result["ok"] === true, why: stringOf(result["why"]) };
    },
    async approval(target, mode) {
      const answer = await request({ op: "approval", target, mode });
      const result = recordOf(answer["answer"]);
      return { ok: result["ok"] === true, why: stringOf(result["why"]) };
    },
    async start(input) {
      const body: Record<string, unknown> = { op: "start" };
      if (input.folder !== undefined) body["folder"] = input.folder;
      if (input.prompt !== undefined) body["prompt"] = input.prompt;
      if (input.agent !== undefined) body["agent"] = input.agent;
      if (input.resume !== undefined) body["resume"] = input.resume;
      if (input.assistant !== undefined) body["assistant"] = input.assistant;
      const answer = await request(body);
      return {
        started: answer["started"] === true,
        pid: numberOf(answer["pid"]),
        why: stringOf(answer["why"]),
      };
    },
    close() {
      return session.close();
    },
  };
};
