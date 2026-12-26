import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import assist from "../src/controllers/keyboard-assist.js";
import keyboard from "../src/controllers/keyboard.js";
import translate from "../src/controllers/keyboard-translate.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import { TRANSLATE_SYSTEM, languageOf, swapped, translateRequest } from "../src/lib/keyboard-assist.js";
import { readWhole, typeInto } from "../src/attach/type.js";

/** @typedef {{ text: string, signal: AbortSignal | undefined, resolve: (text: string) => void, reject: (error: Error) => void }} TranslateAsk */
/** @typedef {{ system: string, asks: TranslateAsk[], closed: number, ask: (text: string, options?: { signal?: AbortSignal }) => Promise<string>, close: () => Promise<void> }} FakeConversation */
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

/** @param {number} ms @returns {Promise<void>} */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  /** @type {TranslateAsk[]} */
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
 * @returns {Promise<TranslateAsk>}
 */
const waitAsk = async (conversation, count = 1) => {
  await until(() => conversation.asks.length >= count);
  const ask = conversation.asks[count - 1];
  if (ask === undefined) throw new Error("no ask");
  return ask;
};

/**
 * Focus an empty text field with a provider that is there.
 * @returns {Promise<Fake>}
 */
const ready = async () => {
  await focusField("");
  const fake = providerFor();
  assist.use({ provider: fake.provider });
  await assist.refresh();
  assert.equal(keyboard.assist.value, true);
  return fake;
};

