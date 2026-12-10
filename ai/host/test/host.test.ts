/**
 * @file The AI host's HTTP protocol against a scripted agent: the token, a turn's stream, the
 * phone's answer releasing a tool call, session reuse and replacement, cancel, a closed
 * connection, the 409, and a call the phone never answers.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHost, type Host } from "../server.ts";
import { FakeAgents } from "./fake.ts";
import { EventLines } from "./lines.ts";

const TOKEN = "test-token";

const TOOLS = [
  {
    name: "set_brightness",
    description: "Set the screen's brightness.",
    inputSchema: { type: "object", properties: { level: { type: "number", minimum: 0, maximum: 100 } }, required: ["level"] },
  },
];

const makeHost = async (options?: { callTimeoutMs?: number; idleMs?: number }): Promise<{ host: Host; fake: FakeAgents }> => {
  const fake = new FakeAgents();
  const host = await createHost({ token: TOKEN, start: fake.start, port: 0, ...options });
  return { host, fake };
};

const post = (host: Host, path: string, body: unknown, token = TOKEN): Promise<Response> =>
  fetch(host.url + path, {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const openTurn = async (host: Host, body: unknown): Promise<EventLines> => {
  const response = await post(host, "/v1/turn", body);
  assert.equal(response.status, 200);
  return new EventLines(response);
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

test("the token is required", async () => {
  const { host } = await makeHost();
  try {
    const refused = await fetch(host.url + "/v1/health");
    assert.equal(refused.status, 401);
    const answered = await fetch(host.url + "/v1/health", { headers: { authorization: "Bearer " + TOKEN } });
    assert.equal(answered.status, 200);
    const health = (await answered.json()) as { ok: boolean; name: string; agents: string[] };
    assert.equal(health.ok, true);
    assert.deepEqual(health.agents, ["claude", "opencode"]);
  } finally {
    await host.close();
  }
});

test("a page on this computer may call the host, another origin may not", async () => {
  const { host } = await makeHost();
  try {
    const preflight = await fetch(host.url + "/v1/turn", { method: "OPTIONS", headers: { origin: "http://localhost:3000" } });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.match(preflight.headers.get("access-control-allow-headers") ?? "", /authorization/);
    const local = await fetch(host.url + "/v1/health", { headers: { origin: "http://127.0.0.1:3001", authorization: "Bearer " + TOKEN } });
    assert.equal(local.headers.get("access-control-allow-origin"), "http://127.0.0.1:3001");
    const foreign = await fetch(host.url + "/v1/health", { headers: { origin: "https://example.com", authorization: "Bearer " + TOKEN } });
    assert.equal(foreign.headers.get("access-control-allow-origin"), null);
  } finally {
    await host.close();
  }
});

test("a turn streams session, text and call, and the result releases it", async () => {
  const { host, fake } = await makeHost();
  try {
    const turn = await openTurn(host, { agent: "claude", text: "Set the brightness to 40 percent.", tools: TOOLS });

    const first = await turn.next();
    assert.equal(first?.["type"], "session");
    const session = String(first?.["session"]);
    assert.ok(session.length > 0);

    const text = await turn.next();
    assert.equal(text?.["type"], "text");
    assert.equal(text?.["text"], "looking ");

    const call = await turn.next();
    assert.equal(call?.["type"], "call");
    assert.equal(call?.["name"], "set_brightness");
    assert.deepEqual(call?.["input"], { level: 40 });
    const id = String(call?.["id"]);

    const answered = await post(host, "/v1/result", { session, id, text: "Brightness is 40%.", isError: false });
    assert.equal(answered.status, 200);
    assert.deepEqual(await answered.json(), { ok: true });

    const rest = await turn.all();
    const tail = rest.map((event) => event["type"]);
    assert.deepEqual(tail, ["text", "done"]);
    assert.equal(rest[0]?.["text"], " Brightness is 40%.");
    assert.equal(rest[1]?.["stop"], "end_turn");

    assert.equal(fake.sessions.length, 1);
    assert.equal(fake.sessions[0]?.calls[0]?.result.text, "Brightness is 40%.");
  } finally {
    await host.close();
  }
});

test("a second turn reuses the session and its process", async () => {
  const { host, fake } = await makeHost();
  try {
    const first = await openTurn(host, { agent: "claude", text: "no-call one", tools: TOOLS });
    const events = await first.all();
    const session = String(events[0]?.["session"]);

    const second = await openTurn(host, { agent: "claude", text: "no-call two", tools: TOOLS, session });
    const secondEvents = await second.all();
    assert.equal(secondEvents[0]?.["session"], session);

    assert.equal(fake.sessions.length, 1);
    assert.deepEqual(fake.sessions[0]?.prompts, ["no-call one", "no-call two"]);
  } finally {
    await host.close();
  }
});

test("a changed tool list starts a new process under the same id", async () => {
  const { host, fake } = await makeHost();
  try {
    const first = await openTurn(host, { agent: "claude", text: "no-call one", tools: TOOLS });
    const session = String((await first.all())[0]?.["session"]);

    const more = [...TOOLS, { name: "vibrate", description: "Vibrate.", inputSchema: { type: "object", properties: {} } }];
    const second = await openTurn(host, { agent: "claude", text: "no-call two", tools: more, session });
    const secondEvents = await second.all();

    assert.equal(secondEvents[0]?.["session"], session);
    assert.equal(fake.sessions.length, 2);
    assert.equal(fake.sessions[1]?.request.tools.length, 2);
  } finally {
    await host.close();
  }
});

test("cancel ends the turn and cancels the agent", async () => {
  const { host, fake } = await makeHost();
  try {
    const turn = await openTurn(host, { agent: "claude", text: "hang on", tools: TOOLS });
    const session = String((await turn.next())?.["session"]);
    assert.equal((await turn.next())?.["type"], "text");

    const cancelled = await post(host, "/v1/cancel", { session });
    assert.equal(cancelled.status, 200);

    const rest = await turn.all();
    assert.equal(rest.at(-1)?.["type"], "done");
    assert.equal(fake.sessions[0]?.cancelled, true);
  } finally {
    await host.close();
  }
});

test("a closed connection cancels the turn", async () => {
  const { host, fake } = await makeHost();
  try {
    const controller = new AbortController();
    const response = await fetch(host.url + "/v1/turn", {
      method: "POST",
      headers: { authorization: "Bearer " + TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ agent: "claude", text: "hang on", tools: TOOLS }),
      signal: controller.signal,
    });
    const turn = new EventLines(response);
    await turn.next();
    await turn.next();
    controller.abort();

    for (let i = 0; i < 50 && fake.sessions[0]?.cancelled !== true; i += 1) await sleep(20);
    assert.equal(fake.sessions[0]?.cancelled, true);
  } finally {
    await host.close();
  }
});

test("a concurrent turn on the same session answers 409", async () => {
  const { host } = await makeHost();
  try {
    const turn = await openTurn(host, { agent: "claude", text: "hang on", tools: TOOLS });
    const session = String((await turn.next())?.["session"]);
    await turn.next();

    const second = await post(host, "/v1/turn", { agent: "claude", text: "no-call", tools: TOOLS, session });
    assert.equal(second.status, 409);

    await post(host, "/v1/cancel", { session });
    await turn.all();
  } finally {
    await host.close();
  }
});

test("a call the phone never answers times out", async () => {
  const { host, fake } = await makeHost({ callTimeoutMs: 120 });
  try {
    const turn = await openTurn(host, { agent: "claude", text: "Set the brightness.", tools: TOOLS });
    const events = await turn.all();

    assert.deepEqual(events.map((event) => event["type"]), ["session", "text", "call", "text", "done"]);
    assert.equal(events[3]?.["text"], " The phone did not answer");
    assert.equal(fake.sessions[0]?.calls[0]?.result.isError, true);
  } finally {
    await host.close();
  }
});
