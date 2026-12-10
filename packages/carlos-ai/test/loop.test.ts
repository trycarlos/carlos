/**
 * @file The loop with a scripted model: the events the sheet sees, and the outcomes the model reads.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runTurn } from "../loop.ts";
import type { TurnEvent } from "../loop.ts";
import type { Model, ModelEvent } from "../models.ts";
import { toolNamed } from "../tools.ts";
import type { Environment, Tool } from "../tools.ts";

const fakeEnv = (
  readings: Record<string, unknown> = {},
  answers: Record<string, unknown> = {},
  people: { name: string; number: string }[] = [],
): Environment & { recorded: { action: string; payload: unknown }[]; asked: string[] } => {
  const recorded: { action: string; payload: unknown }[] = [];
  const asked: string[] = [];
  return {
    asked,
    recorded,
    async act(action, payload) {
      recorded.push({ action, payload });
      return answers[action] ?? null;
    },
    async contacts(query) {
      asked.push(query);
      const wanted = query.toLowerCase();
      if (wanted.length === 0) return people;
      return people.filter((person) => person.name.toLowerCase().startsWith(wanted) || person.number === query);
    },
    async apps() {
      return [];
    },
    async openApp() {
      return;
    },
    async readings() {
      return readings;
    },
  };
};

const tool = (name: string): Tool => {
  const found = toolNamed(name);
  assert.ok(found);
  return found;
};

const scripted = (calls: { name: string; input: unknown }[]): { model: Model; seen: { text: string; isError?: boolean }[] } => {
  const seen: { text: string; isError?: boolean }[] = [];
  const model: Model = {
    answeredBy: "the test model",
    async *turn(_text, _tools, runTool): AsyncGenerator<ModelEvent> {
      for (const call of calls) {
        const outcome = await runTool(call.name, call.input);
        seen.push({ text: outcome.text, ...(outcome.isError === undefined ? {} : { isError: outcome.isError }) });
      }
      yield { type: "text", text: "Okay." };
      yield { type: "done" };
    },
  };
  return { model, seen };
};

const collect = async (events: AsyncIterable<TurnEvent>): Promise<TurnEvent[]> => {
  const out: TurnEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
};

const steps = (events: TurnEvent[]): Extract<TurnEvent, { type: "step" }>[] =>
  events.filter((event): event is Extract<TurnEvent, { type: "step" }> => event.type === "step");

describe("the turn loop", () => {
  it("runs a tool and keeps its undo for the sheet", async () => {
    const env = fakeEnv({ brightness: { level: 40 } });
    const { model } = scripted([{ name: "set_brightness", input: { level: 70 } }]);
    const events = await collect(runTurn({ text: "brighter", model, tools: [tool("set_brightness")], env, locked: false, confirm: async () => true }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "step", "step", "text", "done"]);
    assert.equal(events[0]?.type === "heard" ? events[0].text : "", "brighter");
    assert.deepEqual(steps(events).map((step) => step.status), ["running", "done"]);
    assert.equal(steps(events)[1]?.text, "Brightness set to 70%.");
    assert.deepEqual(env.recorded, [{ action: "device.setBrightness", payload: { level: 70 } }]);
    const done = events[events.length - 1];
    assert.equal(done?.type, "done");
    assert.deepEqual(done?.type === "done" ? done.undo : undefined, { tool: "set_brightness", input: { level: 40 } });
  });

  it("asks for a tap, then runs when the person confirms", async () => {
    const env = fakeEnv({}, { "messages.send": { ok: true, error: "" } });
    const { model } = scripted([{ name: "send_message", input: { to: "+5511999999999", text: "late" } }]);
    const asks: string[] = [];
    const events = await collect(runTurn({
      text: "text Ana I'm late",
      model,
      tools: [tool("send_message")],
      env,
      locked: false,
      confirm: async (asked) => {
        asks.push(asked.name);
        return true;
      },
    }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "confirm", "step", "step", "text", "done"]);
    assert.deepEqual(asks, ["send_message"]);
    assert.deepEqual(steps(events).map((step) => step.status), ["running", "done"]);
    assert.equal(env.recorded.length, 1);
  });

  it("answers the model without running when the person declines", async () => {
    const env = fakeEnv();
    const { model, seen } = scripted([{ name: "send_message", input: { to: "+5511999999999", text: "late" } }]);
    const events = await collect(runTurn({ text: "send", model, tools: [tool("send_message")], env, locked: false, confirm: async () => false }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "confirm", "step", "text", "done"]);
    assert.deepEqual(steps(events).map((step) => step.status), ["declined"]);
    assert.equal(seen[0]?.text, "The person did not confirm.");
    assert.equal(seen[0]?.isError, true);
    assert.deepEqual(env.recorded, []);
  });

  it("reads a contact's name into its number before the person is asked", async () => {
    const env = fakeEnv({}, { "messages.send": { ok: true, error: "" } }, [{ name: "Ana Souza", number: "+5511999990001" }]);
    const { model } = scripted([{ name: "send_message", input: { to: "Ana", text: "late" } }]);
    const asked: unknown[] = [];
    const events = await collect(runTurn({ text: "text Ana", model, tools: [tool("send_message")], env, locked: false, confirm: async (_tool, input) => {
      asked.push(input);
      return true;
    } }));
    assert.deepEqual(asked, [{ to: "Ana", text: "late", number: "+5511999990001", name: "Ana Souza" }]);
    const confirm = events.find((event) => event.type === "confirm");
    assert.deepEqual(confirm?.type === "confirm" ? confirm.input : null, asked[0]);
    assert.deepEqual(env.recorded, [{ action: "messages.send", payload: { number: "+5511999990001", text: "late" } }]);
  });

  it("finds a contact whose name was heard as it sounds", async () => {
    const env = fakeEnv({}, { "messages.send": { ok: true, error: "" } }, [{ name: "Ana Souza", number: "+5511999990001" }, { name: "Bruno Lima", number: "+5511999990002" }]);
    const { model } = scripted([{ name: "send_message", input: { to: "Anna", text: "late" } }]);
    const asked: unknown[] = [];
    await collect(runTurn({ text: "text Anna", model, tools: [tool("send_message")], env, locked: false, confirm: async (_tool, input) => {
      asked.push(input);
      return true;
    } }));
    assert.deepEqual(asked, [{ to: "Anna", text: "late", number: "+5511999990001", name: "Ana Souza" }]);
  });

  it("answers no contact when nothing sounds like the name", async () => {
    const env = fakeEnv({}, {}, [{ name: "Ana Souza", number: "+5511999990001" }]);
    const { model, seen } = scripted([{ name: "send_message", input: { to: "Gustavo", text: "late" } }]);
    await collect(runTurn({ text: "text Gustavo", model, tools: [tool("send_message")], env, locked: false, confirm: async () => true }));
    assert.match(seen[0]?.text ?? "", /No contact matches "Gustavo"/);
    assert.deepEqual(env.recorded, []);
  });

  it("asks the model which one when a name matches several contacts, and sends nothing", async () => {
    const env = fakeEnv({}, {}, [{ name: "Ana Souza", number: "+5511999990001" }, { name: "Ana Lima", number: "+5511999990002" }]);
    const { model, seen } = scripted([{ name: "send_message", input: { to: "Ana", text: "late" } }]);
    let confirmed = false;
    const events = await collect(runTurn({ text: "text Ana", model, tools: [tool("send_message")], env, locked: false, confirm: async () => {
      confirmed = true;
      return true;
    } }));
    assert.equal(confirmed, false);
    assert.deepEqual(steps(events).map((step) => step.status), ["failed"]);
    assert.match(seen[0]?.text ?? "", /Ana Souza, Ana Lima/);
    assert.deepEqual(env.recorded, []);
  });

  it("behind the lock refuses before it looks a contact up", async () => {
    const env = fakeEnv({}, {}, [{ name: "Ana Souza", number: "+5511999990001" }]);
    const { model, seen } = scripted([{ name: "send_message", input: { to: "Ana", text: "late" } }]);
    await collect(runTurn({ text: "text Ana", model, tools: [tool("send_message")], env, locked: true, confirm: async () => true }));
    assert.equal(seen[0]?.text, "Unlock to do this.");
    assert.deepEqual(env.asked, [], "no contact was read behind the lock");
  });

  it("refuses a personal tool behind the lock", async () => {
    const env = fakeEnv();
    const { model, seen } = scripted([{ name: "find_contact", input: { name: "Ana" } }]);
    const events = await collect(runTurn({ text: "find Ana", model, tools: [tool("find_contact")], env, locked: true, confirm: async () => true }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "step", "text", "done"]);
    assert.deepEqual(steps(events).map((step) => step.status), ["refused"]);
    assert.equal(seen[0]?.text, "Unlock to do this.");
    assert.equal(seen[0]?.isError, true);
  });

  it("answers an unknown tool as an error the model can read", async () => {
    const env = fakeEnv();
    const { model, seen } = scripted([{ name: "book_a_table", input: {} }]);
    const events = await collect(runTurn({ text: "book", model, tools: [], env, locked: false, confirm: async () => true }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "step", "text", "done"]);
    assert.deepEqual(steps(events).map((step) => step.status), ["failed"]);
    assert.match(seen[0]?.text ?? "", /Unknown tool "book_a_table"/);
  });

  it("answers an invalid input before running the tool", async () => {
    const env = fakeEnv({ brightness: { level: 40 } });
    const { model, seen } = scripted([{ name: "set_brightness", input: { level: 150 } }]);
    const events = await collect(runTurn({ text: "brighter", model, tools: [tool("set_brightness")], env, locked: false, confirm: async () => true }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "step", "text", "done"]);
    assert.deepEqual(steps(events).map((step) => step.status), ["failed"]);
    assert.match(seen[0]?.text ?? "", /Invalid input/);
    assert.deepEqual(env.recorded, []);
  });

  it("stops a model that throws, with an error event and a done", async () => {
    const model: Model = {
      answeredBy: "broken",
      async *turn(): AsyncGenerator<ModelEvent> {
        yield { type: "text", text: "thinking" };
        throw new Error("gone");
      },
    };
    const events = await collect(runTurn({ text: "hi", model, tools: [], env: fakeEnv(), locked: false, confirm: async () => true }));
    assert.deepEqual(events.map((event) => event.type), ["heard", "text", "error", "done"]);
  });
});
