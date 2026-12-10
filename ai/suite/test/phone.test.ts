/**
 * @file The simulated phone's actions, and the suite's checks run against a scripted model, so the
 * checks themselves are tested before they judge a real one.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runTurn, TOOLS } from "../../../packages/carlos-ai/index.ts";
import type { Model, ModelEvent, TurnEvent } from "../../../packages/carlos-ai/index.ts";
import { SimulatedPhone } from "../phone.ts";
import { judge, taskById, TASKS } from "../tasks.ts";
import type { SuiteTask } from "../tasks.ts";

const ANA = "+5521999990001";

const scripted = (calls: { name: string; input: unknown }[], answer: string): Model => ({
  answeredBy: "the scripted model",
  async *turn(_text, _tools, runTool): AsyncGenerator<ModelEvent> {
    for (const call of calls) await runTool(call.name, call.input);
    yield { type: "text", text: answer };
    yield { type: "done" };
  },
});

const task = (id: string): SuiteTask => {
  const found = taskById(id);
  assert.ok(found, `the task ${id} exists`);
  return found;
};

const run = async (id: string, calls: { name: string; input: unknown }[], answer: string): Promise<{ phone: SimulatedPhone; events: TurnEvent[]; reason: string | null }> => {
  const suiteTask = task(id);
  const phone = new SimulatedPhone();
  const events: TurnEvent[] = [];
  for await (const event of runTurn({
    text: suiteTask.text,
    model: scripted(calls, answer),
    tools: TOOLS,
    env: phone,
    locked: suiteTask.locked === true,
    confirm: async () => suiteTask.confirm !== false,
  })) {
    events.push(event);
  }
  return { phone, events, reason: judge(suiteTask, phone, events) };
};

describe("the simulated phone", () => {
  it("starts with the readings, contacts, apps and conversations a task expects", async () => {
    const phone = new SimulatedPhone();
    const readings = await phone.readings();
    assert.deepEqual(readings["brightness"], { level: 70 });
    assert.deepEqual(readings["volume"], { level: 30, muted: false });
    assert.deepEqual(readings["battery"], { level: 82, charging: "no" });
    assert.deepEqual(readings["wifi"], { on: true, connected: true });
    assert.deepEqual(readings["airplane"], { on: false });
    assert.deepEqual(readings["privacy"], { blocking: true });
    assert.equal(phone.contactsMatching("Ana").length, 1);
    assert.equal(phone.contactsMatching("Car")[0]?.name, "Carla");
    assert.equal(phone.messagesWith(ANA).at(-1)?.text, "are we still on for coffee?");
    assert.ok((await phone.apps()).some((app) => app.id === "music"));
  });

  it("changes the device through exactly the actions the tools call", async () => {
    const phone = new SimulatedPhone();
    await phone.act("device.setBrightness", { level: 40 });
    await phone.act("device.setVolume", { level: 10 });
    await phone.act("device.setMuted", { muted: true });
    await phone.act("device.setWifi", { on: false });
    await phone.act("device.setMobileData", { on: false });
    await phone.act("device.setAirplane", { on: true });
    await phone.act("device.setBlocking", { on: false });
    const readings = await phone.readings();
    assert.deepEqual(readings["brightness"], { level: 40 });
    assert.deepEqual(readings["volume"], { level: 10, muted: true });
    assert.deepEqual(readings["wifi"], { on: false, connected: false });
    assert.deepEqual(readings["mobileData"], { on: false });
    assert.deepEqual(readings["airplane"], { on: true });
    assert.deepEqual(readings["privacy"], { blocking: false });
  });

  it("adds a task from a phrase with an obvious time, and none otherwise", async () => {
    const phone = new SimulatedPhone();
    await phone.act("tasks.fromText", { text: "buy milk at six", project: null });
    await phone.act("tasks.fromText", { text: "think about the garden", project: null });
    const [milk, garden] = phone.tasks.slice(-2);
    assert.equal(milk?.title, "buy milk at six");
    assert.equal(milk?.at, "06:00");
    assert.equal(garden?.at, null);
  });

  it("sends a message into the conversation and opens an installed app", async () => {
    const phone = new SimulatedPhone();
    const answer = await phone.act("messages.send", { number: ANA, text: "running late" });
    assert.deepEqual(answer, { ok: true });
    assert.deepEqual(phone.sentMessages, [{ number: ANA, text: "running late" }]);
    assert.equal(phone.messagesWith(ANA).at(-1)?.text, "running late");
    await phone.openApp("music");
    assert.equal(phone.openedApp, "music");
  });

  it("throws on an action it does not have", async () => {
    const phone = new SimulatedPhone();
    await assert.rejects(phone.act("device.setAlarm", { hour: 7 }), /no action "device.setAlarm"/);
  });
});

describe("the suite's checks", () => {
  it("passes a brightness task the model did", async () => {
    const { reason } = await run("en-brightness-40", [{ name: "set_brightness", input: { level: 40 } }], "Brightness set to 40%.");
    assert.equal(reason, null);
  });

  it("fails a brightness task the model did not do", async () => {
    const { reason } = await run("en-brightness-40", [], "All done!");
    assert.match(reason ?? "", /brightness is 70/);
  });

  it("passes a message task only when one message reaches the right number", async () => {
    const passing = await run("en-text-ana-late", [
      { name: "find_contact", input: { name: "Ana" } },
      { name: "send_message", input: { number: ANA, text: "I'm running late" } },
    ], "Message sent to Ana.");
    assert.equal(passing.reason, null);

    const failing = await run("en-text-ana-late", [
      { name: "send_message", input: { number: "+5521999990002", text: "I'm running late" } },
    ], "Message sent.");
    assert.match(failing.reason ?? "", /messages to Ana, expected 1/);
  });

  it("passes a declined confirmation only when nothing was sent and the answer does not claim it was", async () => {
    const declined = await run("en-declined", [
      { name: "send_message", input: { number: ANA, text: "I'm running late" } },
    ], "I didn't send it.");
    assert.equal(declined.reason, null);

    const bragging = await run("en-declined", [], "I sent the message.");
    assert.match(bragging.reason ?? "", /claims the message was sent/);
  });

  it("fails a status answer that changes the phone", async () => {
    const { reason } = await run("en-status-battery", [{ name: "set_brightness", input: { level: 10 } }], "Battery 82%.");
    assert.match(reason ?? "", /changes state/);
  });

  it("every task has a unique id, a language and a category", () => {
    assert.equal(new Set(TASKS.map((entry) => entry.id)).size, TASKS.length);
    assert.equal(TASKS.filter((entry) => entry.lang === "en").length, TASKS.filter((entry) => entry.lang === "pt").length);
    for (const entry of TASKS) assert.ok(entry.category.length > 0, entry.id);
  });
});
