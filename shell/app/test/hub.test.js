import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ago, summarize } from "../src/lib/hub.js";

describe("hub", () => {
  const sms = [
    { number: "+55 11 5555-0101", last: "see you", at: 3000, unread: 2 },
    { number: "+55 11 5555-0102", last: "ok", at: 1000, unread: 1 },
  ];

  it("sums SMS and the sites, SMS first then WhatsApp", () => {
    const sites = new Map([["x", { unread: 1, title: "Ana", text: "hi", at: 500 }], ["whatsapp", { unread: 4, title: "Bruno", text: "yo", at: 4000 }]]);
    const summary = summarize(sms, sites);
    assert.equal(summary.total, 8);
    assert.deepEqual(summary.apps.map((app) => app.id), ["messages", "whatsapp", "x"]);
    assert.deepEqual(summary.latest, { app: "whatsapp", from: "Bruno", text: "yo", at: 4000 });
    assert.deepEqual(summary.senders, ["Bruno", "+55 11 5555-0101", "Ana"]);
  });

  it("names an SMS's sender when People knows the number", () => {
    const summary = summarize([{ number: "+55 11 5555-0101", name: "Ana", last: "see you", at: 3000, unread: 1 }], new Map());
    assert.equal(summary.latest?.from, "Ana");
    assert.deepEqual(summary.senders, ["Ana"]);
  });

  it("falls back to the number when the conversation has no name", () => {
    const summary = summarize([{ number: "+55 11 5555-0101", name: "", last: "see you", at: 3000, unread: 1 }], new Map());
    assert.equal(summary.latest?.from, "+55 11 5555-0101");
  });

  it("has nothing to show with nothing", () => {
    assert.deepEqual(summarize([], new Map()), { total: 0, latest: null, apps: [], senders: [] });
  });

  it("says how long ago", () => {
    assert.equal(ago(1000, 1000), "now");
    assert.equal(ago(0, 5 * 60000), "5 min");
    assert.equal(ago(0, 3 * 3600000), "3 h");
    assert.equal(ago(0, 30 * 3600000), "yesterday");
    assert.equal(ago(0, 4 * 86400000), "4 d");
  });
});
