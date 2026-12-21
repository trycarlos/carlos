/**
 * @file The client for lightcode's hub: it reads the hub's state file under the lightcode store,
 * probes the hub on the loopback, starts `lightcode --hub` on demand when it is not running, and
 * forwards the task and link calls with the hub's bearer token. It also parses the tasks and links
 * request bodies the host's routes share and turns the hub's answers into the host's `{ ok, ... }`
 * shape.
 */
import { spawn } from "node:child_process";
import { accessSync, constants, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { listOf, num, parseJson, recordOf, str } from "@lightstart/lib/json.ts";

/** The message when no hub answers and there is no `lightcode` to start one. */
export const HUB_NOT_RUNNING = "lightcode's hub is not running and lightcode is not installed";

/** The message when the hub was started or was named by a state file and still did not answer. */
export const HUB_DID_NOT_ANSWER = "lightcode's hub did not answer";

/** What the hub calls need: the task operations the host forwards. */
export interface TaskHub {
  projects(): Promise<unknown>;
  tasks(project?: string): Promise<unknown>;
  add(change: Record<string, unknown>): Promise<unknown>;
  update(change: Record<string, unknown>): Promise<unknown>;
}

/** What the hub calls need for links: the link operations the host forwards. */
export interface LinkHub {
  links(): Promise<unknown>;
  addLink(change: Record<string, unknown>): Promise<unknown>;
  updateLink(change: Record<string, unknown>): Promise<unknown>;
  removeLink(id: string): Promise<unknown>;
  linkCover(id: string): Promise<unknown>;
}

/** What the hub calls need for sessions: summaries, transcript rows, user messages, answers and approval modes. */
export interface SessionHub {
  sessionNotices(): Promise<SessionNotices | null>;
  sessions(ended?: number, limit?: number): Promise<unknown>;
  sessionRows(target: string, before?: string, limit?: number): Promise<unknown>;
  sendUser(target: string, text: string): Promise<unknown>;
  answerSession(answer: Record<string, unknown>): Promise<unknown>;
  approval(target: string, mode: string): Promise<unknown>;
  requests(): Promise<unknown>;
  dispatch(request: Record<string, unknown>): Promise<unknown>;
}

interface SessionNotices {
  sessions: { key: string; state: string; turns: number }[];
  requests: { session: string; id: string }[];
}

/** A refusal from the hub that the host answers with the same HTTP status and message. */
export class HubRefusal {
  readonly status: number;
  readonly message: string;

  constructor(status: number, message: string) {
    this.status = status;
    this.message = message;
  }
}

/** The task, link and session operations the host forwards to the hub. */
export interface Hub extends TaskHub, LinkHub, SessionHub {}

/** Starts the hub: the executable and its arguments, detached from the host. */
export type SpawnHub = (command: string, args: string[]) => void;

/** What `LightcodeHub` takes. */
export interface LightcodeHubOptions {
  /** The lightcode store root (default `$LIGHTCODE_HOME`, else `~/.lightcode`). */
  root?: string;
  /** The fetch used for hub calls (default the global one). */
  fetch?: typeof fetch;
  /** How the hub is started when it is not running (default detached `lightcode --hub`). */
  spawnHub?: SpawnHub;
  /** How long to wait for a started hub to answer (default ten seconds). */
  waitMs?: number;
}

interface HubState {
  port: number;
  token: string;
}

const WAIT_MS = 10_000;
const POLL_MS = 50;
const MAX_COVER_BYTES = 2 * 1024 * 1024;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const spawnDetached: SpawnHub = (command, args) => {
  const child = spawn(command, args, { detached: true, stdio: "ignore" });
  child.unref();
};

const findOnPath = (name: string): string | null => {
  const path = process.env["PATH"] ?? "";
  for (const dir of path.split(delimiter)) {
    if (dir.length === 0) continue;
    const candidate = join(dir, name);
    try {
      if (!statSync(candidate).isFile()) continue;
      accessSync(candidate, constants.X_OK);
      return candidate;
    } catch {
      continue;
    }
  }
  return null;
};

const stateOf = (text: string): HubState | null => {
  const record = recordOf(parseJson(text));
  if (record === null) return null;
  const port = num(record["port"], 0);
  const token = str(record["token"]);
  if (port <= 0 || token.length === 0) return null;
  return { port, token };
};

/** lightcode's hub on the loopback, started on demand, with its task calls. */
export class LightcodeHub implements TaskHub, LinkHub, SessionHub {
  private readonly root: string;
  private readonly fetchImpl: typeof fetch;
  private readonly spawnHub: SpawnHub;
  private readonly waitMs: number;
  private ensuring: Promise<HubState | string> | null = null;

  constructor(options: LightcodeHubOptions = {}) {
    const fromEnvironment = process.env["LIGHTCODE_HOME"];
    this.root =
      options.root ??
      (fromEnvironment !== undefined && fromEnvironment.length > 0 ? fromEnvironment : join(homedir(), ".lightcode"));
    this.fetchImpl = options.fetch ?? globalThis.fetch;
    this.spawnHub = options.spawnHub ?? spawnDetached;
    this.waitMs = options.waitMs ?? WAIT_MS;
  }

  private statePath(): string {
    return join(this.root, "hub", "hub.json");
  }

  private readState(): HubState | null {
    try {
      return stateOf(readFileSync(this.statePath(), "utf8"));
    } catch {
      return null;
    }
  }

  private async alive(state: HubState): Promise<boolean> {
    try {
      const response = await this.fetchImpl("http://127.0.0.1:" + String(state.port) + "/api/state", {
        headers: { authorization: "Bearer " + state.token },
      });
      await response.text();
      return response.status === 200;
    } catch {
      return false;
    }
  }

  private start(): boolean {
    const lightcode = findOnPath("lightcode");
    if (lightcode === null) return false;
    const setsid = findOnPath("setsid");
    if (setsid !== null) this.spawnHub(setsid, ["-f", lightcode, "--hub"]);
    else this.spawnHub(lightcode, ["--hub"]);
    return true;
  }

  private ensure(): Promise<HubState | string> {
    if (this.ensuring !== null) return this.ensuring;
    const work = this.ensureOnce();
    this.ensuring = work;
    void work.finally(() => {
      if (this.ensuring === work) this.ensuring = null;
    });
    return work;
  }

  private async ensureOnce(): Promise<HubState | string> {
    const current = this.readState();
    if (current !== null && (await this.alive(current))) return current;
    if (!this.start()) return HUB_NOT_RUNNING;
    const deadline = Date.now() + this.waitMs;
    for (;;) {
      const state = this.readState();
      if (state !== null && (await this.alive(state))) return state;
      const left = deadline - Date.now();
      if (left <= 0) return HUB_DID_NOT_ANSWER;
      await sleep(Math.min(POLL_MS, left));
    }
  }

  private async request(method: string, path: string, body?: unknown, keepNotFound = false): Promise<unknown> {
    const state = await this.ensure();
    if (typeof state === "string") return state;
    return this.requestAt(state, method, path, body, keepNotFound);
  }

  private async requestAt(state: HubState, method: string, path: string, body?: unknown, keepNotFound = false): Promise<unknown> {
    const headers: Record<string, string> = { authorization: "Bearer " + state.token };
    const init: RequestInit = { method, headers, redirect: "error" };
    if (body !== undefined) {
      headers["content-type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    let response: Response;
    let text: string;
    try {
      response = await this.fetchImpl("http://127.0.0.1:" + String(state.port) + path, init);
      text = await response.text();
    } catch {
      return HUB_DID_NOT_ANSWER;
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (response.status >= 400 && response.status < 500) {
      const record = recordOf(parsed);
      let message = record !== null ? str(record["error"]) || str(record["message"]) : "";
      if (message.length === 0) {
        const plain = text.trim();
        message = plain.length > 0 ? plain : "lightcode's hub refused the request";
      }
      if (keepNotFound && response.status === 404) return new HubRefusal(404, message);
      return message;
    }
    if (response.status < 200 || response.status >= 300 || parsed === null) return HUB_DID_NOT_ANSWER;
    return parsed;
  }

  projects(): Promise<unknown> {
    return this.request("GET", "/api/projects");
  }

  tasks(project?: string): Promise<unknown> {
    const query = project !== undefined && project.length > 0 ? "?project=" + encodeURIComponent(project) : "";
    return this.request("GET", "/api/tasks" + query);
  }

  add(change: Record<string, unknown>): Promise<unknown> {
    return this.request("POST", "/api/tasks/add", change);
  }

  update(change: Record<string, unknown>): Promise<unknown> {
    return this.request("POST", "/api/tasks/update", change);
  }

  links(): Promise<unknown> {
    return this.request("GET", "/api/links");
  }

  addLink(change: Record<string, unknown>): Promise<unknown> {
    return this.request("POST", "/api/links/add", change);
  }

  updateLink(change: Record<string, unknown>): Promise<unknown> {
    return this.request("POST", "/api/links/update", change);
  }

  removeLink(id: string): Promise<unknown> {
    return this.request("POST", "/api/links/remove", { id, by: "carlos" }, true);
  }

  /** GET `/api/sessions`: the hub's `{ sessions, limits }` answer. */
  sessions(ended?: number, limit?: number): Promise<unknown> {
    const query = new URLSearchParams();
    if (ended !== undefined) query.set("ended", String(ended));
    if (limit !== undefined) query.set("limit", String(limit));
    const text = query.toString();
    const suffix = text.length > 0 ? "?" + text : "";
    return this.request("GET", "/api/sessions" + suffix);
  }

  sessionRows(target: string, before?: string, limit?: number): Promise<unknown> {
    const query = new URLSearchParams({ target });
    if (before !== undefined) query.set("before", before);
    if (limit !== undefined) query.set("limit", String(limit));
    return this.request("GET", "/api/session/rows?" + query.toString(), undefined, true);
  }

  sendUser(target: string, text: string): Promise<unknown> {
    return this.request("POST", "/api/user", { target, text }, true);
  }

  answerSession(answer: Record<string, unknown>): Promise<unknown> {
    return this.request("POST", "/api/answer", answer, true);
  }

  /** POST `/api/approval`: the hub's `{ ok, why }` answer, or a 404 refusal for an unknown target. */
  approval(target: string, mode: string): Promise<unknown> {
    return this.request("POST", "/api/approval", { target, mode }, true);
  }

  /** A notice check reads a running hub. It must never start one. */
  async sessionNotices(): Promise<SessionNotices | null> {
    const state = this.readState();
    if (state === null) return null;
    const [sessions, requests] = await Promise.all([
      this.requestAt(state, "GET", "/api/sessions"),
      this.requestAt(state, "GET", "/api/requests"),
    ]);
    const summaries = recordOf(sessions)?.["sessions"];
    const pending = recordOf(requests)?.["requests"];
    if (!Array.isArray(summaries) || !Array.isArray(pending)) return null;
    return {
      sessions: summaries.map((value) => {
        const row = recordOf(value);
        return { key: str(row?.["key"]), state: str(row?.["state"]), turns: num(row?.["turns"], 0) };
      }),
      requests: pending.map((value) => {
        const row = recordOf(value);
        return { session: str(row?.["session"]), id: str(row?.["id"]) };
      }),
    };
  }

  requests(): Promise<unknown> {
    return this.request("GET", "/api/requests");
  }

  dispatch(request: Record<string, unknown>): Promise<unknown> {
    return this.request("POST", "/api/dispatch", request, true);
  }

  async linkCover(id: string): Promise<unknown> {
    const state = await this.ensure();
    if (typeof state === "string") return state;
    let response: Response;
    try {
      response = await this.fetchImpl(
        "http://127.0.0.1:" + String(state.port) + "/api/links/cover?id=" + encodeURIComponent(id),
        { headers: { authorization: "Bearer " + state.token } },
      );
    } catch {
      return HUB_DID_NOT_ANSWER;
    }
    if (response.status === 404) {
      try {
        await response.body?.cancel();
      } catch {
        // The refusal is the answer.
      }
      return "no cover for link " + id;
    }
    if (response.status >= 400 && response.status < 500) {
      let parsed: unknown = null;
      let text = "";
      try {
        text = await response.text();
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
      const record = recordOf(parsed);
      if (record !== null) {
        const message = str(record["error"]) || str(record["message"]);
        if (message.length > 0) return message;
      }
      const plain = text.trim();
      return plain.length > 0 ? plain : "lightcode's hub refused the request";
    }
    if (response.status < 200 || response.status >= 300) {
      try {
        await response.body?.cancel();
      } catch {
        // The failure is the answer.
      }
      return HUB_DID_NOT_ANSWER;
    }
    const lengthHeader = response.headers.get("content-length");
    if (lengthHeader !== null) {
      const length = Number(lengthHeader);
      if (Number.isFinite(length) && length > MAX_COVER_BYTES) {
        try {
          await response.body?.cancel();
        } catch {
          // The refusal is the answer.
        }
        return "the cover is larger than 2 MB";
      }
    }
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch {
      return HUB_DID_NOT_ANSWER;
    }
    if (bytes.byteLength > MAX_COVER_BYTES) return "the cover is larger than 2 MB";
    const header = response.headers.get("content-type");
    return { type: header !== null && header.length > 0 ? header : "application/octet-stream", data: bytes };
  }
}

/** A `{ op: "projects" }` request. */
export interface ProjectsRequest {
  op: "projects";
}

/** A `{ op: "list", project? }` request. */
export interface ListRequest {
  op: "list";
  project?: string;
}

/** The fields an add request forwards to the hub. */
export interface AddChange {
  project: string;
  title: string;
  due?: number;
  hasTime?: boolean;
  kind?: string;
  link?: string;
  note?: string;
}

/** The fields an update request forwards to the hub. */
export interface UpdateChange {
  project: string;
  id: string;
  state?: string;
  title?: string;
  due?: number;
  hasTime?: boolean;
  note?: string;
}

/** A parsed tasks request. */
export type TaskRequest =
  | ProjectsRequest
  | ListRequest
  | { op: "add"; change: AddChange }
  | { op: "update"; change: UpdateChange };

interface Field<T> {
  value?: T;
  error?: string;
}

const numberField = (record: Record<string, unknown>, key: string): Field<number> => {
  const value = record[key];
  if (value === undefined) return {};
  if (typeof value !== "number" || !Number.isFinite(value)) return { error: key + " must be a number" };
  return { value };
};

const booleanField = (record: Record<string, unknown>, key: string): Field<boolean> => {
  const value = record[key];
  if (value === undefined) return {};
  if (typeof value !== "boolean") return { error: key + " must be a boolean" };
  return { value };
};

const stringField = (record: Record<string, unknown>, key: string): Field<string> => {
  const value = record[key];
  if (value === undefined) return {};
  if (typeof value !== "string") return { error: key + " must be a string" };
  return { value };
};

/** Parse a tasks request body, or say in one line why it is not one. */
export const parseTaskRequest = (record: Record<string, unknown>): TaskRequest | string => {
  const op = str(record["op"]);
  if (op === "projects") return { op: "projects" };
  if (op === "list") {
    const project = stringField(record, "project");
    if (project.error !== undefined) return project.error;
    return project.value === undefined ? { op: "list" } : { op: "list", project: project.value };
  }
  if (op !== "add" && op !== "update") return "op must be projects, list, add or update";
  const project = record["project"];
  if (typeof project !== "string" || project.length === 0) return "project must be a non-empty string";

  if (op === "add") {
    const title = record["title"];
    if (typeof title !== "string") return "title must be a string";
    const due = numberField(record, "due");
    if (due.error !== undefined) return due.error;
    const hasTime = booleanField(record, "hasTime");
    if (hasTime.error !== undefined) return hasTime.error;
    const kind = stringField(record, "kind");
    if (kind.error !== undefined) return kind.error;
    const link = stringField(record, "link");
    if (link.error !== undefined) return link.error;
    const note = stringField(record, "note");
    if (note.error !== undefined) return note.error;
    const change: AddChange = { project, title };
    if (due.value !== undefined) change.due = due.value;
    if (hasTime.value !== undefined) change.hasTime = hasTime.value;
    if (kind.value !== undefined) change.kind = kind.value;
    if (link.value !== undefined) change.link = link.value;
    if (note.value !== undefined) change.note = note.value;
    return { op: "add", change };
  }

  const id = record["id"];
  if (typeof id !== "string" || id.length === 0) return "id must be a non-empty string";
  const state = stringField(record, "state");
  if (state.error !== undefined) return state.error;
  const title = stringField(record, "title");
  if (title.error !== undefined) return title.error;
  const due = numberField(record, "due");
  if (due.error !== undefined) return due.error;
  const hasTime = booleanField(record, "hasTime");
  if (hasTime.error !== undefined) return hasTime.error;
  const note = stringField(record, "note");
  if (note.error !== undefined) return note.error;
  const change: UpdateChange = { project, id };
  if (state.value !== undefined) change.state = state.value;
  if (title.value !== undefined) change.title = title.value;
  if (due.value !== undefined) change.due = due.value;
  if (hasTime.value !== undefined) change.hasTime = hasTime.value;
  if (note.value !== undefined) change.note = note.value;
  return { op: "update", change };
};

/** A route's answer to a tasks request: its HTTP status and JSON body. */
export interface TaskAnswer {
  status: number;
  body: unknown;
}

/** Run a parsed request against the hub and shape the host's answer. */
export const answerTaskRequest = async (hub: TaskHub, record: Record<string, unknown>): Promise<TaskAnswer> => {
  const request = parseTaskRequest(record);
  if (typeof request === "string") return { status: 400, body: { ok: false, message: request } };
  let result: unknown;
  if (request.op === "projects") result = await hub.projects();
  else if (request.op === "list") result = await hub.tasks(request.project);
  else if (request.op === "add") result = await hub.add({ ...request.change, by: "carlos", source: "carlos" });
  else result = await hub.update({ ...request.change, by: "carlos" });
  if (typeof result === "string") {
    const down = result === HUB_NOT_RUNNING || result === HUB_DID_NOT_ANSWER;
    return { status: down ? 503 : 400, body: { ok: false, message: result } };
  }
  const answer = recordOf(result);
  if (request.op === "projects") return { status: 200, body: { ok: true, projects: answer === null ? [] : listOf(answer["projects"]) } };
  if (request.op === "list") return { status: 200, body: { ok: true, tasks: answer === null ? [] : listOf(answer["tasks"]) } };
  return { status: 200, body: { ok: true, task: result } };
};

/** The link states the hub accepts. */
export type LinkState = "unread" | "read" | "archived";

/** The fields an add link request forwards to the hub. */
export interface AddLinkChange {
  url: string;
  title?: string;
  note?: string;
  tags?: string[];
  list?: string;
}

/** The fields an update link request forwards to the hub. */
export interface UpdateLinkChange {
  id: string;
  url?: string;
  title?: string;
  tags?: string[];
  list?: string;
  state?: LinkState;
  addNote?: string;
  editNote?: { id: string; text: string };
  removeNote?: string;
}

/** A parsed links request. */
export type LinkRequest =
  | { op: "list" }
  | { op: "add"; change: AddLinkChange }
  | { op: "update"; change: UpdateLinkChange }
  | { op: "remove"; id: string }
  | { op: "cover"; id: string };

const LINK_STATES: readonly LinkState[] = ["unread", "read", "archived"];

interface TagsField {
  value?: string[];
  error?: string;
}

const tagsField = (record: Record<string, unknown>): TagsField => {
  const value = record["tags"];
  if (value === undefined) return {};
  if (!Array.isArray(value) || value.some((tag) => typeof tag !== "string")) {
    return { error: "tags must be an array of strings" };
  }
  return { value: value as string[] };
};

const stateField = (record: Record<string, unknown>): { value?: LinkState; error?: string } => {
  const value = record["state"];
  if (value === undefined) return {};
  if (typeof value !== "string" || !(LINK_STATES as readonly string[]).includes(value)) {
    return { error: "state must be unread, read or archived" };
  }
  return { value: value as LinkState };
};

/** Parse a links request body, or say in one line why it is not one. */
export const parseLinkRequest = (record: Record<string, unknown>): LinkRequest | string => {
  const op = str(record["op"]);
  if (op === "list") return { op: "list" };
  if (op === "cover" || op === "remove") {
    const id = record["id"];
    if (typeof id !== "string" || id.length === 0) return "id must be a non-empty string";
    return op === "cover" ? { op: "cover", id } : { op: "remove", id };
  }
  if (op !== "add" && op !== "update") return "op must be list, add, update, remove or cover";

  if (op === "add") {
    const url = record["url"];
    if (typeof url !== "string" || url.length === 0) return "url must be a non-empty string";
    const title = stringField(record, "title");
    if (title.error !== undefined) return title.error;
    const note = stringField(record, "note");
    if (note.error !== undefined) return note.error;
    const tags = tagsField(record);
    if (tags.error !== undefined) return tags.error;
    const list = stringField(record, "list");
    if (list.error !== undefined) return list.error;
    const change: AddLinkChange = { url };
    if (title.value !== undefined) change.title = title.value;
    if (note.value !== undefined) change.note = note.value;
    if (tags.value !== undefined) change.tags = tags.value;
    if (list.value !== undefined) change.list = list.value;
    return { op: "add", change };
  }

  const id = record["id"];
  if (typeof id !== "string" || id.length === 0) return "id must be a non-empty string";
  const url = stringField(record, "url");
  if (url.error !== undefined) return url.error;
  const title = stringField(record, "title");
  if (title.error !== undefined) return title.error;
  const tags = tagsField(record);
  if (tags.error !== undefined) return tags.error;
  const list = stringField(record, "list");
  if (list.error !== undefined) return list.error;
  const state = stateField(record);
  if (state.error !== undefined) return state.error;
  const addNote = stringField(record, "addNote");
  if (addNote.error !== undefined) return addNote.error;
  const removeNote = stringField(record, "removeNote");
  if (removeNote.error !== undefined) return removeNote.error;
  let editNote: { id: string; text: string } | undefined;
  const editNoteValue = record["editNote"];
  if (editNoteValue !== undefined) {
    const editRecord = recordOf(editNoteValue);
    if (editRecord === null) return "editNote must be an object with id and text";
    const noteId = editRecord["id"];
    if (typeof noteId !== "string" || noteId.length === 0) return "editNote.id must be a non-empty string";
    const text = editRecord["text"];
    if (typeof text !== "string") return "editNote.text must be a string";
    editNote = { id: noteId, text };
  }
  const change: UpdateLinkChange = { id };
  if (url.value !== undefined) change.url = url.value;
  if (title.value !== undefined) change.title = title.value;
  if (tags.value !== undefined) change.tags = tags.value;
  if (list.value !== undefined) change.list = list.value;
  if (state.value !== undefined) change.state = state.value;
  if (addNote.value !== undefined) change.addNote = addNote.value;
  if (editNote !== undefined) change.editNote = editNote;
  if (removeNote.value !== undefined) change.removeNote = removeNote.value;
  return { op: "update", change };
};

/** Run a parsed links request against the hub and shape the host's answer. */
export const answerLinkRequest = async (hub: LinkHub, record: Record<string, unknown>): Promise<TaskAnswer> => {
  const request = parseLinkRequest(record);
  if (typeof request === "string") return { status: 400, body: { ok: false, message: request } };
  let result: unknown;
  if (request.op === "list") result = await hub.links();
  else if (request.op === "add") result = await hub.addLink({ ...request.change, by: "carlos", source: "carlos" });
  else if (request.op === "update") result = await hub.updateLink({ ...request.change, by: "carlos" });
  else if (request.op === "remove") result = await hub.removeLink(request.id);
  else result = await hub.linkCover(request.id);
  if (result instanceof HubRefusal) return { status: result.status, body: { ok: false, message: result.message } };
  if (typeof result === "string") {
    const down = result === HUB_NOT_RUNNING || result === HUB_DID_NOT_ANSWER;
    return { status: down ? 503 : 400, body: { ok: false, message: result } };
  }
  if (request.op === "cover") {
    const cover = recordOf(result);
    if (cover === null) return { status: 400, body: { ok: false, message: "the hub sent no cover" } };
    const data = cover["data"];
    const type = cover["type"];
    if (!(data instanceof Uint8Array) || typeof type !== "string") {
      return { status: 400, body: { ok: false, message: "the hub sent no cover" } };
    }
    if (data.byteLength > MAX_COVER_BYTES) {
      return { status: 400, body: { ok: false, message: "the cover is larger than 2 MB" } };
    }
    return { status: 200, body: { ok: true, type, data: Buffer.from(data).toString("base64") } };
  }
  const answer = recordOf(result);
  if (request.op === "list") return { status: 200, body: { ok: true, links: answer === null ? [] : listOf(answer["links"]) } };
  if (request.op === "remove") return { status: 200, body: { ok: true, id: request.id } };
  return { status: 200, body: { ok: true, link: result } };
};
