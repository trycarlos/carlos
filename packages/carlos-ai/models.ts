/**
 * @file The models Carlos can think with, behind one interface: `turn(text, tools, runTool)`
 * streams text, asks the loop to run each tool call, and ends. `hostModel` drives an agent on the
 * AI host over its NDJSON protocol; `chatModel` drives an OpenAI-style chat endpoint and runs the
 * tool loop here, on the phone. Both only propose calls: the loop and its gate decide what runs.
 */
import { decodeBase64, encodeBase64, sessionInitiator } from "@carlos/pair";
import type { Bytes, KeyPair, MessageChannel, Session } from "@carlos/pair";
import type { Tool, ToolOutcome } from "./tools.ts";

/** What a model streams to the loop. */
export type ModelEvent = { type: "text"; text: string } | { type: "done" } | { type: "error"; message: string };

/** The loop's way to run a tool the model proposed. */
export type RunTool = (name: string, input: unknown) => Promise<ToolOutcome>;

/** Anything with Carlos's `turn`, so the same loop drives every model. */
export interface Model {
  /** Who answered, for the sheet ("Claude on alans-laptop", "DeepSeek", "Qwen 0.6B on this phone"). */
  readonly answeredBy: string;
  turn(text: string, tools: Tool[], runTool: RunTool): AsyncIterable<ModelEvent>;
  /** End the conversation, when the model keeps one. */
  close?(): Promise<void>;
}

/** Carlos's system prompt, the same whatever model answers. */
export const SYSTEM_PROMPT =
  "You are Carlos, the assistant on carlOS, a Linux phone. You act only through the tools you are " +
  "given; never claim to have done something no tool did. Answer in one or two short sentences, in " +
  "the language the person spoke. A tool that needs the PIN or the person's confirmation is the " +
  "phone's rule, not yours: propose the call and let the phone ask.";

/** The injected fetch, the browser's and node's own. */
export type Fetch = typeof fetch;

/** The pieces the AI host needs. */
export interface HostModelOptions {
  /** The host's base address, e.g. "http://127.0.0.1:8765". */
  url: string;
  /** The pairing's bearer token; never stored here. */
  token: string;
  /** Which agent on the host answers. */
  agent: "claude" | "opencode";
  /** The agent's model, when one is chosen. */
  model?: string;
  /** The name the sheet shows; derived from the agent when absent. */
  answeredBy?: string;
  /** A session to resume; the model keeps the host's session across turns either way. */
  session?: string;
  fetch: Fetch;
}

/** The pieces a paired AI host needs: its address and the two static keys, never a token. */
export interface PairedHostModelOptions {
  /** The host's base address, as the person typed it when pairing. */
  url: string;
  /** The id the host gave this phone at pairing. */
  phoneId: string;
  /** The phone's static X25519 key pair; its private key may be non-extractable. */
  staticKey: KeyPair;
  /** The host's static public key, base64, as pairing kept it. */
  hostKey: string;
  /** Which agent on the host answers. */
  agent: "claude" | "opencode";
  /** The agent's model, when one is chosen. */
  model?: string;
  /** The name the sheet shows; derived from the agent when absent. */
  /** The paired computer's name, as the pairing gave it, for the sheet's "answered by". */
  hostName?: string;
  answeredBy?: string;
  fetch: Fetch;
}

/** The pieces a chat endpoint needs. */
export interface ChatModelOptions {
  /** The endpoint's base address, e.g. "http://127.0.0.1:8080". */
  url: string;
  /** The API key, when the endpoint wants one; it stays on the phone or host. */
  apiKey?: string;
  /** The model's name, as the endpoint knows it. */
  model: string;
  /** The name the sheet shows; the model's name when absent. */
  answeredBy?: string;
  /** Words added to the system prompt for this model, such as Qwen 3's `/no_think`. */
  systemSuffix?: string;
  fetch: Fetch;
}

/** The text without a reasoning model's `<think>` blocks, which are not the answer. */
const withoutThinking = (text: string): string => text.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();

/** A record when the value is a plain object, {} otherwise. */
const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const endpoint = (base: string, path: string): string => base.replace(/\/+$/, "") + path;

/** The tool's wire shape, without what the model must not see. */
const wireTool = (tool: Tool): { name: string; description: string; inputSchema: unknown } => ({
  name: tool.name,
  description: tool.description,
  inputSchema: tool.inputSchema,
});

interface ByteReader {
  read(): Promise<{ done: boolean; value?: Uint8Array }>;
}

