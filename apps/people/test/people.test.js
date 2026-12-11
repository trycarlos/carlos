import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPersonCard, filterPeople, groupByLetter, letterOf, matches, searchPeople } from "../src/lib/people.js";

/** @param {string} id @param {string} name @param {Partial<import("../src/lib/people.js").Person>} [patch] @returns {import("../src/lib/people.js").Person} */
const person = (id, name, patch = {}) => ({ id, name, sortName: name, picture: "", favorite: false, birthday: "", notes: "", me: false, createdAt: 0, updatedAt: 0, ...patch });

/** @param {string} personId @param {string} value @param {string} label @returns {import("../src/lib/people.js").RecordRow} */
const record = (personId, value, label) => ({ id: "r-" + personId, source: "phone", sourceId: personId, person: personId, name: "", handles: [{ kind: "tel", value, label }], emails: [], picture: "", birthday: "", notes: "", etag: "", updatedAt: 0 });

describe("the letters", () => {
  it("files a person under its sort name's first letter, or # when it has none", () => {
    assert.equal(letterOf(person("a", "Ana Souza", { sortName: "Souza Ana" })), "S");
    assert.equal(letterOf(person("b", "bruno")), "B");
    assert.equal(letterOf(person("c", "  ")), "#");
    assert.equal(letterOf(person("d", "1st Choice", { sortName: "1st Choice" })), "#");
  });

  it("groups by letter with the letters in order and # last", () => {
    const rows = [person("c", "Camila"), person("d", "#1"), person("a", "Ana"), person("b", "Bruno")];
    const groups = groupByLetter(rows);
    assert.deepEqual(groups.map((group) => group.letter), ["A", "B", "C", "#"]);
    assert.deepEqual(groups[0].people.map((entry) => entry.name), ["Ana"]);
    assert.deepEqual(groups[3].people.map((entry) => entry.name), ["#1"]);
  });

  it("has nothing to group when there are no people", () => {
    assert.deepEqual(groupByLetter([]), []);
  });
});

describe("the search", () => {
  const people = [person("a", "Ana Souza"), person("b", "Bruno Lima")];
  const records = [record("a", "+552155500142", "mobile"), record("b", "+552155500177", "work")];

  it("matches a name and a number, and ignores the case and the edges", () => {
    assert.deepEqual(searchPeople(people, "  ana ", records).map((entry) => entry.id), ["a"]);
    assert.deepEqual(searchPeople(people, "5550-0177", records).map((entry) => entry.id), ["b"]);
    assert.deepEqual(searchPeople(people, "mobile", records).map((entry) => entry.id), ["a"]);
  });

  it("keeps everyone for an empty search and nobody for a miss", () => {
    assert.equal(searchPeople(people, "", records).length, 2);
    assert.deepEqual(searchPeople(people, "zzz", records), []);
  });

  it("matches only the favourites on the favourites pivot", () => {
    const rows = [person("a", "Ana", { favorite: true }), person("b", "Bruno")];
    assert.deepEqual(filterPeople(rows, "favourites").map((entry) => entry.id), ["a"]);
    assert.equal(filterPeople(rows, "all").length, 2);
  });

  it("does not match a person with no record by another person's number", () => {
    assert.equal(matches(person("c", "Camila"), "5550-0142", records), false);
  });
});

describe("the edit's card", () => {
  it("trims the name, keeps the filled contacts and drops the empty rows", () => {
    const card = buildPersonCard({
      name: "  Ana Souza  ",
      tels: [{ value: " +55 21 5550-0142 ", label: " mobile " }, { value: "   ", label: "home" }],
      emails: [{ value: " ana@example.com ", label: " home " }, { value: "", label: "work" }],
      birthday: " 1990-03-14 ",
      notes: " Prefers WhatsApp. ",
    });
    assert.equal(card.name, "Ana Souza");
    assert.deepEqual(card.tels, [{ value: "+55 21 5550-0142", label: "mobile" }]);
    assert.deepEqual(card.emails, [{ value: "ana@example.com", label: "home" }]);
    assert.equal(card.birthday, "1990-03-14");
    assert.equal(card.notes, "Prefers WhatsApp.");
  });

  it("keeps a card with no numbers or addresses", () => {
    const card = buildPersonCard({ name: "Dentist", tels: [], emails: [], birthday: "", notes: "" });
    assert.deepEqual(card, { name: "Dentist", tels: [], emails: [], birthday: "", notes: "" });
  });
});
