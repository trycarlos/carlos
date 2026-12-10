/**
 * @file chatModel against a fake OpenAI-style chat endpoint: one tool call, then the answer.
 */
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import { describe, it } from "node:test";
import { chatModel } from "../models.ts";
import type { ModelEvent } from "../models.ts";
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

describe("chatModel", () => {
  it("runs a tool call and sends its outcome back before the final answer", async () => {
    const bodies: Record<string, unknown>[] = [];
    let authorization = "";
    const server = createServer(async (request, response) => {
      const body = recordOf(JSON.parse(await bodyOf(request)));
      authorization = String(request.headers.authorization ?? "");
      if (request.url !== "/chat/completions") {
        response.writeHead(404);
        response.end();
        return;
      }
      bodies.push(body);
      response.writeHead(200, { "content-type": "application/json" });
      if (bodies.length === 1) {
        response.end(JSON.stringify({
          choices: [{
            message: {
              role: "assistant",
              content: null,
              tool_calls: [{ id: "call_1", type: "function", function: { name: "set_brightness", arguments: JSON.stringify({ level: 50 }) } }],
            },
          }],
        }));
      } else {
        response.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: "It is brighter now." } }] }));
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address !== null && typeof address !== "string");
    try {
      const model = chatModel({ url: `http://127.0.0.1:${address.port}`, apiKey: "k", model: "deepseek-chat", fetch: globalThis.fetch });
      const events: ModelEvent[] = [];
      for await (const event of model.turn("brighter", [tool("set_brightness")], async () => ({ text: "Brightness set to 50%." }))) {
        events.push(event);
      }
      assert.deepEqual(events, [{ type: "text", text: "It is brighter now." }, { type: "done" }]);
      assert.equal(authorization, "Bearer k");
      assert.equal(bodies.length, 2, "one round with the call, then the answer");
      const first = bodies[0] ?? {};
      assert.equal(first["model"], "deepseek-chat");
      assert.equal(first["stream"], false);
      const sentTools = Array.isArray(first["tools"]) ? first["tools"] : [];
      const sentFunction = recordOf(recordOf(sentTools[0])["function"]);
      assert.equal(sentFunction["name"], "set_brightness");
      assert.deepEqual(sentFunction["parameters"], toolNamed("set_brightness")?.inputSchema, "the schema goes as OpenAI's parameters");
      const messages = Array.isArray(bodies[1]?.["messages"]) ? (bodies[1]?.["messages"] as unknown[]) : [];
      const toolMessage = messages.map(recordOf).find((message) => message["role"] === "tool");
      assert.ok(toolMessage, "the tool's outcome is a message");
      assert.equal(toolMessage["tool_call_id"], "call_1");
      assert.equal(toolMessage["content"], "Brightness set to 50%.");
    } finally {
      await closeServer(server);
    }
  });

  it("ends the turn without tools as a single text and done", async () => {
    const server = createServer(async (request, response) => {
      await bodyOf(request);
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: "Hello." } }] }));
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address !== null && typeof address !== "string");
    try {
      const model = chatModel({ url: `http://127.0.0.1:${address.port}`, model: "qwen", fetch: globalThis.fetch });
      const events: ModelEvent[] = [];
      for await (const event of model.turn("hi", [], async () => ({ text: "" }))) events.push(event);
      assert.deepEqual(events, [{ type: "text", text: "Hello." }, { type: "done" }]);
    } finally {
      await closeServer(server);
    }
  });
});
