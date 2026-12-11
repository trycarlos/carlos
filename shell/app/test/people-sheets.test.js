import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPeople,
  filterPeople,
  parseMailtoLink,
  parseSchemeLink,
  parseSmsLink,
  parseTelLink,
  personForName,
  personForNumber,
  pickFields,
} from "../src/lib/people-sheets.js";

/** @type {{ id: string, name: string, picture: string }[]} */
const persons = [
  { id: "p1", name: "Ana Souza", picture: "" },
  { id: "p2", name: "Bruno Lima", picture: "" },
];

/** @type {{ person: string, handles: { kind: string, value: string, label: string }[], emails: { value: string, label: string }[] }[]} */
const records = [
  {
    person: "p1",
    handles: [
      { kind: "tel", value: "tel:+552155500142", label: "mobile" },
      { kind: "tel", value: "tel:+552155500143", label: "work" },
      { kind: "chat", value: "ana@chat", label: "chat" },
    ],
    emails: [{ value: "ana@example.com", label: "home" }],
  },
  { person: "p2", handles: [{ kind: "tel", value: "tel:+552155500177", label: "mobile" }], emails: [] },
];

test("a tel: link names its number", () => {
  assert.equal(parseTelLink("tel:+552155500142"), "+552155500142");
  assert.equal(parseTelLink("tel:+55%2021%205550-0142"), "+55 21 5550-0142");
  assert.equal(parseTelLink("https://example.com"), "");
});

test("an sms: link names its number and body", () => {
  assert.deepEqual(parseSmsLink("sms:+552155500142?body=Hi%20there"), { number: "+552155500142", body: "Hi there" });
  assert.deepEqual(parseSmsLink("sms:+552155500142"), { number: "+552155500142", body: "" });
  assert.equal(parseSmsLink("tel:+552155500142"), null);
});

test("a mailto: link names its address", () => {
  assert.equal(parseMailtoLink("mailto:ana@example.com?subject=Hi"), "ana@example.com");
  assert.equal(parseMailtoLink("sms:+552155500142"), "");
});

test("a scheme link is read as the sheet it needs", () => {
  assert.deepEqual(parseSchemeLink("tel:+552155500142"), { kind: "tel", number: "+552155500142" });
  assert.deepEqual(parseSchemeLink("sms:+552155500142?body=Hi"), { kind: "sms", number: "+552155500142", body: "Hi" });
  assert.deepEqual(parseSchemeLink("mailto:ana@example.com"), { kind: "mailto", address: "ana@example.com" });
  assert.equal(parseSchemeLink("https://example.com"), null);
});

test("people are a person and the reaches their records keep", () => {
  const people = buildPeople(persons, records);
  assert.equal(people[0]?.name, "Ana Souza");
  assert.deepEqual(people[0]?.tels.map((entry) => entry.value), ["+552155500142", "+552155500143"]);
  assert.deepEqual(people[0]?.emails.map((entry) => entry.value), ["ana@example.com"]);
  assert.deepEqual(people[1]?.emails, []);
});

test("only the fields asked for come back", () => {
  const ana = buildPeople(persons, records)[0];
  assert.ok(ana !== undefined);
  assert.deepEqual(pickFields(ana, ["tels"]), { tels: ["+552155500142", "+552155500143"] });
  assert.deepEqual(pickFields(ana, ["name", "emails"]), { name: "Ana Souza", emails: ["ana@example.com"] });
  assert.deepEqual(pickFields(ana, ["unknown"]), {});
});

test("the picker filters by name and by number", () => {
  const people = buildPeople(persons, records);
  assert.deepEqual(filterPeople(people, "ana").map((entry) => entry.name), ["Ana Souza"]);
  assert.deepEqual(filterPeople(people, "5550-0177").map((entry) => entry.name), ["Bruno Lima"]);
  assert.equal(filterPeople(people, "").length, 2);
});

test("a number names its person, and a name names theirs", () => {
  const people = buildPeople(persons, records);
  assert.equal(personForNumber(people, "+55 21 5550-0142")?.name, "Ana Souza");
  assert.equal(personForNumber(people, "5550-0142")?.name, "Ana Souza");
  assert.equal(personForNumber(people, "0000"), null);
  assert.equal(personForName(people, "bruno lima")?.id, "p2");
});
