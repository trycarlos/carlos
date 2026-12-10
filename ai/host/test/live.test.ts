/**
 * @file The real factory against the person's own Claude Code subscription, skipped unless
 * LIGHT_LIVE=1. One short prompt asks the agent to call the phone's only tool, and the test answers
 * the call as the phone would.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHost } from "../server.ts";
import { startHostAgent } from "../factory.ts";
import { EventLines } from "./lines.ts";

const live = process.env.LIGHT_LIVE === "1";
const TOKEN = "live-test-token";

const tools = [
  {
    name: "set_brightness",
    description: "Set the screen's brightness to a level from 0 to 100.",
    inputSchema: { type: "object", properties: { level: { type: "number", minimum: 0, maximum: 100 } }, required: ["level"] },
  },
];

test("live: claude calls the phone's tool", { skip: !live, timeout: 240000 }, async () => {
  const host = await createHost({ token: TOKEN, start: startHostAgent, port: 0 });
  try {
    const response = await fetch(host.url + "/v1/turn", {
      method: "POST",
      headers: { authorization: "Bearer " + TOKEN, "content-type": "application/json" },
      body: JSON.stringify({
        agent: "claude",
        text: "Set the brightness to 40 percent.",
        tools,
        system: "You are the assistant on a phone. Use the tools you are given; do not ask for more.",
      }),
    });
    assert.equal(response.status, 200);
    const turn = new EventLines(response);

    let session = "";
    let input: unknown = null;
    const events: Record<string, unknown>[] = [];
    while (true) {
      const event = await turn.next();
      if (event === null) break;
      events.push(event);
      if (event["type"] === "session") session = String(event["session"]);
      if (event["type"] === "call") {
        input = event["input"];
        const answered = await fetch(host.url + "/v1/result", {
          method: "POST",
          headers: { authorization: "Bearer " + TOKEN, "content-type": "application/json" },
          body: JSON.stringify({ session, id: event["id"], text: "Brightness is 40%.", isError: false }),
        });
        assert.equal(answered.status, 200);
      }
    }

    assert.deepEqual(input, { level: 40 });
    const last = events.at(-1);
    assert.equal(last?.["type"], "done", "the turn did not end with done: " + JSON.stringify(events));
  } finally {
    await host.close();
  }
});
