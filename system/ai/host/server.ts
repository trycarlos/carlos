/**
 * @file The AI host's HTTP protocol: the v1 health and turn requests on 127.0.0.1 with a bearer
 * token, and the v2 pairing and sealed sessions for paired phones on the home network. The
 * agent-session factory is injected, so the protocol can be tested against a scripted agent.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { hostname } from "node:os";
import { recordOf, str } from "@lightstart/lib/json.ts";
import type { KeyPair } from "@carlos/pair";
import { LightcodeHub, answerLinkRequest, answerTaskRequest, type Hub } from "./lightcode-hub.ts";
import { answerSessionRequest } from "./session-ops.ts";
import { HostSessions, type StartAgent } from "./sessions.ts";
import { parseTools, parseTurn } from "./turn.ts";
import { SecureSessions } from "./secure.ts";
import type { PairingWindow, PhoneStore } from "./pairing.ts";

const MAX_BODY = 1_048_576;

/** The v2 services the host runs once it has its own key and the paired phones. */
export interface V2Options {
  /** The host's static key, shared by pairing and sessions. */
  hostKey: KeyPair;
  /** The paired phones. */
  phones: PhoneStore;
  /** The pairing window, opened with `--pair` or by the person. */
  pairing: PairingWindow;
  /** The host's name told to a paired phone (default the machine's host name). */
  hostName?: string;
  /** How long a v2 session may sit unused before it is forgotten (default ten minutes). */
  idleMs?: number;
  /** The host's internet address told to phones inside the sealed channel, or "". */
  internet?: string;
}

/** What `createHost` takes. */
export interface HostOptions {
  /** The bearer token every v1 request must present. */
  token: string;
  /** Starts one agent process. */
  start: StartAgent;
  /** The port (default 8765). */
  port?: number;
  /** The address to bind (default `127.0.0.1`; `0.0.0.0` for the home network). */
  bind?: string;
  /** How long a session may sit unused before it is closed (default ten minutes). */
  idleMs?: number;
  /** How long a tool call waits for the phone (default two minutes). */
  callTimeoutMs?: number;
  /** The MCP server's name, stripped from tool names (default `phone`). */
  serverName?: string;
  /** The name health reports (default the machine's host name). */
  name?: string;
  /** Pairing and encrypted sessions, when they are configured. */
  v2?: V2Options;
  /** The client for lightcode's hub (default one that reads `$LIGHTCODE_HOME` or `~/.lightcode`). */
  lightcodeHub?: Hub;
  /** Pretend every request comes from this address (tests over loopback). */
  sourceAddress?: string;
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

/** Whether a socket address is this computer: `127.0.0.1`, `::1`, or their IPv4-mapped form. */
export const isLoopback = (address: string | undefined): boolean => {
  if (address === undefined) return false;
  const plain = address.startsWith("::ffff:") ? address.slice("::ffff:".length) : address;
  return plain === "127.0.0.1" || plain === "::1";
};

const parseIPv4 = (address: string): number[] | null => {
  const parts = address.split(".");
  if (parts.length !== 4) return null;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    octets.push(value);
  }
  return octets;
};

const isPrivateIPv4 = (octets: number[]): boolean => {
  const [a, b] = octets;
  if (a === 127 || a === 10) return true;
  if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  return false;
};

/**
 * Whether an address is loopback or the home network: 127/8, ::1, 10/8, 172.16/12,
 * 192.168/16, 169.254/16, fc00::/7, fe80::/10 and IPv4-mapped forms of those.
 */
export const isHomeAddress = (address: string | undefined): boolean => {
  if (address === undefined) return false;
  const plain = address.toLowerCase().split("%")[0] ?? "";
  if (plain.startsWith("::ffff:")) {
    const mapped = plain.slice("::ffff:".length);
    const octets = parseIPv4(mapped);
    if (octets !== null) return isPrivateIPv4(octets);
    const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(mapped);
    if (hex === null) return false;
    const high = Number.parseInt(hex[1]!, 16);
    const low = Number.parseInt(hex[2]!, 16);
    return isPrivateIPv4([(high >> 8) & 0xff, high & 0xff, (low >> 8) & 0xff, low & 0xff]);
  }
  const octets = parseIPv4(plain);
  if (octets !== null) return isPrivateIPv4(octets);
  if (plain === "::1") return true;
  const first = plain.split(":")[0] ?? "";
  if (/^f[cd][0-9a-f]{2}$/.test(first)) return true;
  if (/^fe[89ab][0-9a-f]$/.test(first)) return true;
  return false;
};

