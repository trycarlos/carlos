import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDial, formatNumber, groupRecents, matchingPeople, nameDigits, peopleWithNumbers } from "../src/lib/phone.js";

/** @typedef {import("../src/lib/phone.js").CallEntry} CallEntry */
/** @typedef {import("../src/lib/phone.js").PersonEntry} PersonEntry */
/** @typedef {import("../src/lib/phone.js").RecordEntry} RecordEntry */

/** @type {PersonEntry} */
const ana = { id: "p-ana", name: "Ana Souza", sortName: "ana souza", favorite: true, picture: "" };
/** @type {PersonEntry} */
const bruno = { id: "p-bruno", name: "Bruno Lima", sortName: "bruno lima", favorite: false, picture: "" };
/** @type {RecordEntry} */
const anaRecord = { id: "r-ana", person: "p-ana", name: "Ana Souza", handles: [{ kind: "tel", value: "+552155500142", label: "mobile" }] };
/** @type {RecordEntry} */
const brunoRecord = { id: "r-bruno", person: "p-bruno", name: "Bruno Lima", handles: [{ kind: "tel", value: "+552155500200", label: "work" }] };

/** @param {string} id @param {Partial<CallEntry>} patch @returns {CallEntry} */
const call = (id, patch) => ({
  id,
  provider: "modem",
  handle: "tel:+552155500142",
  person: "p-ana",
  number: "+55 21 5550-0142",
  name: "Ana Souza",
  direction: "out",
  missed: false,
  at: 0,
  seconds: 0,
  ...patch,
});

describe("recents grouped by person", () => {
  it("gathers consecutive calls to one person into one row with a count", () => {
    const calls = [call("c1", { at: 3 }), call("c2", { at: 2 }), call("c3", { at: 1, seconds: 60 })];
    const groups = groupRecents(calls, [ana], [anaRecord]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].name, "Ana Souza");
    assert.equal(groups[0].count, 3);
    assert.deepEqual(groups[0].ids, ["c1", "c2", "c3"]);
    assert.equal(groups[0].kind, "mobile");
  });

  it("keeps an unknown number as the name and marks a missed call crimson", () => {
    const calls = [call("u1", { person: "", name: "", number: "+55 21 5550-0164", handle: "tel:+552155500164", missed: true, direction: "in" })];
    const groups = groupRecents(calls, [ana], [anaRecord]);
    assert.equal(groups[0].name, "+55 21 5550-0164");
    assert.equal(groups[0].missed, true);
    assert.equal(groups[0].person, null);
  });

  it("groups two spellings of one unknown number and starts a new row for another person", () => {
    const calls = [
      call("a1", { at: 4 }),
      call("u1", { person: "", name: "", number: "+55 21 5550-0164", handle: "tel:+552155500164", missed: true }),
      call("u2", { person: "", name: "", number: "21 5550-0164", handle: "tel:2155500164", missed: true }),
      call("b1", { at: 1, person: "p-bruno", name: "Bruno Lima", number: "+55 21 5550-0200", handle: "tel:+552155500200" }),
    ];
    const groups = groupRecents(calls, [ana, bruno], [anaRecord, brunoRecord]);
    assert.equal(groups.length, 3);
    assert.equal(groups[1].name, "+55 21 5550-0164");
    assert.equal(groups[1].count, 2);
    assert.equal(groups[2].name, "Bruno Lima");
  });
});

describe("the keypad's matches", () => {
  it("matches a number by its national digits and a name by its T9 digits", () => {
    const byNumber = matchingPeople([ana, bruno], [anaRecord, brunoRecord], "55500142");
    assert.deepEqual(byNumber.map((match) => match.person.name), ["Ana Souza"]);
    assert.equal(nameDigits("Ana"), "262");
    const byName = matchingPeople([ana, bruno], [anaRecord, brunoRecord], "262");
    assert.deepEqual(byName.map((match) => match.person.name), ["Ana Souza"]);
    const work = matchingPeople([ana, bruno], [anaRecord, brunoRecord], "55500200");
    assert.equal(work[0].kind, "work");
  });

  it("finds nothing while the keypad is empty and skips people without a number", () => {
    assert.deepEqual(matchingPeople([ana], [anaRecord], ""), []);
    assert.deepEqual(matchingPeople([ana], [], "262"), []);
  });
});

describe("people and numbers", () => {
  it("lists favourites first, then the rest by name", () => {
    const people = peopleWithNumbers([bruno, ana], [anaRecord, brunoRecord]);
    assert.deepEqual(people.map((match) => match.person.name), ["Ana Souza", "Bruno Lima"]);
    assert.equal(people[1].kind, "work");
  });

  it("writes a national number as 21 5550-0142", () => {
    assert.equal(formatDial("2155500142"), "21 5550-0142");
    assert.equal(formatDial("21"), "21");
  });

  it("writes a number the way a person reads it", () => {
    assert.equal(formatNumber("+552155500164"), "+55 21 5550-0164");
    assert.equal(formatNumber("+5521995550164"), "+55 21 99555-0164");
    assert.equal(formatNumber("2155500164"), "21 5550-0164");
    assert.equal(formatNumber("1234567890123"), "1 234 567 890 123");
    assert.equal(formatNumber("911"), "911");
  });
});