interface ByteStream {
  getReader(): ByteReader;
}

/** The NDJSON lines of a streamed body, as they arrive. */
const streamLines = async function* (body: ByteStream): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: true });
    for (;;) {
      const newline = buffer.indexOf("\n");
      if (newline < 0) break;
      yield buffer.slice(0, newline);
      buffer = buffer.slice(newline + 1);
    }
  }
  buffer += decoder.decode();
  if (buffer.length > 0) yield buffer;
};

/** The AI host's client: one session across turns, its calls relayed to the phone's loop. */
export const hostModel = (options: HostModelOptions): Model => {
  let session = options.session;
  let hostName = "your computer";
  const agentName = options.agent === "claude" ? "Claude" : options.model ?? "DeepSeek";

  const post = async (path: string, body: unknown): Promise<unknown> => {
    const response = await options.fetch(endpoint(options.url, path), {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${options.token}` },
      body: JSON.stringify(body),
    });
    return response.json();
  };

  return {
    get answeredBy() {
      return options.answeredBy ?? `${agentName} on ${hostName}`;
    },
    async *turn(text, tools, runTool) {
      let response: Response;
      try {
        response = await options.fetch(endpoint(options.url, "/v1/turn"), {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${options.token}` },
          body: JSON.stringify({
            ...(session === undefined ? {} : { session }),
            agent: options.agent,
            ...(options.model === undefined ? {} : { model: options.model }),
            text,
            tools: tools.map(wireTool),
            system: SYSTEM_PROMPT,
          }),
        });
      } catch (error) {
        yield { type: "error", message: `The AI host could not be reached: ${error instanceof Error ? error.message : String(error)}` };
        return;
      }
      if (!response.ok) {
        yield { type: "error", message: `The AI host answered ${response.status}.` };
        return;
      }
      if (response.body === null) {
        yield { type: "error", message: "The AI host sent no answer." };
        return;
      }
      let ended = false;
      for await (const line of streamLines(response.body as unknown as ByteStream)) {
        if (line.trim().length === 0) continue;
        let parsed: unknown;
        try {
          parsed = JSON.parse(line);
        } catch {
          continue;
        }
        const event = recordOf(parsed);
        const type = event["type"];
        if (type === "session") {
          if (typeof event["session"] === "string") session = event["session"];
          if (typeof event["host"] === "string" && event["host"].length > 0) hostName = event["host"];
        } else if (type === "text") {
          if (typeof event["text"] === "string") yield { type: "text", text: event["text"] };
        } else if (type === "call") {
          const id = typeof event["id"] === "string" ? event["id"] : "";
          const name = typeof event["name"] === "string" ? event["name"] : "";
          const outcome = await runTool(name, event["input"]);
          try {
            await post("/v1/result", { session: session ?? "", id, text: outcome.text, isError: outcome.isError === true });
          } catch (error) {
            yield { type: "error", message: `The AI host could not take the result: ${error instanceof Error ? error.message : String(error)}` };
            return;
          }
        } else if (type === "error") {
          ended = true;
          yield { type: "error", message: typeof event["message"] === "string" ? event["message"] : "The AI host failed." };
        } else if (type === "done") {
          ended = true;
          yield { type: "done" };
        }
      }
      if (!ended) yield { type: "done" };
    },
    async close() {
      const ending = session;
      session = undefined;
      if (ending !== undefined) await post("/v1/close", { session: ending });
    },
  };
};

interface OpenedSession {
  id: string;
  session: Session;
}

/**
 * The AI host's paired client: a Noise KK session, opened lazily and kept across turns, whose turn
 * body, stream lines and tool results are sealed. A session the host forgot is reopened once and
 * the turn retried; nothing but the paired keys authenticates it.
 */
