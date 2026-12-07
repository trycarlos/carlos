import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { STRONG_LOWER, STRONG_UPPER, hostOfOrigin, loginLabel, savableOrigin, strongPassword } from "../src/lib/passwords.js";

/** @param {number[]} values @returns {(array: Uint32Array) => void} */
const sequence = (values) => {
  let at = 0;
  return (array) => {
    array[0] = values[at % values.length];
    at += 1;
  };
};

describe("strongPassword", () => {
  it("makes three groups of six, joined by dashes", () => {
    const password = strongPassword(sequence([7]));
    assert.match(password, /^[a-zA-Z2-9]{6}-[a-zA-Z2-9]{6}-[a-zA-Z2-9]{6}$/);
  });

  it("has exactly one uppercase letter and at least one digit", () => {
    for (let i = 0; i < 200; i++) {
      const password = strongPassword();
      const letters = [...password].filter((char) => /[a-z]/i.test(char));
      assert.equal(letters.filter((char) => char === char.toUpperCase()).length, 1, password);
      assert.ok([...password].some((char) => /[0-9]/.test(char)), password);
    }
  });

  it("has no confusable character", () => {
    for (let i = 0; i < 200; i++) assert.doesNotMatch(strongPassword(), /[l1o0IO]/);
  });

  it("draws only from its alphabets", () => {
    const password = strongPassword(sequence([0]));
    assert.ok([...password].every((char) => char === "-" || STRONG_LOWER.includes(char) || STRONG_UPPER.includes(char)));
  });

  it("rejects values that would bias the choice", () => {
    /** @type {number[]} */
    const values = [];
    for (let i = 0; i < 20; i++) values.push(0xffffffff);
    values.push(5);
    const password = strongPassword(sequence(values));
    assert.match(password, /^[a-zA-Z2-9-]+$/);
  });
});

describe("savableOrigin", () => {
  it("saves for any https host", () => {
    assert.equal(savableOrigin("https://github.com"), true);
    assert.equal(savableOrigin("https://mail.example.co.uk"), true);
  });

  it("saves for http only on localhost and 127.0.0.1", () => {
    assert.equal(savableOrigin("http://localhost:3000"), true);
    assert.equal(savableOrigin("http://127.0.0.1"), true);
    assert.equal(savableOrigin("http://example.com"), false);
  });

  it("refuses anything that is not a plain origin", () => {
    assert.equal(savableOrigin(""), false);
    assert.equal(savableOrigin("not a url"), false);
    assert.equal(savableOrigin("https://github.com/login"), false);
    assert.equal(savableOrigin("ftp://example.com"), false);
  });
});

describe("labels", () => {
  it("names a login by its username, or the empty one by what it is", () => {
    assert.equal(loginLabel({ id: "1", origin: "https://github.com", username: "ana@example.com", created: 0, used: 0 }), "ana@example.com");
    assert.equal(loginLabel({ id: "2", origin: "https://github.com", username: "", created: 0, used: 0 }, "Saved password"), "Saved password");
  });

  it("names a site by its host, without a scheme or www", () => {
    assert.equal(hostOfOrigin("https://github.com"), "github.com");
    assert.equal(hostOfOrigin("https://www.example.com"), "example.com");
    assert.equal(hostOfOrigin("http://localhost:3000"), "localhost");
    assert.equal(hostOfOrigin("nonsense"), "nonsense");
  });
});
