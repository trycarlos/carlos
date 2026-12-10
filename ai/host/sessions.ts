/**
 * @file The conversations the AI host keeps: one agent process per session id, one turn at a time,
 * the tool calls waiting for the phone's answers, and the idle time after which a session is
 * closed. A session keeps its process while the agent, its model, the tools and the system prompt
 * stay the same; a change starts a new process under the same id.
 */
import { randomUUID } from "node:crypto";
import type { ServerResponse } from "node:http";
import type { AgentSession, CallTool, Tool, ToolResult } from "@lightstart/agents";

/** The agents the host can run. */
export type AgentKind = "claude" | "opencode";

/** What one agent process is started with. */
export interface AgentRequest {
  agent: AgentKind;
  model?: string;
  tools: Tool[];
  callTool: CallTool;
  systemPrompt?: string;
}

/** Starts one agent process; injected so tests can use a scripted session. */
export type StartAgent = (request: AgentRequest) => AgentSession;

/** What one turn asks the agent to do and the tools it may use. */
export interface TurnSpec {
  agent: AgentKind;
  model?: string;
  tools: Tool[];
  systemPrompt?: string;
}

/** What `HostSessions` takes. */
export interface SessionsOptions {
  start: StartAgent;
  /** How long a session may sit unused before its process is closed (default ten minutes). */
  idleMs?: number;
  /** How long a tool call waits for the phone's answer (default two minutes). */
  callTimeoutMs?: number;
  /** The MCP server's name, stripped from the tool names the agent reports (default `phone`). */
  serverName?: string;
  /** The computer's name, told to the phone with each turn's session (default `this computer`). */
  hostName?: string;
}

/** One turn running on a session: the response it writes to, and whether it is over. */
interface Turn {
  session: Session;
  res: ServerResponse;
  ended: boolean;
  aborted: boolean;
}

/** A tool call waiting for the phone's answer. */
interface PendingCall {
  resolve(result: ToolResult): void;
}

const IDLE_MS = 600_000;
const CALL_TIMEOUT_MS = 120_000;

const toolSignature = (tools: Tool[]): string => JSON.stringify(tools.map((tool) => [tool.name, tool.inputSchema]));

/** `name` with the MCP prefix an agent added removed (`mcp__phone__x` or `phone_x` become `x`). */
const plainToolName = (name: string, serverName: string): string => {
  const mcp = "mcp__" + serverName + "__";
  if (name.startsWith(mcp)) return name.slice(mcp.length);
  if (name.startsWith(serverName + "_")) return name.slice(serverName.length + 1);
  if (name.startsWith("mcp__")) {
    const end = name.indexOf("__", 5);
    if (end >= 0) return name.slice(end + 2);
  }
  return name;
};

class Session {
  readonly id: string;
  spec: TurnSpec;
  agent: AgentSession | null = null;
  turn: Turn | null = null;
  readonly pending = new Map<string, PendingCall>();
  idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(id: string, spec: TurnSpec) {
    this.id = id;
    this.spec = spec;
  }

  matches(spec: TurnSpec): boolean {
    return (
      this.spec.agent === spec.agent &&
      (this.spec.model ?? "") === (spec.model ?? "") &&
      (this.spec.systemPrompt ?? "") === (spec.systemPrompt ?? "") &&
      toolSignature(this.spec.tools) === toolSignature(spec.tools)
    );
  }
}

/** The sessions, their turns, the calls waiting on the phone, and the idle timers. */
export class HostSessions {
  private readonly start: StartAgent;
  private readonly idleMs: number;
  private readonly callTimeoutMs: number;
  private readonly serverName: string;
  private readonly hostName: string;
  private readonly sessions = new Map<string, Session>();

  constructor(options: SessionsOptions) {
    this.start = options.start;
    this.idleMs = options.idleMs ?? IDLE_MS;
    this.callTimeoutMs = options.callTimeoutMs ?? CALL_TIMEOUT_MS;
    this.serverName = options.serverName ?? "phone";
    this.hostName = options.hostName ?? "this computer";
  }

