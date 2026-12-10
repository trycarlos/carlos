/**
 * @file The AI host's HTTP protocol on 127.0.0.1: health, one streaming turn per request, the
 * phone's answers to tool calls, cancel and close. Every request carries the bearer token. The
 * agent-session factory is injected, so the protocol can be tested against a scripted agent.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { hostname } from "node:os";
import { recordOf, str } from "@lightstart/lib/json.ts";
import { HostSessions, type AgentKind, type StartAgent, type TurnSpec } from "./sessions.ts";

const MAX_BODY = 1_048_576;

/** What `createHost` takes. */
export interface HostOptions {
  /** The bearer token every request must present. */
  token: string;
  /** Starts one agent process. */
  start: StartAgent;
  /** The port on 127.0.0.1 (default 8765). */
  port?: number;
  /** How long a session may sit unused before it is closed (default ten minutes). */
  idleMs?: number;
  /** How long a tool call waits for the phone (default two minutes). */
  callTimeoutMs?: number;
  /** The MCP server's name, stripped from tool names (default `phone`). */
  serverName?: string;
  /** The name health reports (default the machine's host name). */
  name?: string;
}

/** A running host: the address it listens on and a close. */
export interface Host {
  /** The port it listens on. */
  port: number;
  /** Its address (`http://127.0.0.1:<port>`). */
  url: string;
  /** Stop listening, end the turns and close the agents. */
  close(): Promise<void>;
}

/** One parsed turn request: its spec, the text, and the session it names. */
interface TurnRequest {
  spec: TurnSpec;
  text: string;
  session?: string;
}

const send = (res: ServerResponse, status: number, value: unknown): void => {
  if (res.headersSent) {
    res.end();
    return;
  }
  const body = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "content-length": Buffer.byteLength(body) });
  res.end(body);
};

/** A page on this computer (the demo in a tab, served by `light serve`) may call the host; no other origin may. */
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const fail = (res: ServerResponse, status: number, message: string): void => send(res, status, { ok: false, message });

const readBody = (req: IncomingMessage, res: ServerResponse): Promise<{ value: unknown } | null> =>
  new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let tooLarge = false;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) {
        fail(res, 413, "the body is larger than 1 MB");
        resolve(null);
        return;
      }
      try {
        resolve({ value: JSON.parse(Buffer.concat(chunks).toString("utf8")) });
      } catch {
        fail(res, 400, "the body is not JSON");
        resolve(null);
      }
    });
    req.on("error", () => {
      fail(res, 400, "the body could not be read");
      resolve(null);
    });
  });

const parseTurn = (body: Record<string, unknown>): TurnRequest | string => {
  const agent = str(body["agent"]);
  if (agent !== "claude" && agent !== "opencode") return 'agent must be "claude" or "opencode"';
  if (typeof body["text"] !== "string") return "text must be a string";
  const rawTools = body["tools"];
  if (!Array.isArray(rawTools)) return "tools must be a list";
  const tools: TurnSpec["tools"] = [];
  for (const item of rawTools) {
    const tool = recordOf(item);
    if (tool === null) return "a tool must be an object";
    const name = str(tool["name"]);
    if (name.length === 0) return "a tool needs a name";
    const description = str(tool["description"]);
    const inputSchema = recordOf(tool["inputSchema"]);
    tools.push({ name, description, inputSchema: inputSchema ?? { type: "object", properties: {} } });
  }
  const model = typeof body["model"] === "string" && body["model"].length > 0 ? body["model"] : undefined;
  const systemPrompt = typeof body["system"] === "string" && body["system"].length > 0 ? body["system"] : undefined;
  const session = typeof body["session"] === "string" && body["session"].length > 0 ? body["session"] : undefined;
  const spec: TurnSpec = { agent: agent as AgentKind, model, tools, systemPrompt };
  return { spec, text: body["text"], session };
};

/** Start the host on 127.0.0.1 (at `options.port`, or a port the system picks when it is 0). */
export const createHost = async (options: HostOptions): Promise<Host> => {
  const name = options.name ?? hostname();
  const sessions = new HostSessions({
    start: options.start,
    idleMs: options.idleMs,
    callTimeoutMs: options.callTimeoutMs,
    serverName: options.serverName,
    hostName: name,
  });

  const handle = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const origin = req.headers.origin;
    if (typeof origin === "string" && LOCAL_ORIGIN.test(origin)) {
      res.setHeader("access-control-allow-origin", origin);
      res.setHeader("vary", "origin");
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "600" });
      res.end();
      return;
    }
    if (req.headers.authorization !== "Bearer " + options.token) {
      fail(res, 401, "unauthorized");
      return;
    }
    const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    if (req.method === "GET" && path === "/v1/health") {
      send(res, 200, { ok: true, name, agents: ["claude", "opencode"] });
      return;
    }
    if (req.method !== "POST") {
      fail(res, 405, "only POST");
      return;
    }
    const body = await readBody(req, res);
    if (body === null) return;
    const record = recordOf(body.value);
    if (record !== null) {
      if (path === "/v1/turn") {
        turn(record, res);
        return;
      }
      if (path === "/v1/result") {
        result(record, res);
        return;
      }
      if (path === "/v1/cancel") {
        sessions.cancel(str(record["session"]));
        send(res, 200, { ok: true });
        return;
      }
      if (path === "/v1/close") {
        await sessions.closeSession(str(record["session"]));
        send(res, 200, { ok: true });
        return;
      }
    } else {
      fail(res, 400, "the body is not a JSON object");
      return;
    }
    fail(res, 404, "not found");
  };

  const turn = (record: Record<string, unknown>, res: ServerResponse): void => {
    const parsed = parseTurn(record);
    if (typeof parsed === "string") {
      fail(res, 400, parsed);
      return;
    }
    const claimed = sessions.claim(parsed.spec, parsed.session);
    if (claimed.busy) {
      fail(res, 409, "a turn is already running in this session");
      return;
    }
    sessions.beginTurn(claimed.session, res, parsed.text);
  };

  const result = (record: Record<string, unknown>, res: ServerResponse): void => {
    const text = typeof record["text"] === "string" ? record["text"] : "";
    const isError = record["isError"] === true;
    if (!sessions.answer(str(record["session"]), str(record["id"]), text, isError)) {
      fail(res, 404, "no such call is waiting");
      return;
    }
    send(res, 200, { ok: true });
  };

  const server: Server = createServer((req, res) => {
    void handle(req, res).catch((error: unknown) => {
      if (!res.headersSent) fail(res, 500, error instanceof Error ? error.message : "the host failed");
      else res.end();
    });
  });

  const port = await new Promise<number>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? 8765, "127.0.0.1", () => {
      const address = server.address();
      resolve(address !== null && typeof address === "object" ? address.port : 0);
    });
  });

  return {
    port,
    url: "http://127.0.0.1:" + String(port),
    async close(): Promise<void> {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await sessions.close();
    },
  };
};
