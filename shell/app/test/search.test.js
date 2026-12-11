import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { looksLikeAddress, peopleResults, readTask } from "../src/lib/search.js";

describe("looksLikeAddress", () => {
  it("takes hosts, localhost, IPs and schemes", () => {
    for (const value of ["example.com", "news.ycombinator.com/item?id=1", "localhost:8080", "192.168.0.1", "https://x.com", "[::1]:3000"]) assert.equal(looksLikeAddress(value), true, value);
  });

  it("leaves words and phrases", () => {
    for (const value of ["hello", "dentist tomorrow", ".com", "a..b", "end."]) assert.equal(looksLikeAddress(value), false, value);
  });
});

describe("readTask", () => {
  it("reads the day and the time out of the title", () => {
    assert.deepEqual(readTask("dentist tomorrow at 3pm"), { title: "Dentist", caption: "Tomorrow · 15:00 · a task" });
  });

  it("reads Portuguese day and time words", () => {
    assert.deepEqual(readTask("comprar pão amanhã às 9h"), { title: "Comprar pão", caption: "Tomorrow · 09:00 · a task" });
  });

  it("keeps a phrase with no day or time as it is", () => {
    assert.deepEqual(readTask("book the flat"), { title: "Book the flat", caption: "a task" });
  });

  it("takes a 24-hour time", () => {
    assert.deepEqual(readTask("call Ana friday 18:30"), { title: "Call Ana", caption: "Friday · 18:30 · a task" });
  });
});

describe("peopleResults", () => {
  const persons = [
    { id: "p1", name: "Ana Souza", favorite: true },
    { id: "p2", name: "Bruno", favorite: false },
  ];
  const records = [
    { person: "p1", handles: [{ kind: "tel", value: "tel:+552155500100", label: "mobile" }] },
    { person: "p1", handles: [{ kind: "mailto", value: "mailto:ana@example.com", label: "home" }] },
    { person: "p2", handles: [{ kind: "tel", value: "tel:+551155550120", label: "work" }] },
  ];

  it("matches a person's name", () => {
    assert.deepEqual(peopleResults(persons, records, "ana"), [
      { id: "p1", name: "Ana Souza", numbers: [{ number: "+552155500100", kind: "mobile" }], favorite: true },
    ]);
  });

  it("matches the digits of a phone number from the records", () => {
    assert.deepEqual(peopleResults(persons, records, "5550-120").map((person) => person.name), ["Bruno"]);
  });

  it("shows nobody for a query with no words or digits", () => {
    assert.deepEqual(peopleResults(persons, records, "   "), []);
    assert.deepEqual(peopleResults(persons, records, "zzz"), []);
  });
});