  /**
   * The session a turn runs on: the named live one when it exists, a new random id otherwise. A
   * change of agent, model, tools or system prompt replaces its process; `busy` says a turn already
   * runs on it.
   */
  claim(spec: TurnSpec, sessionId?: string): { session: Session; busy: boolean } {
    const existing = sessionId === undefined ? undefined : this.sessions.get(sessionId);
    if (existing === undefined) return { session: this.create(randomUUID(), spec), busy: false };
    return this.resume(existing, spec);
  }

  /**
   * The session `id` a turn runs on, creating it under that id when it does not exist yet. The v2
   * protocol uses this so its session id is the conversation's.
   */
  claimAs(id: string, spec: TurnSpec): { session: Session; busy: boolean } {
    const existing = this.sessions.get(id);
    if (existing === undefined) return { session: this.create(id, spec), busy: false };
    return this.resume(existing, spec);
  }

  private create(id: string, spec: TurnSpec): Session {
    const session = new Session(id, spec);
    session.agent = this.spawn(session);
    this.sessions.set(session.id, session);
    return session;
  }

  private resume(session: Session, spec: TurnSpec): { session: Session; busy: boolean } {
    if (session.turn !== null) return { session, busy: true };
    if (!session.matches(spec)) this.replace(session, spec);
    return { session, busy: false };
  }

  /** Stream `text`'s turn to `res`, starting with the session and ending with done or error. */
  beginTurn(session: Session, res: ServerResponse, text: string): void {
    const turn: Turn = { session, res, ended: false, aborted: false };
    session.turn = turn;
    this.clearIdle(session);
    res.writeHead(200, {
      "content-type": "application/x-ndjson",
      "cache-control": "no-store",
      connection: "keep-alive",
    });
    if (typeof res.flushHeaders === "function") res.flushHeaders();
    this.write(turn, { type: "session", session: session.id, host: this.hostName });
    res.on("close", () => {
      if (!turn.ended) this.cancelTurn(turn);
    });
    void this.run(turn, text);
  }

  /** Release the call `id` on `sessionId` with the phone's answer; false when none waits. */
  answer(sessionId: string, id: string, text: string, isError: boolean): boolean {
    const session = this.sessions.get(sessionId);
    if (session === undefined) return false;
    const call = session.pending.get(id);
    if (call === undefined) return false;
    session.pending.delete(id);
    call.resolve({ text, isError });
    return true;
  }

