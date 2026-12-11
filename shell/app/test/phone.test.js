import assert from "node:assert/strict";
import test from "node:test";
import {
  callStateText,
  collapseLog,
  contactFor,
  elapsed,
  formatDial,
  initialOf,
  matchText,
  matchingPeople,
  nameDigits,
  numberMatch,
  personCalls,
} from "../src/lib/phone.js";

/** @import { CallInfo, CallLogEntry, Contact } from "../../contract.ts" */

/** @type {Contact[]} */
const contacts = [
  { id: "a", name: "Ana Souza", numbers: [{ number: "+55 21 5550-0100", kind: "mobile" }], favorite: true },
  { id: "b", name: "Bruno", numbers: [{ number: "+55 11 5555-0120", kind: "work" }], favorite: false },
];

/** @type {CallLogEntry[]} */
const log = [
  { id: "1", provider: "modem", handle: "tel:+552155500100", person: "", number: "+55 21 5550-0100", name: "Ana Souza", direction: "in", missed: true, at: 3, seconds: 0 },
  { id: "2", provider: "modem", handle: "tel:+552155500100", person: "", number: "+55 21 5550-0100", name: "Ana Souza", direction: "in", missed: true, at: 2, seconds: 0 },
  { id: "3", provider: "modem", handle: "tel:+551155550120", person: "", number: "+55 11 5555-0120", name: "Bruno", direction: "out", missed: false, at: 1, seconds: 12 },
];

test("the keypad formats a number in 21 5550-01", () => {
  assert.equal(formatDial("21"), "21");
  assert.equal(formatDial("215550"), "21 5550");
  assert.equal(formatDial("21555001"), "21 5550-01");
  assert.equal(formatDial("*123#"), "*123#");
});

test("a name's letters become their keypad digits", () => {
  assert.equal(nameDigits("Ana"), "262");
  assert.equal(nameDigits("Bob"), "262");
});

test("initials, number matching and contact lookups", () => {
  assert.equal(initialOf("ana"), "A");
  assert.equal(initialOf("  "), "?");
  assert.equal(numberMatch("+55 21 5550-0100", "021 5550-0100"), true);
  assert.equal(numberMatch("123", "456"), false);
  assert.equal(contactFor(contacts, "5550-0100")?.contact.name, "Ana Souza");
  assert.equal(contactFor(contacts, "0000"), null);
});

test("a person's calls are the ones from their numbers", () => {
  assert.deepEqual(personCalls(contacts[0] ?? null, log).map((entry) => entry.id), ["1", "2"]);
  assert.deepEqual(personCalls(null, log), []);
});

test("consecutive missed calls from one number collapse into one row", () => {
  const rows = collapseLog(log);
  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.count, 2);
  assert.equal(rows[1]?.count, 0);
});

test("the keypad matches people by number or the start of their name", () => {
  assert.deepEqual(matchingPeople(contacts, "262").map((person) => person.name), ["Ana Souza"]);
  assert.deepEqual(matchingPeople(contacts, "5550-0100").map((person) => person.name), ["Ana Souza"]);
  assert.deepEqual(matchingPeople(contacts, ""), []);
  assert.equal(matchText(contacts, "262"), "Ana Souza");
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
