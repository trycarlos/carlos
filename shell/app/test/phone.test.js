import assert from "node:assert/strict";
import test from "node:test";
import { callStateText, elapsed, initialOf, numberMatch } from "../src/lib/phone.js";

/** @import { CallInfo } from "../../contract.ts" */

test("initials and number matching", () => {
  assert.equal(initialOf("ana"), "A");
  assert.equal(initialOf("  "), "?");
  assert.equal(numberMatch("+55 21 5550-0100", "021 5550-0100"), true);
  assert.equal(numberMatch("123", "456"), false);
});

test("a call's elapsed time is mm:ss, then h:mm:ss", () => {
  assert.equal(elapsed(0), "00:00");
  assert.equal(elapsed(61000), "01:01");
  assert.equal(elapsed(3661000), "1:01:01");
});

test("the call screen's state text follows the call", () => {
  /** @type {CallInfo} */
  const base = { id: "c", provider: "modem", person: "", number: "123", name: "", direction: "out", state: "dialing", startedAt: 0, answeredAt: 0 };
  assert.equal(callStateText(base, 0), "Calling…");
  assert.equal(callStateText({ ...base, state: "ringing" }, 0), "Incoming call");
  assert.equal(callStateText({ ...base, state: "ended" }, 0), "Call ended");
  assert.equal(callStateText({ ...base, state: "active", answeredAt: 1000 }, 61000), "01:00");
  assert.equal(callStateText(null, 0), "");
});
