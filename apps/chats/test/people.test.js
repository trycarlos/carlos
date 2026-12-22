import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { means, offered } from "../src/lib/people.js";
import { chatIn, chatPath, photoPath } from "../src/lib/places.js";

const joao = { id: "j@lid", name: "João da Silva", number: "5511998877665" };
const elisa = { id: "e@lid", name: "Élisa (work)", number: "33611223344" };

describe("finding people", () => {
  it("looks at the start of each word, without case or accents", () => {
    for (const query of ["joao", "SIL", "da jo", " silva  joão "]) assert.equal(means(joao, query), true, query);
    for (const query of ["oao", "joao x", "ilva"]) assert.equal(means(joao, query), false, query);
    assert.equal(means(elisa, "work"), true);
  });

  it("finds a number however it is written, and not by two digits", () => {
    for (const query of ["99887", "+55 (11) 99887-7665"]) assert.equal(means(joao, query), true, query);
    for (const query of ["11", "99887x"]) assert.equal(means(joao, query), false, query);
  });

  it("offers the last spoken with first, and nobody twice", () => {
    const chats = [{ id: "g", name: "Group", group: true, picture: "" }, { id: "e@lid", name: "Élisa (work)", group: false, picture: "data:e" }, { id: "x@lid", name: "Unsaved", group: false, picture: "" }];
    const all = offered(chats, [elisa, joao], "");
    assert.deepEqual([all.recent.map((one) => one.id), all.others.map((one) => one.id)], [["e@lid", "x@lid"], ["j@lid"]]);
    assert.equal(all.recent[0]?.number, elisa.number);
    const some = offered(chats, [elisa, joao], "silva");
    assert.deepEqual([some.recent, some.others.map((one) => one.id)], [[], ["j@lid"]]);
  });

  it("offers an old chat's picture with a person the search finds", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, name: `Person ${i}`, group: false, picture: `data:${i}` }));
    const { recent, others } = offered(many, [{ id: "11", name: "Person 11", number: "" }], "");
    assert.equal(recent.length, 8);
    assert.deepEqual(others, [{ id: "11", name: "Person 11", number: "", picture: "data:11" }]);
  });
});

describe("the chat an address means", () => {
  it("is the one it names, or the one its message is in", () => {
    assert.equal(chatIn("123%40lid"), "123@lid");
    assert.equal(chatIn("123-456@g.us"), "123-456@g.us");
    assert.equal(chatIn(encodeURIComponent("false_120363@g.us_ABC123_55@lid")), "120363@g.us");
    assert.equal(chatIn(encodeURIComponent("true_55@c.us_ABC")), "55@c.us");
    assert.equal(photoPath("a@lid", "m/1"), `${chatPath("a@lid")}/photo/m%2F1`);
  });
});
