import assert from "node:assert/strict";
import { TOOLS } from "@carlos/ai";
import test from "node:test";
import { contactMatches, createEnvironment, phoneDigits } from "../src/lib/carlos-env.js";
import { Carlos } from "../src/controllers/carlos.js";

/** @import { Environment, Model, ToolOutcome } from "@carlos/ai" */

/**
 * @param {() => boolean} done
 * @returns {Promise<void>}
 */
const until = async (done) => {
  const end = Date.now() + 3000;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the controller did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

/**
 * A fake environment over a small device, remembering what ran.
 * @returns {{ env: Environment, calls: { name: string, payload: unknown }[], state: { brightness: number } }}
 */
const fakeEnv = () => {
  const state = { brightness: 60 };
  /** @type {{ name: string, payload: unknown }[]} */
  const calls = [];
  /** @type {Environment} */
  const env = {
    async act(name, payload) {
      calls.push({ name, payload });
      if (name === "device.setBrightness") {
        const level = typeof payload === "object" && payload !== null ? Number(Reflect.get(payload, "level")) : 0;
        state.brightness = level;
        return null;
      }
      if (name === "messages.send") return { ok: true, error: "" };
      return null;
    },
    async contacts() {
      return [];
    },
    async apps() {
      return [];
    },
    async openApp() {},
    async readings() {
      return {
        brightness: { present: true, level: state.brightness },
        volume: { present: true, level: 40, muted: false },
        wifi: { present: true, on: true, connected: true, network: "Home-5G" },
        mobileData: { present: true, on: true, problem: "", carrier: { name: "", code: "" }, apn: { mode: "auto", name: "", username: "", hasPassword: false, ipType: "" } },
        airplane: { present: true, on: false },
        privacy: { blocking: true, hosts: 0 },
        battery: { present: true, level: 82, charging: "no" },
      };
    },
  };
  return { env, calls, state };
};

/**
 * A scripted model that runs each call through the loop.
 * @param {{ name: string, input: unknown }[]} calls
 * @returns {Model}
 */
const scripted = (calls) => ({
  answeredBy: "Test",
  async *turn(_text, _tools, runTool) {
    for (const call of calls) {
      /** @type {ToolOutcome} */
      const outcome = await runTool(call.name, call.input);
      yield { type: "text", text: outcome.text };
    }
    yield { type: "done" };
  },
});

/** @param {Environment} env @param {Model} model @returns {ConstructorParameters<typeof Carlos>[0]} */
const config = (env, model) => ({
  model,
  env,
  tools: async () => TOOLS,
  config: { url: "http://127.0.0.1:8765", token: "test-token", agent: "claude" },
  language: () => "en",
});

test("a number keeps its digits and its leading plus", () => {
  assert.equal(phoneDigits("+55 (11) 5555-0101"), "+551155550101");
  assert.equal(phoneDigits("11 5555 0101"), "1155550101");
  assert.equal(phoneDigits(""), "");
});

test("contacts match by name or number, with their number in digits", () => {
  const rows = [
    { name: "Ana Souza", numbers: [{ number: "+55 11 5555-0101" }] },
    { name: "Bruno Lima", numbers: [{ number: "+55 11 5555-0102" }] },
    { name: "No Number", numbers: [] },
    { name: "Mariana Carvalho", numbers: [{ number: "+55 11 5555-0113" }] },
  ];
  assert.deepEqual(contactMatches(rows, "ana"), [{ name: "Ana Souza", number: "+551155550101" }]);
  assert.deepEqual(contactMatches(rows, "5555-0102"), [{ name: "Bruno Lima", number: "+551155550102" }]);
  assert.deepEqual(contactMatches(rows, "Nobody"), []);
  assert.equal(contactMatches(rows, "").length, 3);
  assert.deepEqual(contactMatches(rows, "mari"), [{ name: "Mariana Carvalho", number: "+551155550113" }], "a name matches from the start of a word");
});

test("the environment asks the shell's pieces", async () => {
  /** @type {string[]} */
  const opened = [];
  const env = createEnvironment({
    act: async () => 42,
    contacts: () => [{ name: "Ana", numbers: [{ number: "123" }] }],
    apps: () => [{ id: "messages", name: "Messages" }],
    openApp: (id) => {
      opened.push(id);
    },
    readings: () => ({ brightness: { level: 40 } }),
  });
  assert.equal(await env.act("anything", null), 42);
  assert.deepEqual(await env.contacts("ana"), [{ name: "Ana", number: "123" }]);
  assert.deepEqual(await env.apps(), [{ id: "messages", name: "Messages" }]);
  await env.openApp("messages");
  assert.deepEqual(opened, ["messages"]);
  assert.deepEqual(await env.readings(), { brightness: { level: 40 } });
});

test("a turn records the steps, the answer, who answered and the undo", async () => {
  const { env } = fakeEnv();
  const carlos = new Carlos(config(env, scripted([{ name: "set_brightness", input: { level: 40 } }])));
  await carlos.ask("set the brightness to 40 percent");
  assert.equal(carlos.phase.value, "done");
  assert.equal(carlos.heard.value, "set the brightness to 40 percent");
  assert.equal(carlos.steps.value.length, 1);
  assert.equal(carlos.steps.value[0].status, "done");
  assert.deepEqual(carlos.undo.value, { tool: "set_brightness", input: { level: 60 } });
  assert.equal(carlos.answeredBy.value, "Test");
  assert.match(carlos.answer.value, /40/);
});

test("a confirmation runs only after Send, and a decline runs nothing", async () => {
  const accepted = fakeEnv();
  const carlos = new Carlos(config(accepted.env, scripted([{ name: "send_message", input: { to: "+551155550101", text: "I'm running late" } }])));
  const running = carlos.ask("text Ana I'm running late");
  await until(() => carlos.phase.value === "confirm");
  assert.equal(carlos.pending.value?.tool, "send_message");
  assert.equal(accepted.calls.filter((call) => call.name === "messages.send").length, 0);
  carlos.confirm(true);
  await running;
  assert.equal(carlos.phase.value, "done");
  assert.ok(carlos.steps.value.some((step) => step.tool === "send_message" && step.status === "done"));
  assert.equal(accepted.calls.filter((call) => call.name === "messages.send").length, 1);

  const declined = fakeEnv();
  const other = new Carlos(config(declined.env, scripted([{ name: "send_message", input: { to: "+551155550101", text: "I'm running late" } }])));
  const pending = other.ask("text Ana I'm running late");
  await until(() => other.phase.value === "confirm");
  other.confirm(false);
  await pending;
  assert.equal(other.phase.value, "done");
  assert.ok(other.steps.value.some((step) => step.tool === "send_message" && step.status === "declined"));
  assert.equal(declined.calls.filter((call) => call.name === "messages.send").length, 0);
});

test("undo puts the last change back", async () => {
  const { env, calls } = fakeEnv();
  const carlos = new Carlos(config(env, scripted([{ name: "set_brightness", input: { level: 40 } }])));
  await carlos.ask("dim the screen");
  assert.equal(carlos.undo.value?.tool, "set_brightness");
  await carlos.undoLast();
  assert.equal(carlos.phase.value, "done");
  assert.equal(carlos.undo.value, null);
  assert.ok(calls.some((call) => call.name === "device.setBrightness" && Reflect.get(/** @type {object} */ (call.payload), "level") === 60));
});

test("a hold listens, and letting go without a voice offers the field", async () => {
  const { env } = fakeEnv();
  const carlos = new Carlos(config(env, scripted([])));
  carlos.startListening();
  assert.equal(carlos.phase.value, "listening");
  carlos.cancel();
  assert.equal(carlos.phase.value, "cancelled");

  const typed = new Carlos({ ...config(env, scripted([])), textDefault: true });
  typed.startListening();
  await typed.stopListening();
  assert.equal(typed.phase.value, "idle");
  assert.equal(typed.typed.value, true);
});

test("no token says the computer is not set up", async () => {
  const { env } = fakeEnv();
  const carlos = new Carlos({ model: scripted([]), env, config: { url: "http://127.0.0.1:8765", token: "", agent: "claude" }, language: () => "en" });
  await carlos.ask("what is the battery");
  assert.equal(carlos.phase.value, "error");
  assert.ok(carlos.error.value.length > 0);
});

test("a host that cannot be reached leaves the face on the error, not on Done", async () => {
  const { env } = fakeEnv();
  /** @type {Model} */
  const unreachable = {
    answeredBy: "Test",
    async *turn() {
      yield { type: "error", message: "The AI host could not be reached." };
    },
  };
  const carlos = new Carlos(config(env, unreachable));
  await carlos.ask("set the brightness to 40 percent");
  assert.equal(carlos.phase.value, "error");
  assert.match(carlos.error.value, /could not be reached/);
});

test("a message waiting for Send names the contact the phone found", async () => {
  const { env } = fakeEnv();
  const named = { ...env, contacts: async () => [{ name: "Ana Souza", number: "+551155550101" }] };
  const carlos = new Carlos(config(named, scripted([{ name: "send_message", input: { to: "+551155550101", text: "I'm running late" } }])));
  const turn = carlos.ask("text Ana I'm running late");
  for (let i = 0; i < 50 && carlos.pending.value === null; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(carlos.phase.value, "confirm");
  const input = carlos.pending.value?.input;
  assert.equal(typeof input === "object" && input !== null && "name" in input ? input.name : null, "Ana Souza");
  carlos.confirm(false);
  await turn;
});

test("the answer's streamed pieces are joined as they came", async () => {
  const { env } = fakeEnv();
  /** @type {Model} */
  const pieces = {
    answeredBy: "Test",
    async *turn() {
      yield { type: "text", text: "I tex" };
      yield { type: "text", text: "ted Ana." };
      yield { type: "done" };
    },
  };
  const carlos = new Carlos(config(env, pieces));
  await carlos.ask("text Ana");
  assert.equal(carlos.answer.value, "I texted Ana.");
});