const isPairingPath = (path: string): boolean => path === "/v2/pair" || path.startsWith("/v2/pair/");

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

const PAIRING_PATHS = new Set(["/v2/pair/1", "/v2/pair/2", "/v2/pair/3", "/v2/pair/qr", "/v2/pair/status"]);

/** Start the host (at `options.port`, or a port the system picks when it is 0). */
export const createHost = async (options: HostOptions): Promise<Host> => {
  const name = options.name ?? hostname();
  const sessions = new HostSessions({
    start: options.start,
    idleMs: options.idleMs,
    callTimeoutMs: options.callTimeoutMs,
    serverName: options.serverName,
    hostName: name,
  });
  const hub = options.lightcodeHub ?? new LightcodeHub();
  const v2 = options.v2;
  const secure =
    v2 === undefined
      ? undefined
      : new SecureSessions({
          hostKey: v2.hostKey,
          phones: v2.phones,
          sessions,
          hub,
          idleMs: v2.idleMs,
          hostName: name,
          internet: v2.internet,
        });

  const handleV2 = async (path: string, record: Record<string, unknown>, res: ServerResponse): Promise<void> => {
    if (v2 === undefined || secure === undefined) {
      fail(res, 404, "not found");
      return;
    }
    if (PAIRING_PATHS.has(path)) {
      const reply = await v2.pairing.handle(path, record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/session") {
      const reply = await secure.open(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/turn") {
      await secure.turn(record, res);
      return;
    }
    if (path === "/v2/result" || path === "/v2/cancel" || path === "/v2/close") {
      const reply =
        path === "/v2/result"
          ? await secure.result(record)
          : path === "/v2/cancel"
            ? await secure.cancel(record)
            : await secure.closeSession(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/tools") {
      const reply = await secure.tools(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/tasks") {
      const reply = await secure.tasks(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/links") {
      const reply = await secure.links(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/session-notices") {
      const reply = await secure.sessionNotices(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/sessions") {
      const reply = await secure.sessionsRequest(record);
      send(res, reply.status, reply.body);
      return;
    }
    if (path === "/v2/endpoints") {
      const reply = await secure.endpoints(record);
      send(res, reply.status, reply.body);
      return;
    }
    fail(res, 404, "not found");
  };

  const handle = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const origin = req.headers.origin;
    if (typeof origin === "string" && LOCAL_ORIGIN.test(origin)) {
      res.setHeader("access-control-allow-origin", origin);
      res.setHeader("vary", "origin");
    }
    const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    const source = options.sourceAddress ?? req.socket.remoteAddress;
    if (path.startsWith("/v1/") && !isLoopback(source)) {
      fail(res, 403, "v1 is only for this computer");
      return;
    }
    if (isPairingPath(path) && !isHomeAddress(source)) {
      fail(res, 403, "pairing is only on the home network");
      return;
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "600" });
      res.end();
      return;
    }
    if (path.startsWith("/v2/")) {
      if (req.method !== "POST") {
        fail(res, 405, "only POST");
        return;
      }
      const body = await readBody(req, res);
      if (body === null) return;
      const record = recordOf(body.value);
      if (record === null) {
        fail(res, 400, "the body is not a JSON object");
        return;
      }
      await handleV2(path, record, res);
      return;
    }
    if (req.headers.authorization !== "Bearer " + options.token) {
      fail(res, 401, "unauthorized");
      return;
    }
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
      if (path === "/v1/tools") {
        const tools = parseTools(record["tools"]);
        if (typeof tools === "string") {
          fail(res, 400, tools);
          return;
        }
        if (!(await sessions.updateTools(str(record["session"]), tools))) {
          fail(res, 404, "no such session");
          return;
        }
        send(res, 200, { ok: true });
        return;
      }
      if (path === "/v1/tasks") {
        const reply = await answerTaskRequest(hub, record);
        send(res, reply.status, reply.body);
        return;
      }
      if (path === "/v1/links") {
        const reply = await answerLinkRequest(hub, record);
        send(res, reply.status, reply.body);
        return;
      }
      if (path === "/v1/sessions") {
        const reply = await answerSessionRequest(hub, record, name);
        send(res, reply.status, reply.body);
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
    server.listen(options.port ?? 8765, options.bind ?? "127.0.0.1", () => {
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
      if (secure !== undefined) await secure.close();
    },
  };
};
