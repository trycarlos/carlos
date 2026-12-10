/**
 * @file hostModel against a fake AI host speaking the NDJSON protocol on a real socket.
 */
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import { describe, it } from "node:test";
import { hostModel } from "../models.ts";
import type { ModelEvent } from "../models.ts";
import { SYSTEM_PROMPT } from "../models.ts";
import { toolNamed } from "../tools.ts";
import type { Tool } from "../tools.ts";

const bodyOf = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
};

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const tool = (name: string): Tool => {
  const found = toolNamed(name);
  assert.ok(found);
  return found;
};

const closeServer = async (server: ReturnType<typeof createServer>): Promise<void> => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
};

describe("hostModel", () => {
  it("streams the host's turn, relays its call and keeps the session", async () => {
    let authorization = "";
    let turnBody: Record<string, unknown> = {};
    let resultBody: Record<string, unknown> = {};
    let closeBody: Record<string, unknown> = {};
    let announceResult: (() => void) | undefined;
    const resultSeen = new Promise<void>((resolve) => {
      announceResult = resolve;
    });
    const server = createServer(async (request, response) => {
      const body = await bodyOf(request);
      if (request.url === "/v1/turn") {
        authorization = String(request.headers.authorization ?? "");
        turnBody = recordOf(JSON.parse(body));
        response.writeHead(200, { "content-type": "application/x-ndjson" });
        response.write(JSON.stringify({ type: "session", session: "s1" }) + "\n");
        response.write(JSON.stringify({ type: "text", text: "Hello " }) + "\n");
        response.write(JSON.stringify({ type: "call", id: "c1", name: "set_brightness", input: { level: 50 } }) + "\n");
        await resultSeen;
        response.write(JSON.stringify({ type: "text", text: "Done" }) + "\n");
        response.write(JSON.stringify({ type: "done", stop: "end" }) + "\n");
        response.end();
        return;
      }
      if (request.url === "/v1/result") {
        resultBody = recordOf(JSON.parse(body));
        announceResult?.();
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ ok: true }));
        return;
      }
      if (request.url === "/v1/close") {
        closeBody = recordOf(JSON.parse(body));
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ ok: true }));
        return;
      }
      response.writeHead(404);
      response.end();
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address !== null && typeof address !== "string");
    try {
      const model = hostModel({ url: `http://127.0.0.1:${address.port}`, token: "secret", agent: "claude", fetch: globalThis.fetch });
      const events: ModelEvent[] = [];
      for await (const event of model.turn("brighter", [tool("set_brightness")], async () => ({ text: "Brightness set to 50%." }))) {
        events.push(event);
      }
      assert.deepEqual(events.map((event) => event.type), ["text", "text", "done"]);
      assert.equal(events[0]?.type === "text" ? events[0].text : "", "Hello ");
      assert.equal(events[1]?.type === "text" ? events[1].text : "", "Done");
      assert.equal(authorization, "Bearer secret");
      assert.equal(turnBody["agent"], "claude");
      assert.equal(turnBody["text"], "brighter");
      assert.equal(turnBody["system"], SYSTEM_PROMPT);
      assert.equal(turnBody["session"], undefined, "the first turn opens a session");
      const sentTools = Array.isArray(turnBody["tools"]) ? turnBody["tools"] : [];
      assert.equal(recordOf(sentTools[0])["name"], "set_brightness");
      assert.deepEqual(resultBody, { session: "s1", id: "c1", text: "Brightness set to 50%.", isError: false });
      await model.close?.();
      assert.deepEqual(closeBody, { session: "s1" });
    } finally {
      await closeServer(server);
    }
  });

  it("resumes the session the host named on the next turn", async () => {
    const sessions: unknown[] = [];
    const server = createServer(async (request, response) => {
      const body = recordOf(JSON.parse(await bodyOf(request)));
      if (request.url === "/v1/turn") {
        sessions.push(body["session"]);
        response.writeHead(200, { "content-type": "application/x-ndjson" });
        response.write(JSON.stringify({ type: "session", session: "kept" }) + "\n");
        response.write(JSON.stringify({ type: "done", stop: "end" }) + "\n");
        response.end();
        return;
      }
      response.writeHead(404);
      response.end();
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address !== null && typeof address !== "string");
    try {
      const model = hostModel({ url: `http://127.0.0.1:${address.port}`, token: "t", agent: "opencode", fetch: globalThis.fetch });
      for await (const _event of model.turn("one", [], async () => ({ text: "" }))) {
        // drain
      }
      for await (const _event of model.turn("two", [], async () => ({ text: "" }))) {
        // drain
      }
      assert.deepEqual(sessions, [undefined, "kept"]);
    } finally {
      await closeServer(server);
    }
  });
});