  /** Cancel the turn running on `sessionId`, if one is. */
  cancel(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session === undefined || session.turn === null) return;
    this.settle(session, { text: "The turn was cancelled", isError: true });
    session.agent?.cancel();
  }

  /** End the agent process of `sessionId` and forget it. */
  async closeSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session === undefined) return;
    this.sessions.delete(sessionId);
    this.clearIdle(session);
    if (session.turn !== null) this.finish(session.turn, { type: "done", stop: "cancelled" });
    this.settle(session, { text: "The session was closed", isError: true });
    const agent = session.agent;
    session.agent = null;
    if (agent !== null) await agent.close();
  }

  /** End every session the host still holds. */
  async close(): Promise<void> {
    const ids = [...this.sessions.keys()];
    await Promise.all(ids.map((id) => this.closeSession(id)));
  }

  private spawn(session: Session): AgentSession {
    return this.start({
      agent: session.spec.agent,
      model: session.spec.model,
      tools: session.spec.tools,
      systemPrompt: session.spec.systemPrompt,
      callTool: this.callToolFor(session),
    });
  }

  private replace(session: Session, spec: TurnSpec): void {
    session.spec = spec;
    const old = session.agent;
    session.agent = this.spawn(session);
    if (old !== null) void old.close();
  }

  private callToolFor(session: Session): CallTool {
    return async (name, input, signal) => {
      const turn = session.turn;
      if (turn === null || turn.ended) return { text: "No turn is waiting for a tool call", isError: true };
      const id = randomUUID();
      this.write(turn, { type: "call", id, name: plainToolName(name, this.serverName), input });
      return this.awaitCall(session, id, signal);
    };
  }

  private awaitCall(session: Session, id: string, signal: AbortSignal): Promise<ToolResult> {
    return new Promise<ToolResult>((resolve) => {
      let done = false;
      const finish = (result: ToolResult): void => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        session.pending.delete(id);
        resolve(result);
      };
      const abort = (): void => finish({ text: "The tool call was cancelled", isError: true });
      const timer = setTimeout(() => finish({ text: "The phone did not answer", isError: true }), this.callTimeoutMs);
      timer.unref();
      if (signal.aborted) {
        finish({ text: "The tool call was cancelled", isError: true });
        return;
      }
      signal.addEventListener("abort", abort, { once: true });
      session.pending.set(id, { resolve: finish });
    });
  }

  private settle(session: Session, result: ToolResult): void {
    for (const [id, call] of [...session.pending]) {
      session.pending.delete(id);
      call.resolve(result);
    }
  }

  private async run(turn: Turn, text: string): Promise<void> {
    const agent = turn.session.agent;
    if (agent === null) {
      this.finish(turn, { type: "error", message: "the session has no agent" });
      return;
    }
    try {
      for await (const event of agent.prompt(text)) {
        if (turn.ended) break;
        if (event.type === "text") {
          this.write(turn, { type: "text", text: event.text });
        } else if (event.type === "tool") {
          this.write(turn, { type: "tool", id: event.id, name: event.name, input: event.input });
        } else if (event.type === "tool-result") {
          this.write(turn, { type: "tool-result", id: event.id, text: event.text, isError: event.isError });
        } else if (event.type === "done") {
          this.finish(turn, { type: "done", stop: event.stop });
          break;
        } else if (event.type === "error") {
          this.finish(turn, { type: "error", message: event.message });
          break;
        }
      }
    } catch (error: unknown) {
      if (!turn.ended) this.finish(turn, { type: "error", message: error instanceof Error ? error.message : String(error) });
      return;
    }
    if (!turn.ended) this.finish(turn, { type: "done", stop: "end_turn" });
  }

  private write(turn: Turn, value: unknown): void {
    if (turn.ended || turn.aborted) return;
    turn.res.write(JSON.stringify(value) + "\n");
  }

  private finish(turn: Turn, event: { type: "done"; stop: string } | { type: "error"; message: string }): void {
    if (turn.ended) return;
    turn.ended = true;
    if (!turn.aborted) {
      turn.res.write(JSON.stringify(event) + "\n");
      turn.res.end();
    }
    this.endTurn(turn);
  }

  private cancelTurn(turn: Turn): void {
    if (turn.ended) return;
    turn.aborted = true;
    turn.ended = true;
    this.settle(turn.session, { text: "The turn was cancelled", isError: true });
    turn.session.agent?.cancel();
    this.endTurn(turn);
  }

  private endTurn(turn: Turn): void {
    const session = turn.session;
    if (session.turn === turn) session.turn = null;
    this.scheduleIdle(session);
  }

  private scheduleIdle(session: Session): void {
    this.clearIdle(session);
    if (!this.sessions.has(session.id)) return;
    session.idleTimer = setTimeout(() => {
      session.idleTimer = null;
      if (session.turn !== null) {
        this.scheduleIdle(session);
        return;
      }
      this.sessions.delete(session.id);
      const agent = session.agent;
      session.agent = null;
      if (agent !== null) void agent.close();
    }, this.idleMs);
    session.idleTimer.unref();
  }

  private clearIdle(session: Session): void {
    if (session.idleTimer !== null) {
      clearTimeout(session.idleTimer);
      session.idleTimer = null;
    }
  }
}
