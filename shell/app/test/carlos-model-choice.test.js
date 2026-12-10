import assert from "node:assert/strict";
import test from "node:test";
import { Carlos } from "../src/controllers/carlos.js";

/** @import { Environment, Model, PairedHostModelOptions } from "@carlos/ai" */

/** @param {string} name @returns {Model} */
const modelNamed = (name) => ({
  answeredBy: name,
  async *turn() {
    yield { type: "text", text: name };
    yield { type: "done" };
  },
});

/** @returns {Environment} */
const environment = () => ({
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
    return {};
  },
});

const config = { url: "http://127.0.0.1:8765", token: "test-token", agent: /** @type {"claude"} */ ("claude") };

const pairing = {
  url: "http://192.168.15.57:8765",
  hostKey: "aG9zdA==",
  hostName: "Studio",
  phoneId: "phone-1",
  pairedAt: "2026-12-10T12:00:00.000Z",
};

test("without a pairing the v1 host is built", async () => {
  let builtV1 = false;
  let builtPaired = false;
  const carlos = new Carlos({
    env: environment(),
    config,
    pairing: async () => null,
    makeModel: () => {
      builtV1 = true;
      return modelNamed("v1");
    },
    makePairedModel: () => {
      builtPaired = true;
      return modelNamed("paired");
    },
  });
  await carlos.ask("what is the battery");
  assert.equal(builtV1, true);
  assert.equal(builtPaired, false);
  assert.equal(carlos.phase.value, "done");
  assert.equal(carlos.paired.value, "");
});

test("with a pairing the paired host is built, with the chosen agent and no token", async () => {
  let builtV1 = false;
  let builtPaired = false;
  /** @type {PairedHostModelOptions[]} */
  const built = [];
  const carlos = new Carlos({
    env: environment(),
    config: { ...config, token: "" },
    pairing: async () => pairing,
    phoneKey: async () => /** @type {import("@carlos/pair").KeyPair} */ ({ publicKey: {}, privateKey: {} }),
    makeModel: () => {
      builtV1 = true;
      return modelNamed("v1");
    },
    makePairedModel: (given) => {
      builtPaired = true;
      built.push(given);
      return modelNamed("paired");
    },
  });
  carlos.setAgent("opencode");
  await carlos.ask("set the brightness to 40 percent");
  assert.equal(builtPaired, true);
  assert.equal(builtV1, false);
  assert.equal(carlos.phase.value, "done");
  assert.equal(carlos.answeredBy.value, "paired");
  assert.equal(carlos.paired.value, "Studio");
  assert.equal(built[0]?.agent, "opencode");
  assert.equal(built[0]?.hostKey, pairing.hostKey);
  assert.equal(built[0]?.phoneId, pairing.phoneId);
});