describe("translation in the keyboard", () => {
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
    field.id = "keyboard-translate-test-field";
    field.type = "text";
    document.body.append(field);
    await opened().settle();
    translate.use({ after: 0 });
  });

  after(async () => {
    field?.remove();
    await page?.stop();
  });

  beforeEach(() => {
    translate.end();
    assist.dismiss();
  });

  it("holds what is typed and writes its translation in the field", async () => {
    const fake = await ready();
    translate.begin();
    assert.equal(translate.on.value, true);
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    await opened().settle();
    assert.equal(input().value, "");
    assert.equal(keyboard.held.value, "oi");
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    assert.deepEqual(fake.calls.converse, [TRANSLATE_SYSTEM]);
    assert.equal(ask.text, translateRequest("oi", translate.pair.value));
    assert.equal(translate.asking.value, true);
    ask.resolve("hi");
    await until(() => input().value === "hi");
    assert.equal(translate.asking.value, false);
    assert.equal(keyboard.held.value, "oi");
    translate.end();
  });

  it("writes the new translation in place of the last", async () => {
    const fake = await ready();
    translate.begin();
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const conversation = await waitConversation(fake);
    const first = await waitAsk(conversation);
    first.resolve("hi");
    await until(() => input().value === "hi");
    keyboard.typeSpace();
    keyboard.typeChar("a");
    await opened().settle();
    assert.equal(keyboard.held.value, "oi a");
    const second = await waitAsk(conversation, 2);
    assert.equal(second.text, translateRequest("oi a", translate.pair.value));
    second.resolve("hi a");
    await until(() => input().value === "hi a");
    assert.equal(input().value, "hi a");
    translate.end();
  });

  it("keeps what the field already had", async () => {
    const fake = await ready();
    await focusField("abc ");
    translate.begin();
    keyboard.typeChar("o");
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    ask.resolve("hi");
    await until(() => input().value === "abc hi");
    translate.end();
  });

  it("takes the translation away when the text is emptied", async () => {
    const fake = await ready();
    await focusField("abc ");
    translate.begin();
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    ask.resolve("hi");
    await until(() => input().value === "abc hi");
    while (keyboard.held.value !== "") keyboard.pressBackspace();
    await until(() => input().value === "abc ");
    translate.end();
  });

  it("starts a new text after a key that goes to the field", async () => {
    const fake = await ready();
    translate.begin();
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const conversation = await waitConversation(fake);
    const first = await waitAsk(conversation);
    first.resolve("hi");
    await until(() => input().value === "hi");
    keyboard.pressEnter();
    await opened().settle();
    assert.equal(keyboard.held.value, "");
    keyboard.typeChar("t");
    const second = await waitAsk(conversation, 2);
    second.resolve("you");
    await until(() => input().value === "hiyou");
    assert.ok(input().value.includes("hi"));
    assert.ok(input().value.indexOf("you") > input().value.indexOf("hi"));
    translate.end();
  });

  it("drops a translation it no longer waits for", async () => {
    const fake = await ready();
    translate.begin();
    keyboard.typeChar("o");
    const conversation = await waitConversation(fake);
    const first = await waitAsk(conversation);
    keyboard.typeChar("i");
    const second = await waitAsk(conversation, 2);
    assert.equal(first.signal?.aborted, true);
    first.resolve("old");
    second.resolve("new");
    await until(() => input().value === "new");
    assert.equal(input().value, "new");
    translate.end();
  });

  it("waits for a rest in the typing", async () => {
    const fake = await ready();
    translate.use({ after: 60 });
    try {
      translate.begin();
      keyboard.typeChar("o");
      keyboard.typeChar("i");
      await wait(150);
      assert.equal(fake.calls.conversations.length, 1);
      const conversation = await waitConversation(fake);
      assert.equal(conversation.asks.length, 1);
      const ask = await waitAsk(conversation);
      assert.equal(ask.text, translateRequest("oi", translate.pair.value));
      ask.resolve("hi");
      await until(() => input().value === "hi");
    } finally {
      translate.end();
      translate.use({ after: 0 });
    }
  });

  it("translates the other way after a swap", async () => {
    const fake = await ready();
    translate.begin();
    const before = translate.pair.value;
    const namesBefore = translate.names.value;
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const conversation = await waitConversation(fake);
    const first = await waitAsk(conversation);
    first.resolve("hi");
    await until(() => input().value === "hi");
    translate.swap();
    const after = translate.pair.value;
    assert.deepEqual(after, swapped(before));
    assert.deepEqual(translate.names.value, {
      from: languageOf(after.from)?.name ?? after.from,
      to: languageOf(after.to)?.name ?? after.to,
    });
    assert.deepEqual(translate.names.value, { from: namesBefore.to, to: namesBefore.from });
    const second = await waitAsk(conversation, 2);
    assert.equal(second.text, translateRequest("oi", after));
    second.resolve("hello");
    await until(() => input().value === "hello");
    translate.end();
  });

  it("says so when the model fails, and asks again", async () => {
    const fake = await ready();
    translate.begin();
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    ask.reject(new Error("The AI host could not be reached"));
    await until(() => translate.failed.value);
    assert.equal(translate.failed.value, true);
    assert.equal(translate.asking.value, false);
    assert.equal(input().value, "");
    translate.retry();
    const second = await waitConversation(fake, 2);
    assert.equal(fake.calls.converse.length, 2);
    const again = await waitAsk(second);
    again.resolve("hi");
    await until(() => input().value === "hi");
    assert.equal(translate.failed.value, false);
    translate.end();
  });

  it("ends and leaves the field as it is", async () => {
    const fake = await ready();
    translate.begin();
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const conversation = await waitConversation(fake);
    const ask = await waitAsk(conversation);
    ask.resolve("hi");
    await until(() => input().value === "hi");
    translate.end();
    assert.equal(translate.on.value, false);
    assert.equal(keyboard.held.value, null);
    assert.equal(input().value, "hi");
    await until(() => conversation.closed === 1);
    keyboard.typeChar("a");
    await until(() => input().value === "hia");
    translate.end();
  });

  it("ends when the keyboard closes", async () => {
    const fake = await ready();
    translate.begin();
    keyboard.typeChar("o");
    const conversation = await waitConversation(fake);
    await waitAsk(conversation);
    keyboard.close();
    await until(() => !translate.on.value);
    assert.equal(translate.on.value, false);
    await until(() => conversation.closed === 1);
    translate.end();
  });

  it("does not begin in a password field or without a model", async () => {
    await ready();
    const box = document.createElement("input");
    box.type = "password";
    await focusOther(box, "segredo");
    try {
      await until(() => keyboard.line.value?.secret === true);
      translate.begin();
      assert.equal(translate.on.value, false);
    } finally {
      box.remove();
    }
    assist.use({ provider: providerFor({ available: async () => false }).provider });
    await assist.refresh();
    assert.equal(keyboard.assist.value, false);
    await focusField("");
    translate.begin();
    assert.equal(translate.on.value, false);
    translate.end();
  });

  it("offers words for what is being written, and takes them into it", async () => {
    await ready();
    translate.begin();
    keyboard.typeChar("b");
    keyboard.typeChar("o");
    const middle = keyboard.offers.value[1];
    assert.notEqual(middle, "");
    await keyboard.acceptOffer(1);
    assert.equal(keyboard.held.value, middle + " ");
    assert.equal(input().value, "");
    translate.end();
  });

  it("lights its tool while it is on", async () => {
    await ready();
    translate.begin();
    assert.equal(keyboard.tools.value.find((tool) => tool.id === "translate")?.on, true);
    translate.end();
    assert.equal(keyboard.tools.value.find((tool) => tool.id === "translate")?.on, false);
  });

  it("does not rewrite while a text is held", async () => {
    await ready();
    translate.begin();
    await assist.rewrite();
    assert.equal(assist.phase.value, "closed");
    translate.end();
  });
});
