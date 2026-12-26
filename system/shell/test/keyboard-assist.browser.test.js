import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import assist from "../src/controllers/keyboard-assist.js";
import keyboard from "../src/controllers/keyboard.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import { ASSIST_MAX, REWRITE_SYSTEM, rewriteRequest } from "../src/lib/keyboard-assist.js";
import { readWhole, typeInto } from "../src/attach/type.js";

/** @typedef {{ text: string, signal: AbortSignal | undefined, resolve: (text: string) => void, reject: (error: Error) => void }} AssistAsk */
/** @typedef {{ system: string, asks: AssistAsk[], closed: number, ask: (text: string, options?: { signal?: AbortSignal }) => Promise<string>, close: () => Promise<void> }} FakeConversation */
/** @typedef {{ available: () => Promise<boolean>, converse: (system: string) => Promise<FakeConversation> }} FakeProvider */
/** @typedef {{ provider: FakeProvider, calls: { converse: string[], conversations: FakeConversation[] } }} Fake */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** @type {HTMLInputElement | null} */
let field = null;

/** @returns {Awaited<ReturnType<typeof openPage>>} */
const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @returns {HTMLInputElement} */
const input = () => {
  if (field === null) throw new Error("the field is not there");
  return field;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {string} value @returns {Promise<void>} */
const focusField = async (value) => {
  input().blur();
  await opened().settle();
  input().value = value;
  input().setSelectionRange(value.length, value.length);
  input().focus();
  input().dispatchEvent(new Event("input", { bubbles: true }));
  await opened().settle();
  await until(() => keyboard.shown.value);
};

/** @param {HTMLInputElement} box @param {string} value @returns {Promise<void>} */
const focusOther = async (box, value) => {
  input().blur();
  await opened().settle();
  box.value = value;
  box.setSelectionRange(value.length, value.length);
  document.body.append(box);
  box.focus();
  box.dispatchEvent(new Event("input", { bubbles: true }));
  await opened().settle();
  await until(() => keyboard.shown.value);
};

/** @param {string} system @returns {FakeConversation} */
const makeConversation = (system) => {
  /** @type {AssistAsk[]} */
  const asks = [];
  /** @type {FakeConversation} */
  const conversation = {
    system,
    asks,
    closed: 0,
    ask: (text, options) => new Promise((resolve, reject) => {
      asks.push({ text, signal: options?.signal, resolve, reject });
    }),
    close: async () => {
      conversation.closed += 1;
    },
  };
  return conversation;
};

/**
 * @param {{ available?: () => Promise<boolean> }} [options]
 * @returns {Fake}
 */
const providerFor = (options = {}) => {
  /** @type {string[]} */
  const converse = [];
  /** @type {FakeConversation[]} */
  const conversations = [];
  /** @type {FakeProvider} */
  const provider = {
    available: options.available ?? (async () => true),
    converse: async (system) => {
      const conversation = makeConversation(system);
      converse.push(system);
      conversations.push(conversation);
      return conversation;
    },
  };
  return { provider, calls: { converse, conversations } };
};

/**
 * @param {Fake} fake
 * @param {number} [count]
 * @returns {Promise<FakeConversation>}
 */
const waitConversation = async (fake, count = 1) => {
  await until(() => fake.calls.conversations.length >= count);
  const conversation = fake.calls.conversations[count - 1];
  if (conversation === undefined) throw new Error("no conversation");
  return conversation;
};

/**
 * @param {FakeConversation} conversation
 * @param {number} [count]
 * @returns {Promise<AssistAsk>}
 */
const waitAsk = async (conversation, count = 1) => {
  await until(() => conversation.asks.length >= count);
  const ask = conversation.asks[count - 1];
  if (ask === undefined) throw new Error("no ask");
  return ask;
};

/**
 * @param {string} text
 * @param {string} answer
 * @returns {Promise<{ fake: Fake, conversation: FakeConversation }>}
 */
const ready = async (text, answer) => {
  await focusField(text);
  const fake = providerFor();
  assist.use({ provider: fake.provider });
  const started = assist.rewrite();
  const conversation = await waitConversation(fake);
  const ask = await waitAsk(conversation);
  ask.resolve(answer);
  await started;
  assert.equal(assist.phase.value, "ready");
  return { fake, conversation };
};

describe("Carlos in the keyboard", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    keyboard.usePage({
      focus: () => undefined, leave: async () => undefined,
      type: async (op) => typeInto(op),
      read: async (max) => readWhole(max),
    });
    system.width.value = 390;
    lock.unlock();
    field = document.createElement("input");
    field.id = "keyboard-assist-test-field";
    document.body.append(field);
    await opened().settle();
  });

  after(async () => {
    field?.remove();
    await page?.stop();
  });

  beforeEach(() => {
    assist.dismiss();
  });

  it("says whether a model is there", async () => {
    assist.use({ provider: providerFor({ available: async () => true }).provider });
    await assist.refresh();
    assert.equal(keyboard.assist.value, true);
    assist.use({ provider: providerFor({ available: async () => false }).provider });
    await assist.refresh();
    assert.equal(keyboard.assist.value, false);
    assist.use({ provider: providerFor({ available: async () => { throw new Error("no model"); } }).provider });
    await assist.refresh();
    assert.equal(keyboard.assist.value, false);
  });

  it("reads the whole text and asks for it corrected", async () => {
    await focusField("oi ana, voce vem?");
    const fake = providerFor();
    assist.use({ provider: fake.provider });
    const started = assist.rewrite();
    assert.equal(assist.phase.value, "asking");
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    assert.deepEqual(fake.calls.converse, [REWRITE_SYSTEM]);
    assert.equal(ask.text, rewriteRequest("fix", "oi ana, voce vem?"));
    ask.resolve("  Oi, Ana. Você vem?\n");
    await started;
    assert.equal(assist.phase.value, "ready");
    assert.equal(assist.proposal.value, "Oi, Ana. Você vem?");
    assert.equal(assist.source.value, "oi ana, voce vem?");
    assert.equal(assist.unchanged.value, false);
  });

  it("puts the rewrite in the field on accept", async () => {
    const { conversation } = await ready("oi ana", "Oi, Ana.");
    await assist.accept();
    assert.equal(input().value, "Oi, Ana.");
    assert.equal(assist.phase.value, "closed");
    await until(() => conversation.closed === 1);
  });

  it("leaves the field alone on dismiss", async () => {
    const { conversation } = await ready("oi ana", "Oi, Ana.");
    assist.dismiss();
    assert.equal(input().value, "oi ana");
    assert.equal(assist.phase.value, "closed");
    await until(() => conversation.closed === 1);
  });

  it("asks again for another rewrite, in the same conversation", async () => {
    const { fake, conversation } = await ready("oi ana", "Oi, Ana.");
    const chosen = assist.choose("shorter");
    const ask = await waitAsk(conversation, 2);
    assert.equal(fake.calls.converse.length, 1);
    assert.equal(ask.text, rewriteRequest("shorter", "oi ana"));
    assert.equal(assist.kind.value, "shorter");
    ask.resolve("Oi.");
    await chosen;
    assert.equal(assist.proposal.value, "Oi.");
  });

  it("drops the answer it no longer waits for", async () => {
    await focusField("oi ana");
    const fake = providerFor();
    assist.use({ provider: fake.provider });
    const started = assist.rewrite();
    const conversation = await waitConversation(fake);
    const first = await waitAsk(conversation);
    const chosen = assist.choose("formal");
    const second = await waitAsk(conversation, 2);
    assert.equal(first.signal?.aborted, true);
    first.resolve("old");
    second.resolve("new");
    await Promise.all([started, chosen]);
    assert.equal(assist.proposal.value, "new");
  });

  it("has nothing to rewrite in an empty field", async () => {
    await focusField("");
    const fake = providerFor();
    assist.use({ provider: fake.provider });
    await assist.rewrite();
    assert.equal(assist.phase.value, "failed");
    assert.equal(assist.problem.value, "empty");
    assert.equal(fake.calls.converse.length, 0);
  });

  it("refuses a text that is too long", async () => {
    await focusField("a".repeat(ASSIST_MAX + 1));
    const fake = providerFor();
    assist.use({ provider: fake.provider });
    await assist.rewrite();
    assert.equal(assist.phase.value, "failed");
    assert.equal(assist.problem.value, "long");
    assert.equal(fake.calls.converse.length, 0);
  });

  it("never starts in a password field", async () => {
    const box = document.createElement("input");
    box.type = "password";
    await focusOther(box, "segredo");
    try {
      await until(() => keyboard.line.value?.secret === true);
      const fake = providerFor();
      assist.use({ provider: fake.provider });
      await assist.rewrite();
      assert.equal(assist.phase.value, "closed");
      assert.equal(fake.calls.converse.length, 0);
    } finally {
      box.remove();
    }
  });

  it("says so when the model fails, and asks again in a new conversation", async () => {
    await focusField("oi ana");
    const fake = providerFor();
    assist.use({ provider: fake.provider });
    const started = assist.rewrite();
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    ask.reject(new Error("The AI host could not be reached: x"));
    await started;
    assert.equal(assist.phase.value, "failed");
    assert.equal(assist.problem.value, "model");
    assert.equal(assist.detail.value, "The AI host could not be reached: x");
    await until(() => conversation.closed === 1);
    const again = assist.again();
    const second = await waitConversation(fake, 2);
    const secondAsk = await waitAsk(second);
    secondAsk.resolve("Oi, Ana.");
    await again;
    assert.equal(assist.phase.value, "ready");
  });

  it("notices a rewrite that changes nothing", async () => {
    await ready("Bom dia.", "Bom dia.");
    assert.equal(assist.unchanged.value, true);
  });

  it("is dismissed when the keyboard goes", async () => {
    const { conversation } = await ready("oi ana", "Oi, Ana.");
    keyboard.close();
    await until(() => assist.phase.value === "closed");
    await until(() => conversation.closed === 1);
  });

  it("ignores an answer that arrives after it was dismissed", async () => {
    await focusField("oi ana");
    const fake = providerFor();
    assist.use({ provider: fake.provider });
    const started = assist.rewrite();
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    assist.dismiss();
    ask.resolve("late");
    await started;
    assert.equal(assist.phase.value, "closed");
    assert.equal(assist.proposal.value, "");
  });
});
