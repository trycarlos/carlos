import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PassThrough } from "node:stream";
import { Cdp } from "../engine/chromium/cdp.ts";

interface Fake {
  cdp: Cdp;
  toChild: PassThrough;
  fromChild: PassThrough;
  output: () => string;
}

const make = (): Fake => {
  const toChild = new PassThrough();
  const fromChild = new PassThrough();
  let out = "";
  toChild.on("data", (chunk: Buffer) => {
    out += chunk.toString("utf8");
  });
  return { cdp: new Cdp(toChild, fromChild), toChild, fromChild, output: () => out };
};

const frames = (text: string): string[] => text.split("\u0000").filter((frame) => frame.length > 0);

const record = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

const parse = (text: string): Record<string, unknown> => record(JSON.parse(text) as unknown);

const nextId = (fake: Fake): number => {
  const list = frames(fake.output());
  return Number(parse(list[list.length - 1])["id"]);
};

describe("cdp framing", () => {
  it("writes one NUL-terminated JSON command", async () => {
    const fake = make();
    const pending = fake.cdp.send("Target.getTargets", { filter: [{}] }, "session-1");
    const list = frames(fake.output());
    assert.equal(list.length, 1);
    const command = parse(list[0]);
    assert.equal(command["id"], 1);
    assert.equal(command["method"], "Target.getTargets");
    assert.equal(command["sessionId"], "session-1");
    assert.deepEqual(command["params"], { filter: [{}] });
    fake.fromChild.write('{"id":1,"result":{"targetInfos":[]}}\u0000');
    assert.deepEqual(await pending, { targetInfos: [] });
  });

  it("joins a reply split across chunks", async () => {
    const fake = make();
    const pending = fake.cdp.send("Runtime.evaluate", { expression: "1" });
    const id = nextId(fake);
    fake.fromChild.write('{"id":' + String(id) + ',"res');
    fake.fromChild.write('ult":{"result":{"value":7}}}\u0000');
    assert.deepEqual(await pending, { result: { value: 7 } });
  });

  it("reads several frames from one chunk and dispatches events", async () => {
    const fake = make();
    const seen: Record<string, unknown>[] = [];
    const sessions: (string | undefined)[] = [];
    fake.cdp.on("Page.loadEventFired", (params, sessionId) => {
      seen.push(params);
      sessions.push(sessionId);
    });
    const pending = fake.cdp.send("Page.navigate", { url: "about:blank" });
    const id = nextId(fake);
    fake.fromChild.write('{"method":"Page.loadEventFired","params":{"timestamp":3},"sessionId":"s"}\u0000{"id":' + String(id) + ',"result":{}}\u0000');
    assert.deepEqual(await pending, {});
    assert.deepEqual(seen, [{ timestamp: 3 }]);
    assert.deepEqual(sessions, ["s"]);
  });

  it("rejects a command with the protocol error message", async () => {
    const fake = make();
    const pending = fake.cdp.send("No.suchMethod");
    const id = nextId(fake);
    fake.fromChild.write('{"id":' + String(id) + ',"error":{"code":-32601,"message":"method not found"}}\u0000');
    await assert.rejects(pending, /method not found/);
  });

  it("rejects a command that does not answer within its timeout", async () => {
    const fake = make();
    const pending = fake.cdp.send("Target.getTargets", undefined, undefined, 20);
    await assert.rejects(pending, /Target.getTargets did not answer within 20 ms/);
  });

  it("rejects everything pending when the stream closes", async () => {
    const fake = make();
    const first = fake.cdp.send("A");
    const second = fake.cdp.send("B");
    fake.fromChild.end();
    await assert.rejects(first, /CDP connection closed/);
    await assert.rejects(second, /CDP connection closed/);
    await assert.rejects(fake.cdp.send("C"), /CDP connection closed/);
  });
});
