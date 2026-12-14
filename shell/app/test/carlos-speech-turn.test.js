import assert from "node:assert/strict";
import { TOOLS } from "@carlos/ai";
import test from "node:test";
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
 * A fake environment over a small device.
 * @returns {Environment}
 */
const fakeEnv = () => ({
  async act() {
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
      brightness: { present: true, level: 60 },
      volume: { present: true, level: 40, muted: false },
      wifi: { present: true, on: true, connected: true, network: "Home-5G" },
    };
  },
});

/**
 * A speech module that remembers what Carlos said and when it stopped.
 * @returns {{ speech: { sayAnswer: (text: string) => Promise<void>, stop: () => void }, said: string[], stops: number }}
 */
const fakeSpeech = () => {
  /** @type {string[]} */
  const said = [];
  const state = {
    said,
    stops: 0,
    speech: {
      sayAnswer: async (/** @type {string} */ text) => {
        said.push(text);
      },
      stop: () => {
        state.stops += 1;
      },
    },
  };
  return state;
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

/**
 * @param {Environment} env
 * @param {Model} model
 * @param {{ sayAnswer: (text: string) => Promise<void> | void, stop: () => void }} speech
 * @returns {ConstructorParameters<typeof Carlos>[0]}
 */
const config = (env, model, speech) => ({
  model,
  env,
  tools: async () => TOOLS,
  speech,
  config: { url: "http://127.0.0.1:8765", token: "test-token", agent: "claude" },
  language: () => "en",
});

test("a done turn says the answer, once", async () => {
  const env = fakeEnv();
  const { speech, said } = fakeSpeech();
  /** @type {Model} */
  const bright = {
    answeredBy: "Test",
    async *turn() {
      yield { type: "text", text: "Brightness is 40%." };
      yield { type: "done" };
    },
  };
  const carlos = new Carlos(config(env, bright, speech));
  await carlos.ask("how bright is it");
  assert.deepEqual(said, ["Brightness is 40%."]);
});

test("a confirmation says the question the face shows", async () => {
  const env = { ...fakeEnv(), contacts: async () => [{ name: "Ana Souza", number: "+551155550101" }] };
  const { speech, said } = fakeSpeech();
  const carlos = new Carlos(config(env, scripted([{ name: "send_message", input: { to: "+551155550101", text: "I'm running late" } }]), speech));
  const turn = carlos.ask("text Ana I'm running late");
  await until(() => carlos.phase.value === "confirm");
  assert.deepEqual(said, ["Text Ana Souza?"]);
  carlos.confirm(false);
  await turn;
});

test("dismissing the face stops the voice", async () => {
  const voice = fakeSpeech();
  /** @type {Model} */
  const quiet = {
    answeredBy: "Test",
    async *turn() {
      yield { type: "done" };
    },
  };
  const carlos = new Carlos(config(fakeEnv(), quiet, voice.speech));
  await carlos.ask("do nothing");
  const before = voice.stops;
  carlos.dismiss();
  assert.equal(voice.stops, before + 1);
});
