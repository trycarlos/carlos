import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { conversationIdForHandle, conversationRoute, draftOf, formatNumber, groupMessages, idFromParam, nameFor, peopleIndex, providerKind, providerLabel } from "../src/lib/messages.js";

/** @typedef {{ id: string, number: string, text: string, at: number, mine: boolean, state: string, read: boolean, provider: string }} Message */
/** @typedef {{ id: string, number: string, name: string, last: string, at: number, unread: number, provider: string, handle: string, person: string, draft: string }} Conversation */

/** @param {boolean} mine @param {number} at @param {string} [text] @returns {Message} */
const message = (mine, at, text = "hi") => ({ id: "m" + String(at), number: "c", text, at, mine, state: "sent", read: true, provider: "sms" });

/** @param {Partial<Conversation>} [patch] @returns {Conversation} */
const conversation = (patch = {}) => ({ id: "+5511999990001", number: "+5511999990001", name: "", last: "", at: 0, unread: 0, provider: "sms", handle: "tel:+5511999990001", person: "", draft: "", ...patch });

describe("the bubbles of a conversation", () => {
  it("gathers a speaker's run and puts the time of its last message under it", () => {
    const groups = groupMessages([message(false, 1), message(false, 2), message(true, 3), message(true, 4), message(true, 5), message(false, 6)]);
    assert.deepEqual(groups.map((group) => group.mine), [false, true, false]);
    assert.deepEqual(groups.map((group) => group.messages.length), [2, 3, 1]);
    assert.equal(groups[1].at, 5);
  });

  it("has nothing to gather when there are no messages", () => {
    assert.deepEqual(groupMessages([]), []);
  });
});

describe("naming a conversation", () => {
  const index = peopleIndex(
    [{ id: "p1", name: "Ana Souza" }],
    [{ id: "r1", person: "p1", handles: [{ value: "tel:+5511999990001" }] }],
  );

  it("takes the name People links the handle to", () => {
    assert.equal(nameFor(conversation(), index), "Ana Souza");
  });

  it("falls back to the conversation's name and then its number", () => {
    assert.equal(nameFor(conversation({ handle: "tel:+5511000000000", name: "Bakery" }), index), "Bakery");
    assert.equal(nameFor(conversation({ handle: "tel:+5511000000000", name: "" }), index), "+5511999990001");
  });

  it("matches the same number written with a different country code", () => {
    const other = conversation({ handle: "55 11 99999-0001", name: "" });
    assert.equal(nameFor(other, index), "Ana Souza");
  });
});

describe("the draft and the route", () => {
  it("reads a conversation's kept text, and nothing when there is none", () => {
    assert.equal(draftOf(conversation({ draft: "see you" })), "see you");
    assert.equal(draftOf(conversation()), "");
    assert.equal(draftOf(null), "");
  });

  it("round-trips a conversation id through its route", () => {
    const id = "app:whatsapp:tel:+5511999990002";
    assert.equal(conversationRoute(id), "/c/" + encodeURIComponent(id));
    assert.equal(idFromParam(conversationRoute(id).slice("/c/".length)), id);
    assert.equal(conversationIdForHandle("tel:+5511999990002"), "+5511999990002");
    assert.equal(conversationIdForHandle("+5511999990002"), "+5511999990002");
  });

  it("marks a provider by its name", () => {
    assert.equal(providerLabel("sms"), "SMS");
    assert.equal(providerLabel("app:whatsapp"), "WhatsApp");
    assert.equal(providerLabel("telegram"), "Telegram");
  });
});

describe("a number written for reading", () => {
  it("splits a +55 number into country, area and subscriber", () => {
    assert.equal(formatNumber("+5511999990003"), "+55 11 99999-0003");
    assert.equal(formatNumber("+551133334444"), "+55 11 3333-4444");
  });

  it("groups anything else in threes and leaves words alone", () => {
    assert.equal(formatNumber("+14155552671"), "+14 155 552 671");
    assert.equal(formatNumber("Ana Souza"), "Ana Souza");
  });
});

describe("a provider's mark", () => {
  it("tells WhatsApp, SMS and the rest apart", () => {
    assert.equal(providerKind("app:whatsapp"), "whatsapp");
    assert.equal(providerKind("sms"), "sms");
    assert.equal(providerKind("telegram"), "other");
  });
});