export const pairedHostModel = (options: PairedHostModelOptions): Model => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const remoteStatic = decodeBase64(options.hostKey);
  const agentName = options.agent === "claude" ? "Claude" : options.model ?? "DeepSeek";
  let active: OpenedSession | undefined;
  let hostName = options.hostName ?? "your computer";

  const openSession = async (): Promise<OpenedSession> => {
    let deliverFirst: ((message: Bytes) => void) | undefined;
    const first = new Promise<Bytes>((resolve) => {
      deliverFirst = resolve;
    });
    let deliverResponse: ((message: Bytes) => void) | undefined;
    let failResponse: ((error: Error) => void) | undefined;
    const responseMessage = new Promise<Bytes>((resolve, reject) => {
      deliverResponse = resolve;
      failResponse = reject;
    });
    const channel: MessageChannel = {
      async send(message) {
        deliverFirst?.(message.slice());
      },
      receive() {
        return responseMessage;
      },
    };
    const run = sessionInitiator(options.staticKey, remoteStatic, channel, options.phoneId);
    const message1 = await first;
    let response: Response;
    let answer: Record<string, unknown> = {};
    try {
      response = await options.fetch(endpoint(options.url, "/v2/session"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ m: encodeBase64(message1) }),
      });
      try {
        answer = recordOf(await response.json());
      } catch {
        answer = {};
      }
    } catch (error) {
      const reason = error instanceof Error ? error : new Error(String(error));
      failResponse?.(reason);
      await run.catch(() => undefined);
      throw new Error(`The AI host could not be reached: ${reason.message}`);
    }
    if (!response.ok || typeof answer["session"] !== "string" || typeof answer["m"] !== "string") {
      const message = typeof answer["message"] === "string" ? answer["message"] : `The AI host answered ${response.status}.`;
      failResponse?.(new Error(message));
      await run.catch(() => undefined);
      throw new Error(message);
    }
    deliverResponse?.(decodeBase64(answer["m"]));
    const session = await run;
    return { id: answer["session"], session };
  };

  const postSession = async (path: string, opened: OpenedSession, plaintext: string): Promise<Record<string, unknown>> => {
    const sealed = await opened.session.send.seal(encoder.encode(plaintext));
    const response = await options.fetch(endpoint(options.url, path), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: opened.id, m: encodeBase64(sealed) }),
    });
    let answer: Record<string, unknown> = {};
    try {
      answer = recordOf(await response.json());
    } catch {
      answer = {};
    }
    if (!response.ok) {
      throw new Error(typeof answer["message"] === "string" ? answer["message"] : `The AI host answered ${response.status}.`);
    }
    return answer;
  };

  return {
    get answeredBy() {
      return options.answeredBy ?? `${agentName} on ${hostName}`;
    },
    async *turn(text, tools, runTool) {
      let retried = false;
      for (;;) {
        let opened = active;
        if (opened === undefined) {
          try {
            opened = await openSession();
          } catch (error) {
            yield { type: "error", message: error instanceof Error ? error.message : String(error) };
            return;
          }
          active = opened;
        }
        const body = {
          agent: options.agent,
          ...(options.model === undefined ? {} : { model: options.model }),
          text,
          tools: tools.map(wireTool),
          system: SYSTEM_PROMPT,
        };
        let sealed: Bytes;
        try {
          sealed = await opened.session.send.seal(encoder.encode(JSON.stringify(body)));
        } catch (error) {
          yield { type: "error", message: `The AI host could not be reached: ${error instanceof Error ? error.message : String(error)}` };
          return;
        }
        let response: Response;
        try {
          response = await options.fetch(endpoint(options.url, "/v2/turn"), {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ session: opened.id, m: encodeBase64(sealed) }),
          });
        } catch (error) {
          yield { type: "error", message: `The AI host could not be reached: ${error instanceof Error ? error.message : String(error)}` };
          return;
        }
        if ((response.status === 400 || response.status === 403 || response.status === 404) && !retried) {
          retried = true;
          active = undefined;
          try {
            await response.body?.cancel();
          } catch {
            // The answer is being dropped anyway.
          }
          continue;
        }
        if (!response.ok) {
          yield { type: "error", message: `The AI host answered ${response.status}.` };
          return;
        }
        if (response.body === null) {
          yield { type: "error", message: "The AI host sent no answer." };
          return;
        }
        let ended = false;
        for await (const line of streamLines(response.body as unknown as ByteStream)) {
          if (line.trim().length === 0) continue;
          let parsed: unknown;
          try {
            parsed = JSON.parse(line);
          } catch {
            ended = true;
            yield { type: "error", message: "The AI host sent a line that is not JSON." };
            return;
          }
          const message = recordOf(parsed)["m"];
          if (typeof message !== "string") {
            ended = true;
            yield { type: "error", message: "The AI host sent a line without a message." };
            return;
          }
          let plain: Bytes;
          try {
            plain = await opened.session.receive.open(decodeBase64(message));
          } catch {
            ended = true;
            yield { type: "error", message: "The AI host's line could not be opened." };
            return;
          }
          let event: Record<string, unknown>;
          try {
            event = recordOf(JSON.parse(decoder.decode(plain)));
          } catch {
            ended = true;
            yield { type: "error", message: "The AI host's line is not an event." };
            return;
          }
          const type = event["type"];
          if (type === "session") {
            if (typeof event["host"] === "string" && event["host"].length > 0) hostName = event["host"];
          } else if (type === "text") {
            if (typeof event["text"] === "string") yield { type: "text", text: event["text"] };
          } else if (type === "call") {
            const id = typeof event["id"] === "string" ? event["id"] : "";
            const name = typeof event["name"] === "string" ? event["name"] : "";
            const outcome = await runTool(name, event["input"]);
            try {
              const answer = await postSession("/v2/result", opened, JSON.stringify({ id, text: outcome.text, isError: outcome.isError === true }));
              if (typeof answer["m"] === "string") await opened.session.receive.open(decodeBase64(answer["m"]));
            } catch (error) {
              yield { type: "error", message: `The AI host could not take the result: ${error instanceof Error ? error.message : String(error)}` };
              return;
            }
          } else if (type === "error") {
            ended = true;
            yield { type: "error", message: typeof event["message"] === "string" ? event["message"] : "The AI host failed." };
          } else if (type === "done") {
            ended = true;
            yield { type: "done" };
          }
        }
        if (!ended) yield { type: "done" };
        return;
      }
    },
    async close() {
      const ending = active;
      active = undefined;
      if (ending === undefined) return;
      try {
        const answer = await postSession("/v2/close", ending, "close");
        if (typeof answer["m"] === "string") await ending.session.receive.open(decodeBase64(answer["m"]));
      } catch {
        // Forgetting the session is enough; a host that is gone has nothing to close.
      }
    },
  };
};

interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: unknown;
  tool_call_id?: string;
}

/** The round limit, so a model that keeps calling tools cannot run forever. */
const MAX_ROUNDS = 8;

/** The chat endpoint's client: it runs the tool loop here, at most eight rounds a turn. */
export const chatModel = (options: ChatModelOptions): Model => ({
  answeredBy: options.answeredBy ?? options.model,
  async *turn(text, tools, runTool) {
    const messages: ChatMessage[] = [
      { role: "system", content: options.systemSuffix === undefined ? SYSTEM_PROMPT : `${SYSTEM_PROMPT} ${options.systemSuffix}` },
      { role: "user", content: text },
    ];
    const wireTools = tools.map((tool) => ({ type: "function", function: { name: tool.name, description: tool.description, parameters: tool.inputSchema } }));
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      let response: Response;
      try {
        response = await options.fetch(endpoint(options.url, "/chat/completions"), {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(options.apiKey === undefined ? {} : { authorization: `Bearer ${options.apiKey}` }),
          },
          body: JSON.stringify({ model: options.model, messages, tools: wireTools, stream: false }),
        });
      } catch (error) {
        yield { type: "error", message: `The chat endpoint could not be reached: ${error instanceof Error ? error.message : String(error)}` };
        return;
      }
      if (!response.ok) {
        yield { type: "error", message: `The chat endpoint answered ${response.status}.` };
        return;
      }
      const answer = recordOf(await response.json());
      const choices = Array.isArray(answer["choices"]) ? answer["choices"] : [];
      const message = recordOf(recordOf(choices[0])["message"]);
      const content = typeof message["content"] === "string" ? withoutThinking(message["content"]) : null;
      const calls = Array.isArray(message["tool_calls"]) ? message["tool_calls"] : [];
      if (calls.length === 0) {
        if (content !== null && content.length > 0) yield { type: "text", text: content };
        yield { type: "done" };
        return;
      }
      if (content !== null && content.length > 0) yield { type: "text", text: content };
      messages.push({ role: "assistant", content, tool_calls: calls });
      for (const entry of calls) {
        const call = recordOf(entry);
        const id = typeof call["id"] === "string" ? call["id"] : "";
        const name = typeof recordOf(call["function"])["name"] === "string" ? (recordOf(call["function"])["name"] as string) : "";
        const raw = recordOf(call["function"])["arguments"];
        let input: unknown;
        if (typeof raw === "string") {
          try {
            input = JSON.parse(raw);
          } catch {
            input = undefined;
          }
        } else {
          input = raw;
        }
        const outcome = await runTool(name, input);
        messages.push({ role: "tool", tool_call_id: id, content: outcome.text });
      }
    }
    yield { type: "error", message: "The model kept calling tools; the turn stopped." };
  },
});
