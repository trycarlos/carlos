/**
 * @file A scripted agent for the protocol tests: streams a little text, calls the first tool the
 * turn offered, waits for the host to answer it, then ends with done. A prompt containing "hang"
 * waits until cancelled; one containing "no-call" skips the tool.
 */
import type { AgentEvent, AgentSession, ToolResult } from "@lightstart/agents";
import type { AgentRequest, StartAgent } from "../sessions.ts";

/** One recorded tool call and the answer the host gave it. */
export interface RecordedCall {
  name: string;
  input: unknown;
  result: ToolResult;
}

class FakeSession implements AgentSession {
  readonly index: number;
  readonly request: AgentRequest;
  readonly prompts: string[] = [];
  readonly calls: RecordedCall[] = [];
  cancelled = false;
  closed = false;
  private release: (() => void) | null = null;

  constructor(index: number, request: AgentRequest) {
    this.index = index;
    this.request = request;
  }

  async *prompt(text: string): AsyncIterable<AgentEvent> {
    this.prompts.push(text);
    this.cancelled = false;
    yield { type: "text", text: "looking " };
    if (text.includes("hang")) {
      await new Promise<void>((resolve) => {
        this.release = resolve;
      });
      yield { type: "done", stop: "cancelled" };
      return;
    }
    if (text.includes("no-call")) {
      yield { type: "text", text: "nothing to do" };
      yield { type: "done", stop: "end_turn" };
      return;
    }
    const tool = this.request.tools[0];
    if (tool !== undefined) {
      const name = "mcp__phone__" + tool.name;
      const input = { level: 40 };
      const result = await this.request.callTool(name, input, new AbortController().signal);
      this.calls.push({ name, input, result });
      yield { type: "text", text: " " + result.text };
    }
    yield { type: "done", stop: "end_turn" };
  }

  cancel(): void {
    this.cancelled = true;
    const release = this.release;
    this.release = null;
    if (release !== null) release();
  }

  async close(): Promise<void> {
    this.closed = true;
    this.cancel();
  }
}

/** The scripted factory the protocol tests inject. */
export class FakeAgents {
  readonly sessions: FakeSession[] = [];

  readonly start: StartAgent = (request) => {
    const session = new FakeSession(this.sessions.length, request);
    this.sessions.push(session);
    return session;
  };
}

export type { FakeSession };
